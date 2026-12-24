import { defineConfig } from 'cf/config';

// A Worker with only static files, which Vite builds (vite.config.ts)
export default defineConfig({
  accountId: 'c20b92be5154ae94f45ff83635575fcf',
  worker: {
    name: 'alarming-site',
    compatibilityDate: '2026-12-23',
    // 404.html for an address that does not exist
    assets: { notFoundHandling: '404-page' },
    // Creates the DNS record and certificate. www is redirected by a rule on the zone.
    domains: ['alarming.app'],
  },
});
