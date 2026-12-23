import { defineConfig } from 'cf/config';

// A Worker with only static files: `cf deploy public` uploads that folder as it is
export default defineConfig({
  accountId: 'c20b92be5154ae94f45ff83635575fcf',
  worker: {
    name: 'alarming-site',
    compatibilityDate: '2026-12-23',
    // Creates the DNS record and certificate. www is redirected by a rule on the zone.
    domains: ['alarming.app'],
  },
});
