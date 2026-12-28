// Cuts and encodes the stills of the sea in src/assets/sea from large captures of the Website's own scene:
//   node scripts/sea-pictures.mjs <folder with the captures>
// The captures are PNG files, taken without the turtle, the plugin icons, the motes and the sign:
//   hero.png, hero-b.png  7680 x 4320, the top of the page (2400 x 1350 points), the second one 1.7 s later
//   hero-tall.png         2580 x 5400, the top of the page on a phone (860 x 1800 points)
//   reef.png, wall.png    7680 x 4320, scrolled to 1500 and 2300 (2400 x 1350 points)
//   floor.png             7680 x 3840, the end of the page (2400 x 1200 points)
//   turtle.png            the turtle alone on a transparent ground, without the scene's glow
// A picture is `<name>-<width>.<format>`. AVIF keeps the colour of every pixel edge, which WebP halves; one WebP stays
// beside it for browsers without AVIF. src/components/SeaPicture.astro offers a page all widths there are.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const captures = process.argv[2];
if (!captures) {
  console.error('usage: node scripts/sea-pictures.mjs <folder with the captures>');
  process.exit(1);
}
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/assets/sea');

// The more pixels a picture has, the finer they are on the screen, and the less each of them shows. No file may pass the
// 250 kB of scripts/check-content.mjs.
const fine = (width) => (width <= 2000 ? 68 : width <= 2880 ? 62 : width <= 3840 ? 52 : 43);
const wide = [1280, 1920, 2880, 3840, 5120];
// The hero is drawn 3 % larger than the window, because it drifts.
const drifting = [1500, 2000, 2880, 3840, 5120];

// `cut` is left, top, width and height as shares of the capture.
const pictures = [
  { name: 'hero', from: 'hero', avif: drifting, webp: [2000] },
  { name: 'swell', from: 'hero-b', cut: [0, 336 / 1080, 1, 144 / 1080], avif: drifting, webp: [2000] },
  { name: 'hero-tall', from: 'hero-tall', cut: [0, 0, 1, 1], avif: [960, 1280], quality: (width) => (width === 960 ? 54 : 48), webp: [960] },
  { name: 'turtle', from: 'turtle', avif: [600, 1120], quality: () => 66, webp: [600] },
  { name: 'reef', from: 'wall', avif: wide, webp: [1920] },
  { name: 'reef-tall', from: 'wall', cut: [540 / 1180, 0, 640 / 1180, 1], avif: [1280], quality: () => 54, webp: [1280] },
  { name: 'floor', from: 'floor', cut: [0, 0, 1, 1060 / 1200], avif: wide, webp: [1920] },
  { name: 'floor-tall', from: 'floor', cut: [488 / 1403, 0, 640 / 1403, 1060 / 1200], avif: [1280], quality: () => 60, webp: [1280] },
  ...[
    ['surface', 'hero', 60 / 2400, 180 / 1350, 1000 / 2400],
    ['reef', 'reef', 372 / 900, 62 / 506.25, 380 / 900],
    ['wall', 'wall', 470 / 900, 150 / 506.25, 420 / 900],
    ['floor', 'floor', 60 / 900, 92 / 450, 380 / 900],
  ].map(([name, from, left, top, width]) => ({ name: `view-${name}`, from, cut: [left, top, width], ratio: 16 / 9, webp: [640, 1120] })),
  ...[
    ['surface', 'hero', 330 / 900, 85 / 506.25],
    ['reef', 'reef', 330 / 900, 110 / 506.25],
    ['wall', 'wall', 330 / 900, 190 / 506.25],
    ['floor', 'floor', 20 / 900, 176 / 450],
  ].map(([name, from, left, top]) => ({ name: `banner-${name}`, from, cut: [left, top, 560 / 900], ratio: 4, webp: [2160] })),
];

const only = process.argv.slice(3);
for (const { name, from, cut = [0, 0, 1, 1], ratio, quality = fine, avif = [], webp = [] } of pictures) {
  if (only.length && !only.includes(name)) continue;
  const source = sharp(path.join(captures, `${from}.png`), { limitInputPixels: false });
  const { width: w, height: h } = await source.metadata();
  const width = Math.round(cut[2] * w);
  const piece = { left: Math.round(cut[0] * w), top: Math.round(cut[1] * h), width, height: Math.round(ratio ? width / ratio : cut[3] * h) };
  const cutout = await source.extract(piece).png({ compressionLevel: 1 }).toBuffer();
  const write = async (size, format, options) => {
    const image = sharp(cutout, { limitInputPixels: false }).resize({ width: size, kernel: 'lanczos3' });
    if (from !== 'turtle') image.removeAlpha();
    const info = await image[format](options).toFile(path.join(out, `${name}-${size}.${format}`));
    console.log(`${name}-${size}.${format}  ${info.width} x ${info.height}  ${(info.size / 1024).toFixed(0)} kB`);
  };
  for (const size of avif) await write(size, 'avif', { quality: quality(size), chromaSubsampling: '4:4:4', effort: 6 });
  for (const size of webp) await write(size, 'webp', { quality: name.startsWith('banner') ? 92 : 82, smartSubsample: true, effort: 6 });
}
