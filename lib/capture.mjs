// Plays a flow against the product and keeps stills at twice the size, with clicks.json: where the pointer went, what mattered.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fail } from './project.mjs';
import { launch, serve } from './browser.mjs';

const [WIDTH, HEIGHT] = [1280, 720];

const PRIVATE = [
  ['an email address', /[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
  ['a phone number', /(?<![\w.])\+?\d[\d ()-]{8,}\d(?![\w.])/],
  ['a key or token', /\b(sk|pk|ghp|gho|xox[abp]|AKIA)[-_A-Za-z0-9]{12,}/],
  ['an address of this computer', /\b(localhost|127\.0\.0\.1|192\.168\.|10\.\d+\.\d+\.)/],
];

/** What nobody may see in a film: returned as sentences. `allow` is a list from film.json. */
export const privateThings = (text, allow = []) => PRIVATE.flatMap(([what, re]) => { const m = text.match(re); return m && !allow.includes(m[0]) ? [`${what}: ${m[0].trim()}`] : []; });

/** Runs in the page: lines of text that an edge cuts through. Whole windows are of no use when a word ends at the frame. */
function cutText({ box: [x, y, w, h], sidesOnly }) {
  const cut = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, e = node.parentElement;
    if (!node.data.trim() || e.closest('script, style') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.right <= x || r.left >= x + w || r.bottom <= y || r.top >= y + h) continue;
      // a line box is higher than its letters
      const slack = r.height * 0.25;
      if (r.left < x - 1 || r.right > x + w + 1 || (!sidesOnly && (r.top < y - slack || r.bottom > y + h + slack))) cut.add(node.data.trim().slice(0, 40));
    }
  }
  return [...cut];
}

export async function capture(project, file) {
  const flow = await import(pathToFileURL(resolve(file)).href), name = basename(file).replace(/\.m?js$/, '');
  const local = flow.site ? await serve(project.at(flow.site)) : null;
  const base = local?.url ?? flow.url ?? fail(`${file} exports neither a site (folder) nor a url`);
  const dir = project.at('recordings', name), steps = [], pages = new Set(), cuts = new Set();
  // a narrower window lets the product fold itself, and everything in it becomes larger in the film
  const width = flow.width ?? WIDTH, k = WIDTH / width, height = Math.round(HEIGHT / k);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 * k, reducedMotion: 'reduce', bypassCSP: true, ...flow.context }); // or a strict page refuses the style below without a word
    const page = await context.newPage();
    await page.addInitScript((css) => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }), `::-webkit-scrollbar{width:0;height:0}html{scroll-behavior:auto!important}${flow.hide ? `${flow.hide}{display:none!important}` : ''}`);
    const boxOf = async (target) => {
      if (!target || Array.isArray(target)) return target ?? null;
      const b = await (typeof target === 'string' ? page.locator(target) : target).first().boundingBox();
      if (!b) fail(`${name}: nothing to be seen at ${target}`);
      return [b.x, b.y, b.width, b.height].map(Math.round);
    };
    const settle = async (ms = 250) => { await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {}); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(ms); };
    const open = async (path) => { await page.goto(new URL(path, base).href); await settle(); };
    /** A picture for a scene. `click` is pressed after the picture; `focus` is what matters in it. */
    const snap = async (scene, { click, focus, act } = {}) => {
      await settle();
      const target = await boxOf(click), img = `${String(steps.length + 1).padStart(3, '0')}.png`;
      const at = target && [Math.round(target[0] + target[2] / 2), Math.round(target[1] + target[3] / 2)];
      if (at && (at[0] < 0 || at[1] < 0 || at[0] > width || at[1] > height)) fail(`${name} ${img}: the pointer is outside the window (${at}). Scroll first`);
      pages.add(await page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('input, textarea')].map((e) => e.value)].join('\n')));
      await page.screenshot({ path: `${dir}/${img}` });
      const seen = (await boxOf(focus)) ?? [0, 0, width, height];
      // a long page always ends somewhere: with a focus, only the focus must stand whole from top to bottom
      const edges = [['the window', { box: [0, 0, width, height], sidesOnly: !!focus }], ...(focus ? [['the focus', { box: seen }]] : [])];
      for (const [edge, what] of edges) for (const t of await page.evaluate(cutText, what)) cuts.add(`${name} ${img}: ${edge} cuts through "${t}"`);
      const inFilm = (box) => box.map((v) => Math.round(v * k));
      steps.push({ scene, img, act: act ?? (click ? 'click' : 'look'), ...(at ? { at: inFilm(at) } : {}), focus: inFilm(seen) });
      if (click) await (typeof click === 'string' ? page.locator(click) : click).first().click();
    };
    /** Types like a person: a picture every few letters. */
    const type = async (scene, target, text, { every = 4 } = {}) => {
      const field = typeof target === 'string' ? page.locator(target) : target;
      await field.click();
      for (let i = 0; i < text.length; i += every) { await page.keyboard.type(text.slice(i, i + every)); await snap(scene, { act: 'type', focus: field }); }
    };
    await flow.default({ page, open, snap, type });
  } finally { await browser.close(); local?.close(); }
  if (!steps.length) fail(`${name}: the flow took no picture`);
  const text = [...pages].join('\n');
  writeFileSync(`${dir}/clicks.json`, JSON.stringify({ flow: name, size: [WIDTH, HEIGHT], steps }, null, 1));
  writeFileSync(`${dir}/words.txt`, text);
  return { name, steps: steps.length, problems: [...privateThings(text, project.film.allow).map((p) => `${name} shows ${p}`), ...cuts] };
}
