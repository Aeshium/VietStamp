import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_STATIC_DEMO === 'true' ? '/VietStamp/' : '/',
  plugins: [react()],
  server: { port: 5173 },
});
