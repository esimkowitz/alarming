export interface LicenseEntry {
  name: string;
  license: string;
  /** Left out if both have it */
  platform?: 'ios' | 'android';
  /** What to say before the texts, such as where it comes from */
  details?: string;
  /** Positions in `LICENSE_TEXTS`, as many share one */
  texts: number[];
}

export interface LicenseSection {
  title: string;
  data: LicenseEntry[];
}

const STARTS_ITS_OWN_LINE = /^([-*•]|\(?\w{1,2}[.)])\s|^Copyright /;

/** License texts are broken at about 80 characters, which is ragged on a phone. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => {
      const lines = paragraph.split('\n').map((line) => line.trim());
      return lines.reduce((joined, line, index) => {
        const wasFull = index > 0 && lines[index - 1].length >= 50;
        return joined + (wasFull && !STARTS_ITS_OWN_LINE.test(line) ? ' ' : '\n') + line;
      });
    })
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}
