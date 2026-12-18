import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative asset paths so the app works at a domain root and on GitHub Pages subpaths.
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
