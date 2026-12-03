import fs from 'node:fs';
import zlib from 'node:zlib';

// Read-only PNG fixture decoder (8-bit RGB/RGBA); no image dependencies or edits.
export function readPng(path) {
  const b = fs.readFileSync(path);
  let offset = 8,
    width,
    height,
    channels;
  const chunks = [];
  while (offset < b.length) {
    const n = b.readUInt32BE(offset),
      type = b.toString('ascii', offset + 4, offset + 8);
    const data = b.subarray(offset + 8, offset + 8 + n);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || ![2, 6].includes(data[9]) || data[12] !== 0)
        throw new Error('Unsupported PNG fixture');
      channels = data[9] === 6 ? 4 : 3;
    }
    if (type === 'IDAT') chunks.push(data);
    offset += 12 + n;
  }
  const raw = zlib.inflateSync(Buffer.concat(chunks)),
    stride = width * channels,
    pixels = Buffer.alloc(stride * height);
  const paeth = (a, b, c) => {
    const p = a + b - c,
      x = Math.abs(p - a),
      y = Math.abs(p - b),
      z = Math.abs(p - c);
    return x <= y && x <= z ? a : y <= z ? b : c;
  };
  let r = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[r++];
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? pixels[y * stride + x - channels] : 0;
      const b = y ? pixels[(y - 1) * stride + x] : 0;
      const c = y && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      pixels[y * stride + x] =
        (raw[r++] +
          (filter === 0
            ? 0
            : filter === 1
              ? a
              : filter === 2
                ? b
                : filter === 3
                  ? Math.floor((a + b) / 2)
                  : paeth(a, b, c))) &
        255;
    }
  }
  return {
    width,
    height,
    pixels,
    alpha: (x, y) =>
      channels === 4 ? pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] : 255,
  };
}
