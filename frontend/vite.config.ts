/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Vite builds and serves the React app; Vitest reuses this config for unit tests.
 *
 * In development (`npm run dev`, http://localhost:5173) every `/api/*` request is proxied to the Spring
 * server on port 8080, so the browser sees one origin and the backend needs no CORS configuration.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' }
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    coverage: { include: ['src/**/*.{ts,tsx}'], exclude: ['src/test/**', 'src/main.tsx'] }
  }
});
