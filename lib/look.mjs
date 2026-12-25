// Contact sheets: twelve small pictures in one file, so that a model (or a person) sees movement for the price of one look.
import sharp from 'sharp';
import { fail, readJson } from './project.mjs';
import { launch, openChapter } from './browser.mjs';

const [W, H, COLS] = [384, 216, 4];

export async function look(project, n, { scene, count = 12 } = {}) {
  const { scenes, dur } = readJson(project.at('build', n, 'mix.json'));
  let from = 0, length = dur;
  if (scene) [, from, length] = scenes.find((s) => s[0] === scene) ?? fail(`chapter ${n} has no scene ${scene}`);
  const times = Array.from({ length: count }, (_, i) => {
    const t = from + (length * (i + 0.6)) / count, start = scenes.findLast((s) => s[1] <= t)[1];
    // on the sheet of a chapter a picture between two scenes only looks like a fault
    return !scene && start > 0 ? Math.max(t, start + 0.8) : t;
  });
  const browser = await launch(), tiles = [];
  try {
    const c = await openChapter(browser, project, n, W / 1920);
    for (const t of times) {
      await c.seek(t);
      const id = scenes.findLast((s) => s[1] <= t)[0];
      const label = Buffer.from(`<svg width="${W}" height="${H}"><rect width="86" height="16" fill="#000"/><text x="4" y="12" font-family="monospace" font-size="10" fill="#fff">${id} ${(t).toFixed(1)}s</text></svg>`);
      tiles.push(await sharp(await c.page.screenshot()).resize(W, H).composite([{ input: label }]).png().toBuffer());
    }
    await c.close();
  } finally { await browser.close(); }
  const out = project.at('build', `look-${scene ?? n}.jpg`), rows = Math.ceil(count / COLS);
  await sharp({ create: { width: W * COLS, height: H * rows, channels: 3, background: '#fff' } })
    .composite(tiles.map((input, i) => ({ input, left: (i % COLS) * W, top: Math.floor(i / COLS) * H }))).jpeg({ quality: 78 }).toFile(out);
  return out;
}
