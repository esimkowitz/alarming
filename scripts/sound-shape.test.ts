import { soundShape } from './sound-shape';

const RATE = 1000;

/** A 16-bit WAV file, with an extra chunk before the samples like some editors write */
function wav(samples: number[], channels = 1): Buffer {
  const chunk = (id: string, body: Buffer) => {
    const size = Buffer.alloc(4);
    size.writeUInt32LE(body.length);
    return Buffer.concat([Buffer.from(id), size, body, Buffer.alloc(body.length % 2)]);
  };
  const format = Buffer.alloc(16);
  format.writeUInt16LE(1, 0);
  format.writeUInt16LE(channels, 2);
  format.writeUInt32LE(RATE, 4);
  format.writeUInt16LE(16, 14);
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, index) => data.writeInt16LE(sample, index * 2));
  return Buffer.concat([
    Buffer.from('RIFF\0\0\0\0WAVE'),
    chunk('fmt ', format),
    chunk('LIST', Buffer.from('odd')),
    chunk('data', data),
  ]);
}

const tone = (length: number, loudness: number) =>
  Array.from({ length }, (_, index) => (index % 2 ? loudness : -loudness));

test('bars follow the loudness, from 1 to 9', () => {
  const samples = [...tone(1000, 0), ...tone(1000, 5000), ...tone(1000, 10000)];
  expect(soundShape(wav(samples), 3)).toEqual({ seconds: 3, shape: '159' });
});

test('a quiet sound fills the same height as a loud one', () => {
  expect(soundShape(wav([...tone(500, 0), ...tone(500, 300)]), 2).shape).toBe('19');
});

test('both channels of a stereo file count, and its length is not doubled', () => {
  const left = tone(2000, 8000);
  const samples = left.flatMap((sample, index) => [index < 1000 ? 0 : sample, 0]);
  expect(soundShape(wav(samples, 2), 2)).toEqual({ seconds: 2, shape: '19' });
});

test('anything but 16-bit WAV is refused', () => {
  expect(() => soundShape(Buffer.from('ID3 not a wav file at all'), 3)).toThrow('WAV');
});
