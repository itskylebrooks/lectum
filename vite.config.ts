import react from "@vitejs/plugin-react";
import fs from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import pkg from "./package.json";

export default defineConfig(({ command }) => {
  const isDev = command === "serve";
  return {
    server: {
      host: true,
      https: (() => {
        const keyPath = "./certs/localhost-key.pem";
        const certPath = "./certs/localhost.pem";
        if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
          return {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath),
          };
        }
        // Vite has no built-in self-signed TLS: without cert files, serve plain HTTP.
        if (isDev) {
          console.warn(
            "\x1b[33m[dev] HTTPS certs not found in ./certs — serving over HTTP. Run `pnpm run gen:certs` to create trusted certs.\x1b[0m",
          );
        }
        return undefined;
      })(),
    },
    plugins: [
      react(),
      VitePWA({
        registerType: "prompt",
        includeAssets: [
          "*.png",
          "*.svg",
          "*.ico",
          "site.webmanifest",
          "fonts/*",
        ],
        manifest: false, // We're using the public/site.webmanifest file
        workbox: {
          globPatterns: isDev
            ? []
            : ["**/*.{js,css,html,ico,png,svg,woff,woff2}"],
        },
        devOptions: {
          enabled: true,
          type: "module",
        },
      }),
    ],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
      css: true,
      exclude: ["ritus/**", "node_modules/**", "dist/**", "dev-dist/**"],
    },
  };
});
