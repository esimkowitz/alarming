import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

import type { Plugin } from 'vite';

import { calendarHtml } from './src/calendar';
import { withClocks } from './src/drawing';

const FOLDER = resolve(import.meta.dirname, 'src/parts');

/**
 * After the description of a page, repeats it and the title for link previews, and says the page's address.
 * A page that search engines are to skip has no address to give.
 */
function withTags(html: string, page: string): string {
  const title = /<title>(.*?)<\/title>/s.exec(html)?.[1].replaceAll('"', '&quot;');
  const address = `https://alarming.app/${page === 'index.html' ? '' : page.replace('.html', '')}`;
  const isHidden = html.includes('<meta name="robots" content="noindex" />');
  return html.replace(/<meta\s+name="description"\s+content="([^"]*)"\s*\/>/, (tag, description) =>
    [
      tag,
      `<meta property="og:title" content="${title}" />`,
      `<meta property="og:description" content="${description}" />`,
      ...(isHidden
        ? []
        : [
            `<link rel="canonical" href="${address}" />`,
            `<meta property="og:url" content="${address}" />`,
          ]),
    ].join('\n    ')
  );
}

/**
 * Puts `src/parts/<name>.html` where a page has `<!-- part: <name> -->`, draws the clocks and the calendar,
 * writes the copyright notice, and adds the tags that go by the page's title, description and file name
 */
export function withParts(html: string, page: string): string {
  return withClocks(
    withTags(html, page)
      .replace(/<!-- part: ([\w-]+) -->/g, (_, name: string) =>
        readFileSync(resolve(FOLDER, `${name}.html`), 'utf-8').trim()
      )
      .replace('<!-- calendar -->', calendarHtml)
      .replace('<!-- copyright -->', `© ${new Date().getFullYear()} Evan Simkowitz`)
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
      handler: (html, { filename }) => withParts(html, basename(filename)),
    },
  };
}
