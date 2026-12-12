/**
 * Generates the exact cobe land dots that fall inside India, so they can be
 * re-drawn as markers (cobe has no per-country colouring).
 *
 * cobe draws land dots on a spherical Fibonacci lattice of `mapSamples` points
 * and keeps those whose spot on its built-in world-map texture is land. This
 * script rebuilds that lattice with the same maths as cobe's shader, decodes
 * the same texture from node_modules/cobe, and keeps the points that are land
 * AND inside a simplified outline of India.
 *
 * Usage:  node scripts/gen-india-dots.mjs [mapSamples]
 * Re-run whenever MAP_SAMPLES changes in components/globe/globe-section.tsx.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const MAP_SAMPLES = Number(process.argv[2] ?? 20000);

// --- 1. Decode cobe's world-map texture (1-bit greyscale PNG) ---------------
const bundle = readFileSync("node_modules/cobe/dist/index.esm.js", "utf8");
const b64 = bundle.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/)?.[1];
if (!b64) throw new Error("Could not find cobe's map texture");
const png = Buffer.from(b64, "base64");

let pos = 8;
let width = 0;
let height = 0;
let bitDepth = 0;
let colorType = 0;
const idat = [];
while (pos < png.length) {
  const len = png.readUInt32BE(pos);
  const type = png.toString("ascii", pos + 4, pos + 8);
  const data = png.subarray(pos + 8, pos + 8 + len);
  if (type === "IHDR") {
    width = data.readUInt32BE(0);
    height = data.readUInt32BE(4);
    bitDepth = data[8];
    colorType = data[9];
  } else if (type === "IDAT") idat.push(data);
  pos += 12 + len;
}
if (bitDepth !== 1 || colorType !== 0) {
  throw new Error(
    `Unexpected texture format: ${bitDepth}-bit, type ${colorType}`,
  );
}

const raw = inflateSync(Buffer.concat(idat));
const stride = Math.ceil(width / 8);
const pixels = new Uint8Array(stride * height);
for (let y = 0; y < height; y++) {
  const filter = raw[y * (stride + 1)];
  for (let x = 0; x < stride; x++) {
    const cur = raw[y * (stride + 1) + 1 + x];
    const a = x > 0 ? pixels[y * stride + x - 1] : 0;
    const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
    const c = x > 0 && y > 0 ? pixels[(y - 1) * stride + x - 1] : 0;
    let v = cur;
    if (filter === 1) v = cur + a;
    else if (filter === 2) v = cur + b;
    else if (filter === 3) v = cur + ((a + b) >> 1);
    else if (filter === 4) {
      const p = a + b - c;
      const pa = Math.abs(p - a);
      const pb = Math.abs(p - b);
      const pc = Math.abs(p - c);
      v = cur + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
    }
    pixels[y * stride + x] = v & 0xff;
  }
}

const isLand = (lat, lng) => {
  const u = ((((lng + 180) / 360) % 1) + 1) % 1;
  const v = (((0.5 - lat / 180) % 1) + 1) % 1;
  const x = Math.min(width - 1, Math.floor(u * width));
  const y = Math.min(height - 1, Math.floor(v * height));
  return ((pixels[y * stride + (x >> 3)] >> (7 - (x & 7))) & 1) === 1;
};

// --- 2. India outline (lat, lng), simplified, official boundary -------------
const INDIA = [
  [37.0, 74.6],
  [35.8, 77.8],
  [35.6, 79.9],
  [34.3, 79.6],
  [32.6, 79.4],
  [31.0, 79.1],
  [30.2, 80.3],
  [28.7, 80.1],
  [27.6, 83.3],
  [26.6, 85.6],
  [26.4, 88.1],
  [27.9, 88.1],
  [27.2, 88.9],
  [26.8, 89.6],
  [26.8, 92.0],
  [27.8, 92.0],
  [28.3, 93.6],
  [29.4, 96.1],
  [28.2, 97.3],
  [27.3, 96.9],
  [26.0, 95.1],
  [24.0, 94.2],
  [23.0, 93.4],
  [21.9, 92.6],
  [23.0, 91.8],
  [24.2, 91.6],
  [25.2, 92.0],
  [25.2, 90.0],
  [26.0, 89.4],
  [26.3, 88.4],
  [25.3, 88.1],
  [24.3, 88.6],
  [22.9, 88.9],
  [21.6, 89.1],
  [21.6, 87.8],
  [20.2, 86.5],
  [19.3, 84.9],
  [17.7, 83.3],
  [16.3, 81.6],
  [15.7, 80.3],
  [13.4, 80.3],
  [12.0, 79.9],
  [10.3, 79.8],
  [9.3, 79.0],
  [8.1, 77.5],
  [8.9, 76.5],
  [11.5, 75.6],
  [14.8, 74.1],
  [18.0, 72.9],
  [20.2, 72.7],
  [22.3, 72.6],
  [21.0, 72.0],
  [20.8, 71.0],
  [22.3, 69.0],
  [22.8, 70.4],
  [23.5, 68.2],
  [24.3, 68.8],
  [24.6, 71.1],
  [26.0, 70.1],
  [27.0, 69.6],
  [28.0, 70.6],
  [29.0, 72.0],
  [30.0, 73.4],
  [31.0, 74.6],
  [32.5, 74.6],
  [33.6, 73.8],
  [34.8, 73.2],
  [35.9, 72.6],
  [36.6, 73.8],
];

const inIndia = (lat, lng) => {
  let inside = false;
  for (let i = 0, j = INDIA.length - 1; i < INDIA.length; j = i++) {
    const [yi, xi] = INDIA[i];
    const [yj, xj] = INDIA[j];
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
};

// --- 3. cobe's Fibonacci lattice (mirrors the shader's maths) ---------------
// The shader builds fract(k * 0.618034) bit by bit from these constants.
const BITS = [
  [16384, 0.868872],
  [8192, 0.934436],
  [4096, 0.467218],
  [2048, 0.733609],
  [1024, 0.866804],
  [512, 0.433402],
  [256, 0.216701],
  [128, 0.108351],
  [64, 0.554175],
  [32, 0.777088],
  [16, 0.888544],
  [8, 0.944272],
  [4, 0.472136],
  [2, 0.236068],
  [1, 0.618034],
];

const dots = [];
for (let k = 0; k < MAP_SAMPLES; k++) {
  const y = 1 - (2 * k) / MAP_SAMPLES;
  let a = k;
  let b = 0;
  for (const [bit, value] of BITS) {
    if (a >= bit) {
      a -= bit;
      b += value;
    }
  }
  const lon = (b % 1) * 2 * Math.PI;
  const lat = (Math.asin(y) * 180) / Math.PI;
  let lng = (-lon * 180) / Math.PI;
  lng = ((((lng + 180) % 360) + 360) % 360) - 180;
  if (lat < 5 || lat > 38 || lng < 66 || lng > 99) continue;
  if (isLand(lat, lng) && inIndia(lat, lng)) {
    dots.push([+lat.toFixed(3), +lng.toFixed(3)]);
  }
}

const out = `// Generated by scripts/gen-india-dots.mjs, do not edit by hand.
// cobe land dots inside India for mapSamples = ${MAP_SAMPLES}.

export const INDIA_DOTS_SAMPLES = ${MAP_SAMPLES};

export const INDIA_DOTS: [number, number][] = ${JSON.stringify(dots)};
`;
writeFileSync("components/globe/india-dots.ts", out);
console.log(`${dots.length} India dots written (mapSamples ${MAP_SAMPLES})`);
