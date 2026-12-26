import { defineConfig } from "vitest/config";

// Checks on the finished pages in out/. Run "pnpm build" first.
export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  test: { include: ["tests/built/**/*.test.ts"] },
});
