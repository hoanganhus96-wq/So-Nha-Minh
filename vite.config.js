import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { rmSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

// Bản web nằm trong docs/ để GitHub Pages và Vercel dùng chung.
// docs/config.json là file cấu hình của bạn: build lại không ghi đè lên nó.
export default defineConfig(({ mode }) => {
  const artifact = mode === 'artifact';
  return {
    base: './',
    publicDir: artifact ? false : 'public',
    resolve: { alias: artifact ? [{ find: /^.*\/data\/firebase\.js$/, replacement: at('./src/data/firebase.artifact.js') }] : [] },
    build: {
      outDir: artifact ? 'dist-artifact' : 'docs',
      emptyOutDir: artifact,
      minify: !artifact,
      modulePreload: false,
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 1200,
    },
    plugins: [
      react(),
      tailwind(),
      {
        name: 'so-nha-minh',
        buildStart() { if (!artifact) rmSync('docs/assets', { recursive: true, force: true }); },
        configureServer(s) {
          s.middlewares.use('/config.json', (_, res) => { res.setHeader('content-type', 'application/json'); res.end(readFileSync('docs/config.json')); });
        },
        transformIndexHtml: (html) => html.replace('<!--pwa-->', artifact ? '' :
          '<link rel="manifest" href="./manifest.webmanifest">\n<link rel="icon" href="./icon-192.png">\n<link rel="apple-touch-icon" href="./apple-touch-icon.png">'),
      },
    ],
  };
});
