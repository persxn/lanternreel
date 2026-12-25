// The whole way in a real browser: a new film from the example, one good build, then one with faults.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/lantern', import.meta.url));
const film = join(mkdtempSync(join(tmpdir(), 'lantern-')), 'film');
const env = { ...process.env, LANTERN_HOME: join(film, '..', 'home') };
const run = (...args) => { const r = spawnSync(process.execPath, [bin, ...args], { cwd: args[0] === 'init' ? undefined : film, encoding: 'utf8', env }); return { ok: r.status === 0, text: r.stdout + r.stderr }; };
const change = (file, from, to) => { const p = join(film, file), s = readFileSync(p, 'utf8'); assert.ok(s.includes(from), `${file} has "${from}"`); writeFileSync(p, s.replace(from, to)); };

test('init, capture, build', () => {
  assert.ok(run('init', film).ok);
  for (const flow of ['street', 'oven']) assert.match(run('capture', `flows/${flow}.mjs`).text, /2 pictures/);
  const r = run('build');
  assert.ok(r.ok, r.text);
  assert.match(r.text, /all checks passed/);
});

test('several screens stand side by side as whole windows', () => {
  change('scenes.mjs', "{ c: 'end',", "{ c: 'windows', name: 'Ovenlist', box: [140, 560, 1200], items: [{ flow: 'street', scene: '2.1', name: 'For the street' }, { flow: 'oven', scene: '2.2', name: 'For the oven' }] },\n      { c: 'end',");
  change('script.md', '### 2.4 The name · DRAWN', '### 2.4 The name · TESTING');
  const r = run('build', '2');
  assert.ok(r.ok, r.text);
});

test('a recording says where an edge cuts through words', () => {
  writeFileSync(join(film, 'flows', 'cut.mjs'), "export const site = 'site';\nexport const width = 700;\nexport default async ({ open, page, snap }) => { await open('/index.html#oven'); await page.addStyleTag({ content: 'h1{white-space:nowrap;font-size:140px}' }); await snap('2.2', { focus: '#sum-rye strong' }); };\n");
  const r = run('capture', 'flows/cut.mjs');
  assert.ok(!r.ok);
  assert.match(r.text, /the window cuts through "For the oven/);
});

test('the build stops: text out of its box, a cue nobody says, feet above the floor, a lamp over a head', () => {
  change('scenes.mjs', "{ c: 'words', box: [110", "{ c: 'card', box: [1300, 500, 300, 90], text: 'Far too many words for such a small card, so they run out of it' },\n      { c: 'words', box: [110");
  change('scenes.mjs', "at: 'how much'", "at: 'how little'");
  change('scenes.mjs', 'x: 860, feet: 965', 'x: 860, feet: 700');
  change('scenes.mjs', 'box: [1100, 0, 140, 208]', 'box: [600, 0, 140, 208]');
  const r = run('build');
  assert.ok(!r.ok);
  for (const re of [/1\.1: "Far too many.*leaves its box/, /"how little" is not in the words/, /2\.3: ines .*the feet are at 700/, /1\.2: the lamp hangs over "lamp"/]) assert.match(r.text, re);
});

test('an almost empty film builds, and every skill is in the repository', () => {
  const bare = join(film, '..', 'bare');
  assert.ok(run('init', bare, '--blank').ok);
  const r = spawnSync(process.execPath, [bin, 'build'], { cwd: bare, encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const root = fileURLToPath(new URL('..', import.meta.url));
  const tracked = spawnSync('git', ['ls-files', 'skills'], { cwd: root, encoding: 'utf8' });
  if (tracked.status === 0) for (const name of readdirSync(join(root, 'skills'))) assert.ok(tracked.stdout.includes(`skills/${name}/SKILL.md`), `skills/${name} is not in git`);
});
