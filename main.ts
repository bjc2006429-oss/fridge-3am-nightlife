// One Image: The Fridge at 3 A.M.
// A deterministic Node 22 program (standard library only, no network)
// that paints one PNG: the food's secret night life inside a fridge.
// The pickles run a poker game on the middle shelf, the milk stands
// guard up top, and the cake down below pretends nobody touched it.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 4);

type RGB = [number, number, number];

function blend(x: number, y: number, c: RGB, a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = Math.round(px[i] * (1 - a) + c[0] * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + c[1] * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + c[2] * a);
  px[i + 3] = 255;
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB, a = 1): void {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) blend(x, y, c, a);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) blend(x, y, c, a);
    }
}

function circle(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  ellipse(cx, cy, r, r, c, a);
}

function ring(cx: number, cy: number, r: number, w: number, c: RGB, a = 1): void {
  for (let y = Math.floor(cy - r - w); y <= cy + r + w; y++)
    for (let x = Math.floor(cx - r - w); x <= cx + r + w; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (Math.abs(d - r) <= w / 2) blend(x, y, c, a);
    }
}

function line(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB, a = 1): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c, a);
  }
}

function poly(points: Array<[number, number]>, c: RGB, a = 1): void {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs));
  const x1 = Math.ceil(Math.max(...xs));
  const y0 = Math.floor(Math.min(...ys));
  const y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      if (inside) blend(x, y, c, a);
    }
}

function roundRect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB, a = 1): void {
  rect(x0 + r, y0, x1 - r, y1, c, a);
  rect(x0, y0 + r, x1, y1 - r, c, a);
  circle(x0 + r, y0 + r, r, c, a);
  circle(x1 - r, y0 + r, r, c, a);
  circle(x0 + r, y1 - r, r, c, a);
  circle(x1 - r, y1 - r, r, c, a);
}

function eye(cx: number, cy: number, r: number, lookX: number, lookY: number): void {
  circle(cx, cy, r, [255, 255, 255]);
  circle(cx + lookX, cy + lookY, r * 0.48, [24, 24, 38]);
  circle(cx + lookX + r * 0.16, cy + lookY - r * 0.16, r * 0.15, [255, 255, 255]);
}

const INK: RGB = [26, 30, 52];

// ---- the dark kitchen around the fridge ----
rect(0, 0, W, H, [10, 13, 34]);
for (let i = 0; i < 90; i++) {
  const sx = (i * 173 + 41) % W;
  const sy = (i * 269 + 17) % H;
  if (sx > 120 && sx < 910 && sy > 40 && sy < 985) continue;
  circle(sx, sy, 2.2, [190, 205, 255], 0.55);
}

// ---- fridge body and glowing interior ----
roundRect(132, 46, 892, 978, 34, [70, 92, 128]);
roundRect(156, 70, 868, 954, 26, [196, 226, 238]);
for (let y = 70; y < 954; y++) {
  const t = (y - 70) / 884;
  const c: RGB = [
    Math.round(226 - 52 * t),
    Math.round(242 - 44 * t),
    Math.round(248 - 30 * t),
  ];
  rect(166, y, 858, y + 1, c);
}
// open door edge on the right
poly([[868, 96], [952, 150], [952, 930], [868, 954]], [52, 72, 104]);
poly([[880, 150], [936, 186], [936, 886], [880, 918]], [120, 152, 186]);
rect(892, 330, 928, 344, [70, 92, 128]);
rect(892, 560, 928, 574, [70, 92, 128]);
circle(908, 300, 17, [240, 120, 90]);
circle(908, 520, 17, [250, 205, 90]);

// bulb and its glow
for (let r = 300; r > 40; r -= 26) circle(512, 118, r, [255, 240, 180], 0.05);
circle(512, 112, 30, [255, 246, 196]);
ring(512, 112, 30, 5, [214, 178, 92]);
rect(496, 70, 528, 88, [120, 128, 150]);

// shelves
for (const sy of [356, 646, 922]) {
  rect(172, sy, 852, sy + 12, [140, 176, 200]);
  rect(172, sy + 12, 852, sy + 18, [104, 142, 170]);
}

// wall clock inside, exactly 3:00
circle(238, 158, 52, [255, 255, 255]);
ring(238, 158, 52, 8, INK);
line(238, 158, 238, 122, 8, INK);
line(238, 158, 272, 158, 8, INK);
circle(238, 158, 7, [220, 70, 70]);

// ---- top shelf: the milk stands guard ----
const milkX = 420;
poly([[milkX - 62, 356], [milkX - 62, 218], [milkX, 168], [milkX + 62, 218], [milkX + 62, 356]], [250, 252, 255]);
poly([[milkX - 62, 218], [milkX, 168], [milkX + 62, 218]], [84, 140, 220]);
rect(milkX - 62, 300, milkX + 62, 356, [84, 140, 220]);
circle(milkX, 328, 19, [255, 255, 255]);
eye(milkX - 26, 258, 14, 5, 0);
eye(milkX + 26, 258, 14, 5, 0);
line(milkX - 42, 232, milkX - 12, 242, 7, INK);
line(milkX + 42, 232, milkX + 12, 242, 7, INK);
line(milkX - 14, 288, milkX + 14, 288, 6, INK);
// toothpick spear and bottle-cap shield
line(milkX + 96, 356, milkX + 82, 176, 7, [196, 150, 92]);
poly([[milkX + 82, 140], [milkX + 68, 182], [milkX + 96, 182]], [205, 214, 226]);
circle(milkX - 92, 306, 40, [224, 84, 84]);
ring(milkX - 92, 306, 40, 7, [160, 48, 48]);
circle(milkX - 92, 306, 15, [255, 226, 160]);

