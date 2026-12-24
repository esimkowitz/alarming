import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig, type Plugin } from 'vite';

const ROOT = import.meta.dirname;

/** Puts `src/parts/<name>.html` where a page has `<!-- part: <name> -->` */
function parts(): Plugin {
  const folder = resolve(ROOT, 'src/parts');
  return {
    name: 'parts',
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (file.startsWith(folder)) server.ws.send({ type: 'full-reload' });
      });
    },
    transformIndexHtml: {
      // Before Vite looks for the styles and images in the page
      order: 'pre',
      handler: (html) =>
        html.replace(/<!-- part: ([\w-]+) -->/g, (_, name: string) =>
          readFileSync(resolve(folder, `${name}.html`), 'utf-8').trim()
        ),
    },
  };
}

export default defineConfig({
  // Every page in this folder is at its own name: support.html is /support
  input: readdirSync(ROOT)
    .filter((file) => file.endsWith('.html'))
    .map((file) => resolve(ROOT, file)),
  build: { assetsInlineLimit: 0 },
  plugins: [parts(), cloudflare()],
});
