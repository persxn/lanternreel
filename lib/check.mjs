// Measures the drawn film: text against its box, against the edges of the picture, against other text and the subtitles.
import { readJson } from './project.mjs';
import { launch, openChapter } from './browser.mjs';

const EVERY = 0.5;

/** Runs in the page: every text that can be read now, with its box. */
function readTexts() {
  const root = document.getElementById('root');
  const opacity = (e) => { let o = 1; for (; e && e !== root; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') return 0; o *= Number(s.opacity); } return o; };
  const rect = (r) => [r.left, r.top, r.width, r.height];
  const inkOf = (e) => { const range = document.createRange(); range.selectNodeContents(e); return rect(range.getBoundingClientRect()); };
  // what a clip hides is not read: the cover of a window that has gone up, a scene that opens
  const clipped = (e, r) => {
    for (let p = e; p && p !== root; p = p.parentElement) {
      const m = getComputedStyle(p).clipPath.match(/^inset\(([^)]*?)( round.*)?\)$/);
      if (!m) continue;
      const v = m[1].split(' '), b = p.getBoundingClientRect(), px = (x, whole) => (x?.endsWith('%') ? (parseFloat(x) / 100) * whole : parseFloat(x ?? '0'));
      const top = px(v[0], b.height), right = px(v[1] ?? v[0], b.width), bottom = px(v[2] ?? v[0], b.height), left = px(v[3] ?? v[1] ?? v[0], b.width);
      if (r[1] + r[3] > b.bottom - bottom || r[1] < b.top + top || r[0] < b.left + left || r[0] + r[2] > b.right - right) return true;
    }
    return false;
  };
  // what lies under a later scene that is fully open is not read either: a plain cut, the same window in the same place
  const scenes = [...root.querySelectorAll('.scene')];
  const covers = (scene) => { const w = scene.querySelector('.world'), s = w && getComputedStyle(w), b = w?.getBoundingClientRect(); return !!w && getComputedStyle(scene).visibility !== 'hidden' && Number(s.opacity) > 0.99 && (s.clipPath === 'none' || /^inset\([0px% ]+( round.*)?\)$/.test(s.clipPath)) && b.top < 1 && b.left < 1; };
  const top = scenes.findLastIndex(covers);
  const under = (e) => { const i = scenes.indexOf(e.closest('.scene')); return i >= 0 && i < top; };
  const scale = (e) => { const b = e.getBoundingClientRect(); return e.offsetWidth ? b.width / e.offsetWidth : 1; };
  const texts = [...root.querySelectorAll('[data-text]')].map((e, key) => {
    const ink = inkOf(e), box = e.closest('.box, .window');
    return { key, words: e.textContent.slice(0, 40), ink, box: box && rect(box.getBoundingClientRect()), boxed: box?.classList.contains('box') ?? false, scale: box ? scale(box) : 1, visible: !!e.textContent && opacity(e) > 0.6 && !under(e) && !clipped(e, ink) };
  }).filter((t) => t.visible);
  const caption = [...root.querySelectorAll('.captions p')].find((p) => Number(getComputedStyle(p).opacity) > 0.5);
  return { texts, caption: caption && rect(caption.getBoundingClientRect()) };
}

const meet = (a, b, air = 0) => a[0] < b[0] + b[2] + air && b[0] < a[0] + a[2] + air && a[1] < b[1] + b[3] + air && b[1] < a[1] + a[3] + air;

export function judge(now, later) {
  const found = [];
  const still = now.texts.filter((t) => { const q = later.texts.find((x) => x.key === t.key); return q && Math.abs(q.ink[0] - t.ink[0]) + Math.abs(q.ink[1] - t.ink[1]) + Math.abs(q.ink[2] - t.ink[2]) < 0.8; });
  for (const t of still) {
    const [x, y, w, h] = t.ink;
    if (x < 24 || y < 8 || x + w > 1896 || y + h > 1072) found.push(`"${t.words}" touches or leaves the picture`);
    if (t.box) {
      const air = (t.boxed ? 16 : 2) * t.scale, [bx, by, bw, bh] = t.box;
      if (x < bx + air || y < by + air || x + w > bx + bw - air || y + h > by + bh - air) found.push(`"${t.words}" touches or leaves its box`);
    }
    if (now.caption && meet(t.ink, now.caption)) found.push(`"${t.words}" lies under the subtitles`);
  }
  for (let a = 0; a < still.length; a++) for (let b = a + 1; b < still.length; b++) {
    const [p, q] = [still[a], still[b]];
    // line boxes are higher than letters: a quarter of the smaller height may meet
    const slack = -0.25 * Math.min(p.ink[3], q.ink[3]);
    if (meet(p.ink, q.ink, slack)) found.push(`"${p.words}" and "${q.words}" lie on each other`);
  }
  return found;
}

export async function check(project, names) {
  const browser = await launch();
  const problems = new Set();
  try {
    for (const n of names) {
      const { scenes } = readJson(project.at('build', n, 'mix.json'));
      const c = await openChapter(browser, project, n);
      for (const [id, start, dur, stamp] of scenes) {
        let stamped = !stamp;
        for (let t = 0.6; t < dur - 0.1; t += EVERY) {
          await c.seek(start + t);
          const now = await c.page.evaluate(readTexts);
          stamped ||= now.texts.some((x) => x.words === stamp);
          await c.seek(start + t + 0.06);
          for (const p of judge(now, await c.page.evaluate(readTexts))) problems.add(`${id}: ${p}`);
        }
        if (!stamped) problems.add(`${id}: is not ready yet, and nothing on the screen says "${stamp}"`);
      }
      await c.close();
    }
  } finally { await browser.close(); }
  return [...problems];
}
