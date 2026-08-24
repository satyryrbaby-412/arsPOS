import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { host: "0.0.0.0", strictPort: true, port: 5173 },
  preview: { host: "0.0.0.0", strictPort: true, port: 4173 },
  // Avoid forced dependency re-optimization on every dev start. Vite
  // already invalidates this cache when package-lock/package.json changes.
  optimizeDeps: { force: false },
  build: {
    target: "es2020",
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          supabase: ["@supabase/supabase-js"],
          icons: ["lucide-react"],
          qrcode: ["qrcode"]
        }
      }
    }
  }
});
