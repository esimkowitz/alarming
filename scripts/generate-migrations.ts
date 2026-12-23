/**
 * Generates lib/db/migrations.generated.ts from the SQL files in lib/db/migrations.
 *
 * Embedding the SQL in a TypeScript file lets Metro and Jest load it without
 * custom handling for .sql files.
 *
 * Run with: task generate:migrations
 */

import { readFileSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

interface JournalEntry {
  idx: number;
  when: number;
  tag: string;
  breakpoints: boolean;
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MIGRATIONS_DIR = resolve(ROOT, 'lib/db/migrations');
const OUTPUT_PATH = resolve(ROOT, 'lib/db/migrations.generated.ts');

const journal = JSON.parse(
  readFileSync(resolve(MIGRATIONS_DIR, 'meta/_journal.json'), 'utf-8')
) as {
  entries: JournalEntry[];
};

const entries = journal.entries.map(
  ({ idx, when, tag, breakpoints }) =>
    `      { idx: ${idx}, when: ${when}, tag: '${tag}', breakpoints: ${breakpoints} },`
);

const migrations = journal.entries.map(({ idx, tag }) => {
  const sql = readFileSync(resolve(MIGRATIONS_DIR, `${tag}.sql`), 'utf-8');
  return `    m${String(idx).padStart(4, '0')}: ${JSON.stringify(sql)},`;
});

const output = `// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from lib/db/migrations
// Run \`task generate:migrations\` to regenerate

export default {
  journal: {
    entries: [
${entries.join('\n')}
    ],
  },
  migrations: {
${migrations.join('\n')}
  },
};
`;

writeFileSync(OUTPUT_PATH, output);
console.log(`Generated ${OUTPUT_PATH} with ${journal.entries.length} migrations`);
