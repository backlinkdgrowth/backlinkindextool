import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const page = name => fileURLToPath(new URL(name, import.meta.url));

// Every build gets a higher version number by itself. Tabs that are still open
// compare it with their own number and move to the new build (see src/lib/version.js).
// "npm run dev" uses 0, which turns that check off.
const appVersion = command => ({
  name: "app-version",
  transformIndexHtml: html => html.replaceAll("%APP_VERSION%", command === "build" ? String(Math.floor(Date.now() / 1000)) : "0")
});

export default defineConfig(({ command }) => ({
  base: "./", // works in any folder, for example https://name.github.io/indexingtool/
  plugins: [react(), appVersion(command)],
  build: {
    rollupOptions: { input: { index: page("index.html"), user: page("user.html"), admin: page("admin.html") } }
  }
}));
