import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { Plugin } from 'vite';

import { calendarHtml } from './src/calendar';
import { withClocks } from './src/drawing';

const FOLDER = resolve(import.meta.dirname, 'src/parts');

/** Puts `src/parts/<name>.html` where a page has `<!-- part: <name> -->`, and draws the clocks and the calendar */
export function withParts(html: string): string {
  return withClocks(
    html
      .replace(/<!-- part: ([\w-]+) -->/g, (_, name: string) =>
        readFileSync(resolve(FOLDER, `${name}.html`), 'utf-8').trim()
      )
      .replace('<!-- calendar -->', calendarHtml)
  );
}

export function parts(): Plugin {
  return {
    name: 'parts',
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (file.startsWith(FOLDER)) server.ws.send({ type: 'full-reload' });
      });
    },
    transformIndexHtml: {
      // Before Vite looks for the styles and images in the page
      order: 'pre',
      handler: withParts,
    },
  };
}
