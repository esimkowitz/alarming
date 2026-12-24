import { defineConfig } from 'vitest/config';

// Used in place of vite.config.ts, as the tests need no Cloudflare
export default defineConfig({
  test: {
    environment: 'happy-dom',
    // The tests only read the pages. Without this, each style and script that is not loaded is an error in the log.
    environmentOptions: { happyDOM: { settings: { handleDisabledFileLoadingAsSuccess: true } } },
  },
});
