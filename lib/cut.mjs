// A sheet on green -> one picture for each piece, without a green edge, in reading order; people go into figures.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import sharp from 'sharp';
import { fail } from './project.mjs';

/** Green out, and no green light left on the edges. */
export function keyOut(rgb) {
  const n = rgb.length / 3, out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2], other = Math.max(r, b);
    out[i * 4] = r; out[i * 4 + 1] = Math.min(g, other + 4); out[i * 4 + 2] = b;
    out[i * 4 + 3] = Math.round(255 * (1 - Math.min(1, Math.max(0, (g - other - 18) / 90))));
  }
  return out;
}

/** Pieces of what is not green: boxes in reading order. Pieces closer than a few pixels are one. */
export function findPieces(rgba, W, H) {
  const step = Math.max(1, Math.round(W / 900)), w = Math.ceil(W / step), h = Math.ceil(H / step), solid = new Uint8Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rgba[(y * W + x) * 4 + 3] > 127) solid[Math.floor(y / step) * w + Math.floor(x / step)] = 1;
  const mark = new Int32Array(w * h), pieces = [];
  for (let start = 0; start < w * h; start++) {
    if (!solid[start] || mark[start]) continue;
    const id = pieces.length + 1, stack = [start], p = { id, x0: w, y0: h, x1: 0, y1: 0, area: 0 };
    mark[start] = id;
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i - x) / w;
      p.area++; p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const a = x + dx, b = y + dy, j = b * w + a;
        if (a >= 0 && b >= 0 && a < w && b < h && solid[j] && !mark[j]) { mark[j] = id; stack.push(j); }
      }
    }
    pieces.push(p);
  }
  // a picture maker's own small sign in the lower right corner belongs to no piece
  const real = pieces.filter((p) => p.area > w * h * 0.0008 && !(p.x0 > w * 0.93 && p.y0 > h * 0.88));
  const rows = [];
  for (const p of real.sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)) {
    const row = rows.at(-1), ref = row?.[0];
    if (ref && Math.min(ref.y1, p.y1) - Math.max(ref.y0, p.y0) > 0.35 * Math.min(ref.y1 - ref.y0, p.y1 - p.y0)) row.push(p); else rows.push([p]);
  }
  return { mark, w, step, pieces: rows.flatMap((r) => r.sort((a, b) => a.x0 - b.x0)).map((p) => ({ ...p, edge: p.x0 === 0 || p.y0 === 0 || p.x1 === w - 1 || p.y1 === h - 1 })) };
}

export async function cutSheet(project, sheet, as, { sits = false } = {}) {
  const [who, names] = [as.split(':')[0], (as.split(':')[1] ?? '').split(',').filter(Boolean)];
  if (!names.length) fail('--as who:pose,pose  or  --as things:name,name');
  const { data, info } = await sharp(sheet).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info, rgba = keyOut(data), { mark, w, step, pieces } = findPieces(rgba, W, H);
  if (pieces.length !== names.length) fail(`${basename(sheet)}: ${pieces.length} pieces for ${names.length} names. They touch each other, or one is missing: ask for the sheet again, with more space`);
  const cut = pieces.findIndex((p) => p.edge);
  if (cut >= 0) fail(`${basename(sheet)}: "${names[cut]}" is cut off by the edge of the sheet. Ask again`);

  mkdirSync(project.at('pictures'), { recursive: true });
  const tallest = Math.max(...pieces.map((p) => p.y1 - p.y0)), figures = {}, lines = [], tiles = [];
  for (const [i, p] of pieces.entries()) {
    const left = Math.max(0, (p.x0 - 1) * step), top = Math.max(0, (p.y0 - 1) * step), width = Math.min(W, (p.x1 + 2) * step) - left, height = Math.min(H, (p.y1 + 2) * step) - top;
    const piece = Buffer.alloc(width * height * 4);
    let feetX = 0, feetN = 0, last = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const from = ((y + top) * W + x + left) * 4, cell = mark[Math.floor((y + top) / step) * w + Math.floor((x + left) / step)];
      if (cell && cell !== p.id) continue; // a neighbour that reaches into the box
      rgba.copy(piece, (y * width + x) * 4, from, from + 4);
      if (rgba[from + 3] > 127) { last = y; if (y > height * 0.94) { feetX += x; feetN++; } }
    }
    const name = who === 'things' ? names[i] : `${who}-${names[i]}`, src = `pictures/${name}.png`;
    await sharp(piece, { raw: { width, height, channels: 4 } }).png().toFile(project.at(src));
    figures[names[i]] = { src, size: [width, height], feet: [+(feetN ? feetX / feetN / width : 0.5).toFixed(3), +((last + 1) / height).toFixed(3)], tall: +((sits ? 0.56 : 1) * ((p.y1 - p.y0) / tallest)).toFixed(3), ...(sits ? { sits: true } : {}) };
    lines.push(`  ${src}  ${width}x${height}`);
    tiles.push({ input: await sharp(piece, { raw: { width, height, channels: 4 } }).resize(230, 230, { fit: 'inside' }).png().toBuffer(), left: (i % 5) * 240 + 5, top: Math.floor(i / 5) * 240 + 5 });
  }
  if (who !== 'things') {
    writeFileSync(project.at('figures.json'), `${JSON.stringify({ ...project.figures, [who]: { ...project.figures[who], ...figures } }, null, 1)}\n`);
    lines.push('  figures.json knows them now');
  }
  mkdirSync(project.at('build'), { recursive: true });
  const out = project.at('build', `cut-${basename(sheet).replace(/\.\w+$/, '')}.jpg`);
  await sharp({ create: { width: 1200, height: Math.ceil(names.length / 5) * 240, channels: 3, background: '#8794a8' } }).composite(tiles).jpeg({ quality: 80 }).toFile(out);
  return `${lines.join('\n')}\nlook once at ${out}`;
}
