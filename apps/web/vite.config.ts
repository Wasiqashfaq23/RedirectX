import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000', '/docs': 'http://localhost:4000' } },
  build: {
    rollupOptions: {
      output: {
        // Large vendor libraries change rarely; separate chunks keep them cached across app releases.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          qr: ['qr-code-styling'],
        },
      },
    },
  },
});
