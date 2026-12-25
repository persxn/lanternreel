// Reads a film's folder: film.json (settings), script.md (the words), scenes.mjs (what is seen).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TOOLKIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const STATES = ['LIVE', 'TESTING', 'NEXT', 'DRAWN'];
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const fail = (message) => { throw Object.assign(new Error(message), { plain: true }); };

/** script.md -> [{ n, title, scenes: [{ id, title, state, text, notes }] }] */
export function parseScript(markdown) {
  const chapters = [];
  let scene;
  for (const line of markdown.split('\n')) {
    let m;
    if ((m = line.match(/^## (\S+) (.+)$/))) {
      chapters.push({ n: m[1], title: m[2].trim(), scenes: [] });
      scene = null;
    } else if ((m = line.match(/^### (\S+) (.+?)(?: · (\w+))?\s*$/))) {
      if (!chapters.length) fail(`script.md: scene ${m[1]} stands before the first chapter (## 1 Title)`);
      scene = { id: m[1], title: m[2], state: m[3] ?? null, text: '', notes: {} };
      chapters.at(-1).scenes.push(scene);
    } else if (scene && line.startsWith('>')) {
      scene.text = `${scene.text} ${line.slice(1).trim()}`.trim();
    } else if (scene && (m = line.match(/^- (\w+): (.+)$/))) {
      scene.notes[m[1].toLowerCase()] = m[2].trim();
    }
  }
  return chapters;
}

/** [0.8] in the words is a pause; everything else is spoken. */
export const spoken = (text) => text.replace(/\[[\d.]+\]\s*/g, '');

export async function loadProject(dir = process.cwd()) {
  const at = (...parts) => join(dir, ...parts);
  if (!existsSync(at('film.json'))) fail(`no film.json in ${dir}. Start one with: lantern init <folder>`);
  const film = readJson(at('film.json'));
  const chapters = parseScript(readFileSync(at('script.md'), 'utf8'));
  const { default: rows, rooms = {} } = await import(pathToFileURL(at('scenes.mjs')).href);
  const figures = existsSync(at('figures.json')) ? readJson(at('figures.json')) : {};
  const voicePath = at('voice', 'index.json');
  const voice = existsSync(voicePath) ? readJson(voicePath) : {};
  return { dir, at, film, chapters, rows, rooms, figures, voice };
}

export const pickChapters = (chapters, names) => {
  if (!names.length) return chapters;
  return names.map((n) => chapters.find((c) => c.n === n) ?? fail(`script.md has no chapter ${n}`));
};
