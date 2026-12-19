import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fate } from 'react-fate/vite';
import { defineConfig } from 'vite';

const serverPort = Number(process.env.PORT ?? 8790);

export default defineConfig({
  plugins: [react(), tailwindcss(), fate({ module: './server/fate.ts', transport: 'native' })],
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
  server: {
    proxy: { '/fate': `http://127.0.0.1:${serverPort}` },
  },
});