// eggs asleep in their carton, snoring
roundRect(596, 300, 824, 356, 12, [206, 172, 128]);
for (let i = 0; i < 3; i++) {
  const ex = 640 + i * 72;
  ellipse(ex, 292, 31, 40, [255, 246, 228]);
  line(ex - 17, 290, ex - 5, 294, 5, INK);
  line(ex + 5, 294, ex + 17, 290, 5, INK);
}
line(782, 238, 812, 238, 7, [90, 110, 160]);
line(812, 238, 782, 266, 7, [90, 110, 160]);
line(782, 266, 812, 266, 7, [90, 110, 160]);
line(820, 196, 844, 196, 6, [90, 110, 160]);
line(844, 196, 820, 220, 6, [90, 110, 160]);
line(820, 220, 844, 220, 6, [90, 110, 160]);

// ---- middle shelf: the pickles' poker game ----
// round table
ellipse(512, 600, 238, 52, [46, 122, 82]);
ellipse(512, 588, 238, 52, [62, 156, 104]);
rect(492, 610, 532, 646, [90, 64, 44]);

function pickle(cx: number, cy: number, tilt: number): void {
  for (let t = -1; t <= 1; t += 0.08) {
    circle(cx + tilt * t * 46, cy + t * 62, 34 - Math.abs(t) * 8, [74, 160, 76]);
  }
  for (let i = 0; i < 7; i++) {
    const t = -0.8 + i * 0.27;
    circle(cx + tilt * t * 46 + ((i * 37) % 25) - 12, cy + t * 62, 5, [140, 205, 120]);
  }
  eye(cx - 14 + tilt * -30, cy - 58, 11, 4, 3);
  eye(cx + 14 + tilt * -30, cy - 58, 11, 4, 3);
}

pickle(268, 520, 0.55);
pickle(756, 520, -0.55);
// cheese wedge player at the back
poly([[452, 560], [572, 560], [512, 452]], [250, 196, 64]);
circle(496, 526, 15, [224, 158, 40]);
circle(536, 540, 11, [224, 158, 40]);
circle(514, 492, 10, [224, 158, 40]);
eye(492, 500, 11, 0, 4);
eye(532, 500, 11, 0, 4);

// cards fanned in front of each player
function card(cx: number, cy: number, suit: RGB): void {
  roundRect(cx - 26, cy - 38, cx + 26, cy + 38, 8, [255, 255, 255]);
  circle(cx, cy - 8, 10, suit);
  poly([[cx - 11, cy + 16], [cx + 11, cy + 16], [cx, cy - 2]], suit);
}
card(352, 556, [214, 60, 60]);
card(398, 566, [40, 44, 66]);
card(626, 566, [214, 60, 60]);
card(672, 556, [40, 44, 66]);
card(512, 584, [214, 60, 60]);

// chip stacks: peas and corn kernels are the money here
for (let s = 0; s < 5; s++) ellipse(446, 616 - s * 11, 24, 9, [90, 190, 90]);
for (let s = 0; s < 3; s++) ellipse(584, 616 - s * 11, 24, 9, [250, 208, 70]);
for (let s = 0; s < 4; s++) ellipse(512, 626 - s * 11, 24, 9, [226, 92, 92]);

// ---- bottom shelf: the cake pretends it was never touched ----
// leftover spaghetti watching from a bowl
ellipse(300, 884, 108, 34, [90, 130, 200]);
poly([[196, 868], [404, 868], [372, 922], [228, 922]], [70, 108, 178]);
ellipse(300, 862, 96, 30, [248, 214, 130]);
for (let i = 0; i < 6; i++) {
  const fx = 238 + i * 24;
  ring(fx, 856 - (i % 3) * 7, 17, 7, [240, 190, 92]);
}
circle(300, 838, 21, [214, 70, 60]);
eye(292, 834, 8, 5, -2);
eye(310, 834, 8, 5, -2);

// the cake, one slice gone, frosting on its face
ellipse(646, 916, 168, 26, [210, 222, 234]);
rect(512, 792, 780, 912, [250, 226, 236]);
rect(512, 792, 780, 826, [244, 150, 190]);
rect(512, 848, 780, 872, [244, 150, 190]);
// the missing slice: a wedge cut out of the top right
poly([[780, 792], [780, 912], [664, 852]], [196, 226, 238]);
poly([[780, 792], [780, 912], [664, 852]], [180, 212, 230], 0.35);
line(780, 792, 664, 852, 6, [226, 170, 196]);
line(780, 912, 664, 852, 6, [226, 170, 196]);
// cherries that remain, and one suspicious empty spot
for (const cx of [548, 606, 664]) {
  circle(cx, 782, 20, [214, 44, 66]);
  circle(cx - 6, 774, 6, [255, 190, 200]);
}
ring(722, 782, 17, 5, [226, 170, 196]);
// guilty eyes looking away, frosting smear for a mouth
eye(566, 884, 13, -6, -3);
eye(606, 884, 13, -6, -3);
ellipse(586, 906, 26, 9, [244, 150, 190]);
// crumb trail leading off the plate
for (let i = 0; i < 6; i++) circle(812 + i * 7, 922 - (i % 2) * 9, 6 - (i % 3), [238, 196, 150]);

// soft vignette so the bulb feels like the only light
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - 512, y - 430) / 760;
    if (d > 0.72) blend(x, y, [6, 8, 24], Math.min(0.42, (d - 0.72) * 0.9));
  }

// ---- PNG encoding (zlib from the standard library) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const out = process.argv[2] ?? "/output/entry.png";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`wrote ${out} (${png.length} bytes, ${W}x${H})`);
