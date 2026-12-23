/**
 * Generates lib/sounds.generated.ts from assets/sounds/sounds.yaml and the sounds themselves
 *
 * Run with: task generate:sounds
 */

import { readFileSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'yaml';

import { soundShape } from './sound-shape';

interface SoundEntry {
  file: string;
  title: string;
  author: string;
  source: string;
  license: string;
  url: string;
}

interface SoundsYaml {
  sounds: SoundEntry[];
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SOUNDS_DIR = resolve(ROOT, 'assets/sounds');
const YAML_PATH = resolve(SOUNDS_DIR, 'sounds.yaml');
const OUTPUT_PATH = resolve(ROOT, 'lib/sounds.generated.ts');
const BARS = 30;

const yamlContent = readFileSync(YAML_PATH, 'utf-8');
const data = parse(yamlContent) as SoundsYaml;

// Extract sound ID from filename (remove .wav extension)
function fileToId(file: string): string {
  return file.replace(/\.wav$/, '');
}

const sounds = data.sounds.map((s) => ({
  id: fileToId(s.file),
  label: s.title,
  ...soundShape(readFileSync(resolve(SOUNDS_DIR, s.file)), BARS),
}));

const output = `// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from assets/sounds/sounds.yaml
// Run \`task generate:sounds\` to regenerate

export interface SoundOption {
  value: string;
  label: string;
  /** Rounded, and never 0 */
  seconds: number;
  /** How loud it is over time: one digit per bar, 1 to 9 */
  shape: string;
}

export const SOUNDS: SoundOption[] = [
${sounds
  .map(
    (s) => `  {
    value: '${s.id}',
    label: '${s.label}',
    seconds: ${Math.max(1, Math.round(s.seconds))},
    shape: '${s.shape}',
  },`
  )
  .join('\n')}
];
`;

writeFileSync(OUTPUT_PATH, output);
console.log(`Generated ${OUTPUT_PATH} with ${sounds.length} sounds`);
