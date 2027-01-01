/** Reads the site's files and pages for the tests */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { withParts } from './parts';

/** A file of the site, by its path from this folder */
export const read = (file: string) => readFileSync(resolve(import.meta.dirname, file), 'utf-8');

/** A page as it is built, by its file name */
export const parsePage = (page: string) =>
  new DOMParser().parseFromString(withParts(read(page), page), 'text/html');
