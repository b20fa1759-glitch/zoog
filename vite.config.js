import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Газрын зураг (Leaflet) + Supabase-ийн сан том тул анхааруулгын хязгаарыг өсгөв.
    // Админ хуудас, график нь тусдаа (lazy) ачаалагддаг.
    chunkSizeWarningLimit: 800,
  },
});
