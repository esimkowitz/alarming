import { randomUUID } from 'expo-crypto';
import createQrCode from 'qrcode-generator';

/** Not a link, or a phone's own camera would offer to open it */
export const PRINTED_PREFIX = 'ALARMING-';

/** The code holds no name, so that renaming it never makes the paper on the wall useless. */
export const newPrintedValue = () =>
  PRINTED_PREFIX + randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();

export const isPrinted = (value: string) => value.startsWith(PRINTED_PREFIX);

interface QrPattern {
  /** Squares on each side */
  size: number;
  /** The dark ones, one unit wide */
  path: string;
}

export function qrPattern(value: string): QrPattern {
  // Q still reads with a quarter of it dirty or torn
  const code = createQrCode(0, 'Q');
  code.addData(value, 'Alphanumeric');
  code.make();

  const size = code.getModuleCount();
  let path = '';
  for (let row = 0; row < size; row++) {
    for (let start = 0; start < size; start++) {
      let end = start;
      while (end < size && code.isDark(row, end)) end++;
      // In one piece where they touch, or thin lines show between them
      if (end > start) path += `M${start} ${row}h${end - start}v1h-${end - start}z`;
      start = end;
    }
  }
  return { size, path };
}

/** A page to print, with a picture of the label half as wide as the paper and a line to cut along. */
export const labelPage = (png: string) => `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width" />
    <style>
      /* iOS ignores margins of the page, and printers can't reach its edge */
      @page { margin: 0; }
      body { margin: 0; padding-top: 8%; }
      img { display: block; width: 50%; margin: 0 auto; border: 1px dashed #999; }
    </style>
  </head>
  <body><img src="data:image/png;base64,${png}" /></body>
</html>`;
