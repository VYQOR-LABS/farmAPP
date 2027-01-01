import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const brandDir = path.join(root, 'public/brand');
const iconsDir = path.join(root, 'public/icons');
const lockupPath = path.join(brandDir, 'mavuno-logo-full.png');
const symbolPath = path.join(brandDir, 'mavuno-symbol.svg');

await mkdir(brandDir, { recursive: true });
await mkdir(iconsDir, { recursive: true });

const roundedMask = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect x="0" y="24" width="1024" height="976" rx="220" fill="white"/></svg>',
);

await sharp(lockupPath)
  .extract({ left: 19, top: 22, width: 173, height: 165 })
  .resize(1024, 976)
  .extend({ top: 24, bottom: 24, background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .composite([{ input: roundedMask, blend: 'dest-in' }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(brandDir, 'mavuno-icon.png'));

const symbolSvg = await readFile(symbolPath);
const makeAppIcon = async (size) => {
  const symbol = await sharp(symbolSvg)
    .resize(Math.floor(size * 0.8), Math.floor(size * 0.8), { fit: 'contain' })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 194, g: 65, b: 12, alpha: 1 },
    },
  })
    .composite([{ input: symbol, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toBuffer();
};

const [
  icon16,
  icon32,
  favicon32,
  appleIcon,
  icon192,
  icon512,
  maskableIcon192,
  maskableIcon512,
] = await Promise.all([
  makeAppIcon(16),
  makeAppIcon(32),
  makeAppIcon(32),
  makeAppIcon(180),
  makeAppIcon(192),
  makeAppIcon(512),
  makeAppIcon(192),
  makeAppIcon(512),
]);

const images = [icon16, icon32];
const header = Buffer.alloc(6 + images.length * 16);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let imageOffset = header.length;

images.forEach((image, index) => {
  const entryOffset = 6 + index * 16;
  const size = index === 0 ? 16 : 32;
  header[entryOffset] = size;
  header[entryOffset + 1] = size;
  header.writeUInt16LE(1, entryOffset + 4);
  header.writeUInt16LE(32, entryOffset + 6);
  header.writeUInt32LE(image.length, entryOffset + 8);
  header.writeUInt32LE(imageOffset, entryOffset + 12);
  imageOffset += image.length;
});

await Promise.all([
  writeFile(path.join(iconsDir, 'favicon.ico'), Buffer.concat([header, ...images])),
  writeFile(path.join(iconsDir, 'favicon.png'), favicon32),
  writeFile(path.join(iconsDir, 'apple-touch-icon.png'), appleIcon),
  writeFile(path.join(iconsDir, 'mavuno-192x192.png'), icon192),
  writeFile(path.join(iconsDir, 'mavuno-512x512.png'), icon512),
  writeFile(path.join(iconsDir, 'mavuno-maskable-192x192.png'), maskableIcon192),
  writeFile(path.join(iconsDir, 'mavuno-maskable-512x512.png'), maskableIcon512),
]);
