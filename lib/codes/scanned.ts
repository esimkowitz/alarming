import type { ScanTargetType } from '../types';

/** Codes found on things at home. The camera ignores all others. */
export const SCANNABLE = [
  'qr',
  'datamatrix',
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'code128',
] as const;

export const kindOfScan = (type: string): ScanTargetType =>
  type === 'qr' || type === 'datamatrix' ? 'qr' : 'barcode';
