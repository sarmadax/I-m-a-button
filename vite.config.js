import { defineConfig } from 'vite';

// Support deploying under any GitHub Pages repository subpath via VITE_BASE_PATH,
// defaulting to './' so relative assets also resolve from arbitrary nested paths.
export default defineConfig(() => ({
  base: process.env.VITE_BASE_PATH || './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
}));
