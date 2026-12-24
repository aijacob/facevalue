import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

/** JPEG or PNG bytes to RGBA pixels, turned the right way up. */
export function decode(bytes) {
  const b = Buffer.from(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength ?? bytes.length);
  if (b[0] === 0x89 && b[1] === 0x50) return pick(PNG.sync.read(b));
  if (b[0] === 0xff && b[1] === 0xd8) return turn(pick(jpeg.decode(b, { useTArray: true, maxMemoryUsageInMB: 1024, maxResolutionInMP: 150 })), orientation(b));
  throw new Error('Only JPG and PNG pictures can be read here. The web app opens anything your browser can.');
}

const pick = ({ data, width, height }) => ({ data, width, height });

function orientation(b) {
  let i = 2;
  while (i + 4 < b.length && b[i] === 0xff) {
    const size = b.readUInt16BE(i + 2);
    if (b[i + 1] === 0xe1 && b.toString('latin1', i + 4, i + 8) === 'Exif') {
      const t = i + 10, end = Math.min(b.length, i + 2 + size), le = b[t] === 0x49;
      const u16 = (p) => (p + 2 > end ? 0 : le ? b.readUInt16LE(p) : b.readUInt16BE(p));
      const u32 = (p) => (p + 4 > end ? 0 : le ? b.readUInt32LE(p) : b.readUInt32BE(p));
      const dir = t + u32(t + 4), n = u16(dir);
      for (let k = 0; k < n; k++) if (u16(dir + 2 + k * 12) === 0x0112) return u16(dir + 10 + k * 12);
      return 1;
    }
    if (b[i + 1] === 0xda) break;
    i += 2 + size;
  }
  return 1;
}

function turn(img, o) {
  if (!(o >= 2 && o <= 8)) return img;
  const { data, width: w, height: h } = img, swap = o > 4, W = swap ? h : w, H = swap ? w : h, out = new Uint8Array(data.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [sx, sy] = [, , [w - 1 - x, y], [w - 1 - x, h - 1 - y], [x, h - 1 - y], [y, x], [y, h - 1 - x], [w - 1 - y, h - 1 - x], [w - 1 - y, x]][o];
    const a = (sy * w + sx) * 4, b = (y * W + x) * 4;
    out[b] = data[a]; out[b + 1] = data[a + 1]; out[b + 2] = data[a + 2]; out[b + 3] = data[a + 3];
  }
  return { data: out, width: W, height: H };
}
