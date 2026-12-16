import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Send /api requests to the Express server in server/index.js.
    proxy: {
      '/api': `http://localhost:${process.env.PORT || 3001}`,
      // Share links go through the API so social sites see preview tags (server/sharePreview.js).
      // A key starting with ^ is a pattern, so /shared/... (an app page) is not sent to the API.
      '^/share/': `http://localhost:${process.env.PORT || 3001}`,
    },
  },
});
