// Where a film stands, read from its files alone. Nothing here runs a line of the film's own code.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseScript, readJson } from './project.mjs';

/** The settings of a film made with lantern, or null: any other folder, and any other film.json. */
export function filmAt(dir) {
  try {
    const film = readJson(join(dir, 'film.json'));
    return film.lantern === 1 && film.cuts && film.voice ? film : null;
  } catch { return null; }
}

// Films that lantern has worked in on this computer. The list lies in the home folder: a downloaded film cannot put itself on it.
const homeList = () => join(process.env.LANTERN_HOME ?? join(homedir(), '.lanternreel'), 'films.json');
const known = () => { try { return readJson(homeList()); } catch { return []; } };
export const isOurs = (dir) => { try { return known().includes(realpathSync(dir)); } catch { return false; } };
export function remember(dir) {
  const path = realpathSync(dir), films = known();
  if (films.includes(path)) return;
  try {
    mkdirSync(join(homeList(), '..'), { recursive: true });
    writeFileSync(homeList(), JSON.stringify([...films.filter((f) => existsSync(f)), path], null, 1));
  } catch { /* a home that cannot be written: the hooks then check words only */ }
}

const read = (path) => { try { return readFileSync(path); } catch { return ''; } };
const names = (dir) => { try { return readdirSync(dir).sort(); } catch { return []; } };

/** One key for everything the picture depends on. */
export function sourcesKey(dir) {
  const hash = createHash('sha1'), add = (path) => hash.update(`${path}\n`).update(read(join(dir, path)));
  for (const f of ['script.md', 'film.json', 'figures.json', 'look.css', 'voice/index.json', ...names(dir).filter((f) => f.endsWith('.mjs'))]) add(f);
  for (const f of names(join(dir, 'recordings'))) add(join('recordings', f, 'clicks.json'));
  for (const f of names(join(dir, 'pictures'))) { const s = statSync(join(dir, 'pictures', f)); if (s.isFile()) hash.update(`${f} ${s.size}`); }
  return hash.digest('hex');
}

const checksPath = (dir) => join(dir, 'build', 'checked.json');
const checks = (dir) => { try { return readJson(checksPath(dir)); } catch { return {}; } };
/** Notes a build: which chapters, on which sources, and whether they were clean. The same clean result keeps its old time. */
export function noteCheck(dir, chapters, clean) {
  const all = checks(dir), key = sourcesKey(dir);
  for (const n of chapters) if (!(clean && all[n]?.clean && all[n].key === key)) all[n] = { key, clean, at: Date.now() };
  writeFileSync(checksPath(dir), JSON.stringify(all, null, 1));
}

const filmPath = (dir, cut) => join(dir, 'out', cut, `${cut}.mp4`);
/** null when the finished film of this cut is what its words and rows say, otherwise one sentence. */
export function staleFilm(dir, film, cut) {
  const path = filmPath(dir, cut);
  if (!existsSync(path) || !Array.isArray(film.cuts[cut])) return null;
  const done = checks(dir), key = sourcesKey(dir), made = statSync(path).mtimeMs;
  if (film.cuts[cut].some((n) => done[n]?.key !== key)) return 'the words, rows or pictures changed after its last check';
  if (film.cuts[cut].some((n) => !done[n].clean)) return 'its last build ended with faults';
  return film.cuts[cut].some((n) => done[n].at > made) ? 'it was made before the last build' : null;
}
export const finishedCuts = (dir, film) => Object.keys(film.cuts).filter((cut) => /^[\w-]+$/.test(cut) && existsSync(filmPath(dir, cut)));

/** Two lines at most. Counts only: words out of a stranger's folder do not go into Claude's context. */
export function whereItStands(dir, film) {
  const chapters = parseScript(String(read(join(dir, 'script.md')))), scenes = chapters.flatMap((c) => c.scenes);
  const flows = new Set([...String(read(join(dir, 'scenes.mjs'))).matchAll(/\bflow: *['"]([\w-]+)['"]/g)].map((m) => m[1]));
  const missing = [...flows].filter((f) => !existsSync(join(dir, 'recordings', f, 'clicks.json'))).length;
  const voice = (() => { try { return readJson(join(dir, 'voice', 'index.json')); } catch { return {}; } })();
  const unspoken = film.voice.engine === 'quiet' ? 0 : scenes.filter((s) => voice[s.id]?.text !== s.text).length;
  const finished = finishedCuts(dir, film), stale = finished.map((cut) => staleFilm(dir, film, cut)).find(Boolean);
  const next = scenes.length < 2 ? 'the story (skill story)'
    : missing ? `${missing} recording${missing > 1 ? 's' : ''} (skill capture)`
      : unspoken ? `${unspoken} scene${unspoken > 1 ? 's' : ''} to speak: lantern voice`
        : !finished.length ? 'a first sketch: lantern build --draft, lantern look (skill build)'
          : stale ? `the finished film is behind (${stale}): lantern make` : 'somebody looks at the film (skill review)';
  return `This folder is a Lanternreel film: ${chapters.length} chapter${chapters.length === 1 ? '' : 's'}, ${scenes.length} scenes, ${finished.length ? `${finished.length} finished cut${finished.length > 1 ? 's' : ''}` : 'nothing finished'}.\nNext: ${next}.`;
}
