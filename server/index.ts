import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import { MongoClient } from "mongodb";
import { COLS, type Col } from "../src/domain/types";
import { PARENT, readItem, readPatch } from "./schema";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "focus-list-v2";
const port = Number(process.env.API_PORT ?? 3002);
const host = process.env.HOST ?? "127.0.0.1";
if (!uri) throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local.");

/* The app has no login. Only this computer, or a proxy with its own login, may reach it. */
type Doc = { _id: string; [key: string]: unknown };
const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);
const col = (name: Col) => db.collection<Doc>(name);
for (const [name, parent] of Object.entries(PARENT)) await col(name as Col).createIndex({ [parent.field]: 1 });

const app = express();
app.disable("x-powered-by");
app.get("/api/health", (_req: Request, res: Response) => void res.json({ ok: true }));

app.use(express.json());

const strip = ({ _id, ...rest }: Doc) => rest;
const isCol = (s: unknown): s is Col => COLS.includes(s as Col);
const fail = (res: Response, status: number, error: string) => void res.status(status).json({ error });

async function parentExists(name: Col, body: Record<string, unknown>): Promise<boolean> {
  const parent = PARENT[name];
  if (!parent || !(parent.field in body)) return true;
  return (await col(parent.col).findOne({ _id: String(body[parent.field]) })) !== null;
}

app.get("/api/data", async (_req: Request, res: Response) => {
  const lists = await Promise.all(COLS.map(async (name) => [name, (await col(name).find().toArray()).map(strip)] as const));
  res.set("Cache-Control", "no-store").json(Object.fromEntries(lists));
});

/* Create an item. Safe to send twice. */
app.put("/api/:col/:id", async (req: Request, res: Response) => {
  const { col: name } = req.params;
  const id = String(req.params.id);
  if (!isCol(name)) return fail(res, 404, "Unknown list");
  const item = readItem(name, req.body, id);
  if (!item) return fail(res, 400, "Invalid item");
  if (!(await parentExists(name, item))) return fail(res, 409, "The project or task was deleted");
  await col(name).replaceOne({ _id: id }, item, { upsert: true });
  res.status(204).end();
});

/* Change only the sent fields. Two devices can change different fields of one item. */
app.patch("/api/:col/:id", async (req: Request, res: Response) => {
  const { col: name } = req.params;
  if (!isCol(name)) return fail(res, 404, "Unknown list");
  const patch = readPatch(name, req.body);
  if (!patch) return fail(res, 400, "Invalid change");
  if (!(await parentExists(name, patch))) return fail(res, 409, "The project was deleted");
  const { matchedCount } = await col(name).updateOne({ _id: String(req.params.id) }, { $set: patch });
  if (matchedCount === 0) return fail(res, 404, "This item was deleted");
  res.status(204).end();
});

/* Delete an item and everything inside it. */
async function remove(name: Col, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  for (const [child, parent] of Object.entries(PARENT)) {
    if (parent.col !== name) continue;
    const items = await col(child as Col).find({ [parent.field]: { $in: ids } }).toArray();
    await remove(child as Col, items.map((x) => x._id));
  }
  await col(name).deleteMany({ _id: { $in: ids } });
}
app.delete("/api/:col/:id", async (req: Request, res: Response) => {
  if (!isCol(req.params.col)) return fail(res, 404, "Unknown list");
  await remove(req.params.col, [String(req.params.id)]);
  res.status(204).end();
});

/* Production: serve the built app from the same server. */
const dist = fileURLToPath(new URL("../dist", import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
    res.sendFile("index.html", { root: dist });
  });
}

const server = app.listen(port, host, () => console.log(`Focus list on http://${host}:${port} (db: ${dbName})`));
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => void client.close().then(() => process.exit(0))));
}
