import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Every game is its own page, so each can have its own link and Google result.
// The relative base keeps the site working if the repository is renamed.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: ["index.html", "one-minute-quiz/index.html", "name-them-all/index.html", "top-5/index.html", "arrange-in-order/index.html", "higher-or-lower/index.html", "museum/index.html"],
    },
  },
});
