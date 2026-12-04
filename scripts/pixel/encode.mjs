import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/** RGBA buffer, row-major, 4 bytes per pixel. Alpha 0 is transparent. */
export function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function lzw(indices, minCodeSize) {
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let codeSize = minCodeSize + 1;
  let next = eoi + 1;
  const dict = new Map();
  const bytes = [];
  let acc = 0;
  let bits = 0;
  const write = (code) => {
    acc |= code << bits;
    bits += codeSize;
    while (bits >= 8) {
      bytes.push(acc & 255);
      acc >>>= 8;
      bits -= 8;
    }
  };
  const reset = () => {
    dict.clear();
    codeSize = minCodeSize + 1;
    next = eoi + 1;
    write(clear);
  };
  reset();
  let prefix = String(indices[0] ?? 0);
  for (let i = 1; i < indices.length; i += 1) {
    const key = `${prefix},${indices[i]}`;
    if (dict.has(key)) {
      prefix = String(dict.get(key));
      continue;
    }
    write(Number(prefix));
    if (next < 4096) {
      dict.set(key, next);
      next += 1;
      if (next === 1 << codeSize && codeSize < 12) codeSize += 1;
    } else {
      reset();
    }
    prefix = String(indices[i]);
  }
  write(Number(prefix));
  write(eoi);
  if (bits > 0) bytes.push(acc & 255);
  return Buffer.from(bytes);
}

function subBlocks(data) {
  const parts = [Buffer.from([8])];
  for (let i = 0; i < data.length; i += 255) {
    const slice = data.subarray(i, i + 255);
    parts.push(Buffer.from([slice.length]), slice);
  }
  parts.push(Buffer.from([0]));
  return Buffer.concat(parts);
}

/**
 * Animated GIF. `frames` are index buffers. Index 0 is transparent.
 * `palette` is an array of [r,g,b], index 0 included.
 */
export function encodeGif(width, height, frames, palette, delayCs = 12) {
  const size = Math.max(2, Math.ceil(Math.log2(palette.length)));
  const tableSize = 1 << size;
  const colors = Buffer.alloc(tableSize * 3);
  palette.forEach(([r, g, b], i) => {
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  });
  const screen = Buffer.alloc(7);
  screen.writeUInt16LE(width, 0);
  screen.writeUInt16LE(height, 2);
  screen[4] = 0x80 | ((size - 1) << 4) | (size - 1);
  screen[5] = 0;
  screen[6] = 0;
  const parts = [Buffer.from('GIF89a'), screen, colors, Buffer.from([0x21, 0xff, 0x0b]), Buffer.from('NETSCAPE2.0'), Buffer.from([3, 1, 0, 0, 0])];
  for (const frame of frames) {
    const gce = Buffer.from([0x21, 0xf9, 0x04, 0x09, delayCs & 255, (delayCs >> 8) & 255, 0, 0]);
    const image = Buffer.alloc(10);
    image[0] = 0x2c;
    image.writeUInt16LE(width, 5);
    image.writeUInt16LE(height, 7);
    parts.push(gce, image, subBlocks(lzw(frame, 8)));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}
