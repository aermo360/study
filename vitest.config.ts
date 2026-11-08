import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
      // Pakiet `server-only` rzuca poza serwerem React — w testach zastępujemy go pustym modułem.
      "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    exclude: ["node_modules", ".next", "scripts/.venv", ".claude/**"],
    // Testy integracyjne dzielą jedną bazę — bez równoległości plików.
    fileParallelism: false,
  },
});
