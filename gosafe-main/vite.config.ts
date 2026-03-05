import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
    port: 8080,
    // Allow all hosts for Replit deployment
    allowedHosts: true,
    // Enable CORS for Replit
    cors: true,
    // Handle Replit's proxy setup
    hmr: {
      clientPort: process.env.REPLIT_DEV_DOMAIN ? 443 : 8080,
      host: process.env.REPLIT_DEV_DOMAIN || "localhost",
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "es2020",
    minify: "terser",
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes("node_modules/mapbox-gl")) return "mapbox-core";
          if (id.includes("node_modules/@mapbox/mapbox-gl-draw"))
            return "mapbox-draw";
          if (id.includes("node_modules/@turf")) return "geo-utils";
          if (id.includes("node_modules")) return "vendor";
        },
      },
    },
    // Mapbox GL has a large core bundle; keep warnings focused on app code growth.
    chunkSizeWarningLimit: 1700,
    assetsInlineLimit: 4096, // 4KB
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "@tanstack/react-query",
    ],
  },
}));
