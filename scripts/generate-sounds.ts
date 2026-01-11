/**
 * Generates lib/sounds.generated.ts from assets/sounds/sounds.yaml
 *
 * Run with: task generate:sounds
 */

import { readFileSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'yaml';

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
const YAML_PATH = resolve(ROOT, 'assets/sounds/sounds.yaml');
const OUTPUT_PATH = resolve(ROOT, 'lib/sounds.generated.ts');

const yamlContent = readFileSync(YAML_PATH, 'utf-8');
const data = parse(yamlContent) as SoundsYaml;

// Extract sound ID from filename (remove .wav extension)
function fileToId(file: string): string {
  return file.replace(/\.wav$/, '');
}

const sounds = data.sounds.map((s) => ({
  id: fileToId(s.file),
  label: s.title,
  file: s.file,
}));

const output = `// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from assets/sounds/sounds.yaml
// Run \`task generate:sounds\` to regenerate

import { AVPlaybackSource } from 'expo-av';

export interface SoundOption {
  value: string;
  label: string;
}

export const SOUNDS: SoundOption[] = [
${sounds.map((s) => `  { value: '${s.id}', label: '${s.label}' },`).join('\n')}
];

// Static asset map required for Metro bundler
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const SOUND_ASSETS: Record<string, AVPlaybackSource> = {
${sounds.map((s) => `  '${s.id}': require('@/assets/sounds/${s.file}'),`).join('\n')}
};
`;

writeFileSync(OUTPUT_PATH, output);
console.log(`Generated ${OUTPUT_PATH} with ${sounds.length} sounds`);
