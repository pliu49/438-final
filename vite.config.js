import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Send /api requests to the Express server in server/index.js.
    proxy: {
      '/api': `http://localhost:${process.env.PORT || 3001}`,
    },
  },
});
