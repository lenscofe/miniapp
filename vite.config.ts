/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { parseEnv } from "./src/env-schema.ts";

export default defineConfig(({ mode }) => {
  // Fail fast (dev and build) on a missing or malformed VITE_* variable.
  // loadEnv merges .env files with VITE_* variables already set in the process (CI, Docker ARGs).
  if (mode !== "test") parseEnv(loadEnv(mode, process.cwd(), "VITE_"));

  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, strictPort: true },
    preview: { port: 4173, strictPort: true },
    build: {
      // Telegram's in-app WebViews: iOS 15+ WKWebView and Android System WebView 100+.
      target: ["es2022", "safari15", "chrome100"],
      cssTarget: ["safari15", "chrome100"],
    },
    test: {
      environment: "node",
      include: ["src/**/*.test.ts"],
    },
  };
});
