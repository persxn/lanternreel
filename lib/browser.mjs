// The film's pages in a browser: seek to a second, measure, take a picture.
import { existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';
import { fail } from './project.mjs';

/** Playwright's small headless browser; the renderer uses the same one, so pictures are measured as they are drawn. */
export function browserPath() {
  if (process.env.LANTERN_BROWSER) return process.env.LANTERN_BROWSER;
  const [, cache, version] = chromium.executablePath().match(/^(.*)chromium-(\d+)/) ?? [];
  const shell = `${cache}chromium_headless_shell-${version}`;
  if (cache && existsSync(shell)) for (const dir of readdirSync(shell)) for (const file of ['chrome-headless-shell', 'headless_shell', 'chrome-headless-shell.exe', 'headless_shell.exe']) {
    if (existsSync(join(shell, dir, file))) return join(shell, dir, file);
  }
  return chromium.executablePath();
}

export async function launch(options = {}) {
  const executablePath = browserPath();
  if (!existsSync(executablePath)) fail('no browser yet. Run: lantern setup');
  return chromium.launch({ executablePath, ...options });
}

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };

/** Serves one folder on this computer only, on a free port. */
export async function serve(dir) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\]|\.\.)+/, '');
    try {
      const file = join(dir, path || 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/** Opens a built chapter. seek(t) shows the picture at that second, as the renderer will. */
export async function openChapter(browser, project, n, scale = 1) {
  const site = await serve(project.at('build', n));
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
  const troubles = [];
  page.on('pageerror', (e) => troubles.push(`the page stops: ${e.message}`));
  page.on('response', (r) => r.status() === 404 && !r.url().endsWith('favicon.ico') && troubles.push(`missing file: ${new URL(r.url()).pathname.slice(1)}`));
  await page.goto(site.url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (troubles.length) { site.close(); fail(`chapter ${n}: ${[...new Set(troubles)].join('; ')}`); }
  const seek = (t) => page.evaluate((time) => {
    const root = document.getElementById('root');
    window.__timelines[root.dataset.compositionId].time(time);
    for (const s of root.querySelectorAll('.clip')) {
      const from = Number(s.dataset.start), to = from + Number(s.dataset.duration);
      s.style.visibility = time >= from - 1e-6 && time < to ? '' : 'hidden';
    }
  }, t);
  return { page, seek, close: async () => { await page.close(); site.close(); } };
}
