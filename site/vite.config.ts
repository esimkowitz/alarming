import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

import { parts } from './parts';

const ROOT = import.meta.dirname;

export default defineConfig({
  // Every page in this folder is at its own name: support.html is /support
  input: readdirSync(ROOT)
    .filter((file) => file.endsWith('.html'))
    .map((file) => resolve(ROOT, file)),
  build: { assetsInlineLimit: 0 },
  plugins: [parts(), cloudflare()],
});
