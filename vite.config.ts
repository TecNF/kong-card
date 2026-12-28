import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Link previews need the full address. The GitHub workflow fills this in.
process.env.VITE_SITE_URL = (process.env.VITE_SITE_URL ?? ".").replace(/\/+$/, "");

// https://vite.dev/config/
export default defineConfig({
  // Relative base: the single-file build must work under the GitHub Pages
  // project subpath (/kong-card/), a custom domain root, and preview hosts.
  // (Avatar/video URLs are already relative; the default "/" base 404s there.)
  base: "./",
  plugins: [react(), tailwindcss(), viteSingleFile()],
  server: { host: "0.0.0.0", port: 5173, allowedHosts: true, watch: { ignored: ["**/research/**", "**/public/avatars/**"] } },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
