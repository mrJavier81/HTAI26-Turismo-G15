import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// La raíz del repo: la web importa datos/semilla.json, que está fuera de web/.
const raizRepo = fileURLToPath(new URL("..", import.meta.url));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: [raizRepo] },
  },
  test: {
    environment: "jsdom",
  },
});
