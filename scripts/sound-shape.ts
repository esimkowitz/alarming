/**
 * Measures the loudness of a 16-bit WAV file over time.
 *
 * `shape` has one digit per bar, from 1 (quietest) to 9 (loudest).
 */
export function soundShape(file: Buffer, bars: number): { seconds: number; shape: string } {
  const { channels, rate, data } = readWav(file);
  const samplesPerBar = data.length / 2 / bars;

  const loudness = Array.from({ length: bars }, (_, bar) => {
    const start = Math.floor(bar * samplesPerBar);
    const end = Math.floor((bar + 1) * samplesPerBar);
    let sum = 0;
    for (let index = start; index < end; index++) sum += data.readInt16LE(index * 2) ** 2;
    return Math.sqrt(sum / Math.max(1, end - start));
  });
  const loudest = Math.max(...loudness, 1);

  return {
    seconds: data.length / 2 / channels / rate,
    shape: loudness.map((value) => 1 + Math.round((8 * value) / loudest)).join(''),
  };
}

function readWav(file: Buffer): { channels: number; rate: number; data: Buffer } {
  let format: Buffer | undefined;
  if (file.toString('latin1', 0, 4) === 'RIFF' && file.toString('latin1', 8, 12) === 'WAVE') {
    for (let at = 12; at + 8 <= file.length; ) {
      const id = file.toString('latin1', at, at + 4);
      const size = file.readUInt32LE(at + 4);
      const body = file.subarray(at + 8, at + 8 + size);
      if (id === 'fmt ') format = body;
      if (id === 'data' && format?.readUInt16LE(14) === 16) {
        return { channels: format.readUInt16LE(2), rate: format.readUInt32LE(4), data: body };
      }
      // Chunks start at even positions
      at += 8 + size + (size % 2);
    }
  }
  throw new Error('Not a 16-bit WAV file');
}
