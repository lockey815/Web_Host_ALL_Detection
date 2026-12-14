import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_ACTIONS ? "/Web_Host_ALL_Detection/" : "/",
  server: { port: 5173, host: true },
});
