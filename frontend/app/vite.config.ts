import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") }
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true, 
        secure: false
      },
      "/ws": {
        target: process.env.VITE_WS_TARGET || "http://localhost:8080",
        ws: true,
        changeOrigin: true
      }
    }
  }
});