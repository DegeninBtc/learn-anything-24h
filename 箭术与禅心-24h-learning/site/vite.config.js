import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({
  plugins: [
    react(),
    process.env.ANALYZE
      ? visualizer({
        filename: "output/bundle-report.html",
        gzipSize: true,
        brotliSize: true,
        open: false,
      })
      : null,
  ].filter(Boolean),
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("/antd/") || id.includes("@ant-design/icons")) return "ui-vendor";
          if (id.includes("/react/") || id.includes("/react-dom/") || id.includes("react-router")) return "react-vendor";
          if (id.includes("/ts-fsrs/")) return "fsrs";
          if (
            id.includes("/dexie/")
            || id.includes("/zustand/")
            || id.includes("/zod/")
          ) return "learning-state";
          return undefined;
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    css: true,
    include: ["src/**/*.test.js"],
  },
});
