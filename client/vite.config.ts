import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The backend has no CORS setup and sets an httpOnly, SameSite=strict
// refresh-token cookie. Proxying /api through the Vite dev server keeps the
// frontend and API on the same origin, so the cookie works without backend changes.
const apiTarget = process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
