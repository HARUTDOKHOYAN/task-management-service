/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: { "/api": `http://127.0.0.1:${loadEnv(mode, process.cwd(), "API_").API_PORT ?? 3002}` },
  },
  test: {
    coverage: { include: ["src/domain/*.ts"], exclude: ["src/domain/types.ts"], thresholds: { 100: true } },
  },
}));
