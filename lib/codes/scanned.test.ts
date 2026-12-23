import { kindOfScan, SCANNABLE } from './scanned';

test('square codes and barcodes are told apart, as they look different in the house', () => {
  expect(SCANNABLE.filter((type) => kindOfScan(type) === 'qr')).toEqual(['qr', 'datamatrix']);
  expect(kindOfScan('ean13')).toBe('barcode');
});
