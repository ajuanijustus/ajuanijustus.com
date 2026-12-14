import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    // postbuild.js and both workflows publish build/
    outDir: "build",
  },
  server: {
    port: 3000,
  },
});
