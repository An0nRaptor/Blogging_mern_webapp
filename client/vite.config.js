import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The API runs locally on :3000 (server/server.js); production serves it from /api.
const api = { "/api": "http://localhost:3000" };

export default defineConfig({
    plugins: [react()],
    server: { proxy: api },
    preview: { proxy: api }
});
