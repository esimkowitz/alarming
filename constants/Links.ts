/**
 * Pages on our website. Each needs a page in `site` or a line in `site/public/_redirects`, so that an address can
 * change without an app update. Nothing about the user or the app goes into one, and the screens that
 * wake someone up have none: `Links.test.ts` checks all of this.
 */
export const Links = {
  support: 'https://alarming.app/support',
  privacy: 'https://alarming.app/privacy',
  terms: 'https://alarming.app/terms',
  source: 'https://alarming.app/source',
} as const;
