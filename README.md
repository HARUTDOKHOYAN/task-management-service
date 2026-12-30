# Focus list

A personal task app. Each project has its own views. The dashboard shows what to do first, from all projects.

## Run

Needs Node.js 22+ and MongoDB on this computer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:5174. The app starts empty. Settings are in `.env.local` (see `.env.example`).
It uses its own database (`focus-list-v2`) and ports (5174, 3002). The data of the old version stays in the database `focus-list`. Do not open it with this app: the data model is different.

| Command | What it does |
| --- | --- |
| `npm run dev` | App and API, reload on change |
| `npm test` | Unit tests |
| `npm run test:coverage` | Tests with coverage (`src/domain` must be 100%) |
| `npm run serve` | Production build, one port: http://localhost:3002 |

To use it from your phone: set `HOST=0.0.0.0` and `APP_PASSWORD` in `.env.local`, then `npm run serve`.
The server does not start on the network without a password.

Docker: create a file `.env` with one line, `APP_PASSWORD=your-password`, then run `docker compose up -d --build`.
Other settings are in `.env.docker.example`. nginx on another PC: see [docs/NGINX.md](docs/NGINX.md). When nginx already has a login, use `ALLOW_NO_PASSWORD=1` instead.

## Rules

- **Matrix.** Important = the star, you choose. Urgent = overdue, due today or due tomorrow.
  Both: Do now. Urgent only: Do quickly. Important only: Plan it. None: Later.
- **Routines.** Every day, or once a week on any day (Monday to Sunday). A missed one stays in the history. The next one starts fresh. You can click a past day to correct it.
- **Small tasks.** A checklist inside a main task. Finishing them all does not finish the main task.
- **Projects.** "No work for N days" shows after 7 days, when a project has open tasks.

## Code

```
src/domain/   rules as pure functions, with tests
src/store.ts  state, saves to the API one by one
src/pages/    Dashboard, project (Tasks, Routines), Archive
server/       Express API, field checks, MongoDB
```
