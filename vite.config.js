/* eslint-env node */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "fs";
import path from "path";
import { SERVICES } from "./src/services.js";

/** Gives every service page its own HTML file, so a shared link or a search engine sees that
    page's title and description instead of the home page's. */
const pagePerService = () => {
  let dir;
  return {
    name: "page-per-service",
    apply: "build",
    configResolved(config) { dir = path.resolve(config.root, config.build.outDir); },
    closeBundle() {
      const home = fs.readFileSync(path.join(dir, "index.html"), "utf8");
      const site = home.match(/rel="canonical" href="([^"]+)"/)[1];
      const safe = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      SERVICES.forEach((s) => {
        const title = `${s.title} | Munib Ahmad`;
        const html = home
          .replace(/<title>[^<]*/, () => `<title>${safe(title)}`)
          .replace(/(name="description" content=")[^"]*/, (_, a) => a + safe(s.meta))
          .replace(/(property="og:title" content=")[^"]*/, (_, a) => a + safe(title))
          .replace(/(property="og:description" content=")[^"]*/, (_, a) => a + safe(s.meta))
          .replace(/(rel="canonical" href="|property="og:url" content=")[^"]*/g, (_, a) => `${a}${site}${s.id}`);
        fs.mkdirSync(path.join(dir, s.id), { recursive: true });
        fs.writeFileSync(path.join(dir, s.id, "index.html"), html);
      });
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), pagePerService()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
