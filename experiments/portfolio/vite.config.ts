import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

export default defineConfig({
  plugins: [react()],
  publicDir: `${root}public`,
  server: { fs: { allow: [root] } },
});
