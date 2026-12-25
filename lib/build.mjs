// script.md + scenes.mjs + the times of the voice -> one page for each chapter in build/<n>. Stops where a rule is broken.
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOOLKIT, fail, readJson } from './project.mjs';
import { placePeople } from './rooms.mjs';
import { NO_ROW, checkScript } from './rules.mjs';
import { cue, readingPace, subtitles } from './time.mjs';

const LEAD = 0.45, TAIL = 0.8, LAST = 1.8, OVERLAP = 0.7, WHOLE = 1.2;
const TIMES = new Set(['at', 'gone', 'until']);
const VIEW = [1280, 720], BAR = 56;

/** Puts seconds where the rows have words. */
function resolveCues(value, resolve) {
  if (Array.isArray(value)) return value.map((v) => resolveCues(v, resolve));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, TIMES.has(k) ? resolve(v) : resolveCues(v, resolve)]));
}

/** A recording -> its pictures with times: named cues first, the rest evenly between them. */
function resolveScreen(layer, scene, project, resolve, end) {
  const path = project.at('recordings', layer.flow, 'clicks.json');
  if (!existsSync(path)) fail(`${scene.id}: no recording "${layer.flow}". Make it with: lantern capture flows/${layer.flow}.mjs`);
  const steps = readJson(path).steps.filter((s) => s.scene === (layer.scene ?? scene.id)).map((s, i) => ({ ...s, t: i === 0 ? layer.at ?? 0 : layer.cues?.[i] !== undefined ? resolve(layer.cues[i]) : null }));
  if (!steps.length) fail(`${scene.id}: the recording "${layer.flow}" has no pictures for scene ${layer.scene ?? scene.id}`);
  const weight = (s) => (s.act === 'type' ? 0.15 : 1);
  for (let a = 0; a < steps.length;) {
    let b = a + 1;
    while (b < steps.length && steps[b].t === null) b++;
    const until = b < steps.length ? steps[b].t : Math.max(steps[a].t + 0.6, end - 1);
    const total = steps.slice(a, b).reduce((sum, s) => sum + weight(s), 0);
    for (let i = a + 1, t = steps[a].t; i < b; i++) { t += ((until - steps[a].t) * weight(steps[i - 1])) / total; steps[i].t = t; }
    a = b;
  }
  return steps.map(({ img, act, at, focus, t }) => ({ img: `recordings/${layer.flow}/${img}`, act, at, focus, t: +t.toFixed(3) }));
}

/** Rows with seconds, people with boxes, and what is wrong. Reads recordings, writes nothing. */
export function resolveChapter(project, chapter, warn) {
  const { film, rows, rooms, figures, voice } = project;
  const quiet = film.voice.engine === 'quiet';
  let clock = 0;
  const sounds = [], subs = [], problems = [];
  const scenes = chapter.scenes.filter((s) => rows[s.id]).map((scene, i, all) => {
    const said = quiet ? readingPace(scene.text) : voice[scene.id];
    if (!said) fail(`${scene.id}: not spoken yet. Run: lantern voice`);
    if (!quiet && said.text !== scene.text) fail(`${scene.id}: the words changed since they were spoken. Run: lantern voice`);
    const row = structuredClone(rows[scene.id]);
    const lead = row.lead ?? LEAD;
    const dur = +(lead + said.dur + (row.tail ?? (i === all.length - 1 ? LAST : TAIL))).toFixed(3);
    const resolve = (value) => {
      const t = cue(value, { words: said.words, lead, dur });
      if (t === null) { problems.push(`${scene.id}: "${value}" is not in the words of the scene`); return lead; }
      return t;
    };
    const start = +clock.toFixed(3);
    clock += dur;
    const rowWithTimes = resolveCues(row, resolve);
    const layers = rowWithTimes.layers.map((layer) => {
      if (layer.c === 'room') {
        const { errors, people } = placePeople(layer, rooms, figures);
        problems.push(...errors.map((e) => `${scene.id}: ${e}`));
        return { ...layer, people, map: rooms[layer.room] };
      }
      if (layer.c === 'screen') {
        const steps = resolveScreen(layer, scene, project, resolve, layer.gone ?? dur);
        steps.forEach((s, n) => n && steps[n - 1].act === 'click' && sounds.push([start + s.t, 'key']));
        for (const s of steps) if (s.at && (s.at[0] < 0 || s.at[1] < 0 || s.at[0] > VIEW[0] || s.at[1] > VIEW[1])) problems.push(`${scene.id}: the pointer leaves the window (${s.at})`);
        const open = layer.name || !rowWithTimes.intro ? layer.at ?? 0 : rowWithTimes.intro.until;
        for (const l of layer.lift ?? []) if (l.at - open < WHOLE) problems.push(`${scene.id}: the whole window must be seen for ${WHOLE} s before a part comes forward`);
        for (const l of layer.lift ?? []) if (!steps[l.step]) problems.push(`${scene.id}: lift needs the step of the recording whose focus comes forward (0 to ${steps.length - 1})`);
        return { ...layer, steps, bar: BAR };
      }
      if (layer.c === 'windows') {
        const items = layer.items.map((item) => ({ ...item, img: resolveScreen({ ...item, at: 0 }, scene, project, resolve, dur).at(item.n ?? -1).img }));
        return { ...layer, items };
      }
      return layer;
    });
    const hear = (o) => {
      if (Array.isArray(o)) return o.forEach(hear);
      if (!o || typeof o !== 'object') return;
      if (o.sound && typeof o.at === 'number') for (let n = 0; n < (o.n ?? 1); n++) sounds.push([start + o.at + n * (o.each ?? 0), o.sound]);
      Object.values(o).forEach(hear);
    };
    hear(rowWithTimes);
    subs.push(...subtitles(said.words, start + lead, said.dur));
    const stamp = scene.state === 'TESTING' || scene.state === 'NEXT' ? film.words[scene.state] : null;
    return { ...rowWithTimes, id: scene.id, start, dur, lead, layers, stamp, shows: layers.some((l) => l.c === 'screen') };
  });
  problems.forEach(warn);
  return { scenes, sounds, subs, dur: +clock.toFixed(3) };
}

export function buildChapter(project, chapter, warn) {
  const { film } = project, { scenes, sounds, subs, dur } = resolveChapter(project, chapter, warn);
  const dir = project.at('build', chapter.n);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const name of ['pictures', 'recordings', 'fonts']) if (existsSync(project.at(name))) symlinkSync(project.at(name), join(dir, name), 'junction');
  symlinkSync(join(TOOLKIT, 'node_modules', 'gsap', 'dist'), join(dir, 'gsap'), 'junction');

  const art = {};
  const collect = (o) => {
    if (Array.isArray(o)) return o.forEach(collect);
    if (!o || typeof o !== 'object') return;
    for (const v of Object.values(o)) {
      if (typeof v !== 'string') collect(v);
      else if (/^pictures\/.+\.svg$/.test(v)) art[v] ??= existsSync(project.at(v)) ? readFileSync(project.at(v), 'utf8').replace(/^<\?xml.*?\?>/, '') : (warn(`${v} is missing`), '');
      else if (/^pictures\/.+\.(png|jpe?g|webp)$/.test(v) && !existsSync(project.at(v))) warn(`${v} is missing`);
    }
  };
  collect(scenes);
  const data = { n: chapter.n, dur, film: { name: film.name, look: film.look, words: film.words, captions: film.captions }, scenes, subs, art };
  const own = existsSync(project.at('look.css')) ? readFileSync(project.at('look.css'), 'utf8') : '';
  const read = (name) => readFileSync(join(TOOLKIT, 'engine', name), 'utf8');
  const clips = scenes.map((s, i) => {
    const length = Math.min(dur, s.start + s.dur + (i < scenes.length - 1 ? OVERLAP : 0)) - s.start;
    return `<section id="s${i}" class="scene clip" data-start="${s.start}" data-duration="${length.toFixed(3)}" data-track-index="${i % 2}"></section>`;
  }).join('\n');
  writeFileSync(join(dir, 'index.html'), `<!doctype html>
<html lang="${film.language ?? 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=1920, height=1080"><title>${film.name}, ${chapter.n}</title>
<script src="gsap/gsap.min.js"></script><script src="gsap/CustomEase.min.js"></script>
<style>${read('look.css')}\n${own}</style></head>
<body><div id="root" data-composition-id="c${chapter.n}" data-start="0" data-width="1920" data-height="1080" data-duration="${dur}">
${clips}
</div>
<script>${read('engine.js')}\nfilm(${JSON.stringify(data).replaceAll('</', '<\\/')});</script></body></html>\n`);
  writeFileSync(join(dir, 'mix.json'), JSON.stringify({ n: chapter.n, dur, voice: scenes.map((s) => [s.id, +(s.start + s.lead).toFixed(3)]), sounds: sounds.sort((a, b) => a[0] - b[0]), scenes: scenes.map((s) => [s.id, s.start, s.dur, s.stamp]), subs }));
  return { n: chapter.n, dur, scenes: scenes.length };
}

export function build(project, chapters) {
  const problems = checkScript(project.chapters, project.rows);
  const built = chapters.map((c) => buildChapter(project, c, (p) => problems.push(p)));
  return { built, problems: [...new Set(problems)] };
}

/** The rules that need no browser, for rows that are still being written: a quiet voice, and screens only where a recording is there. */
export function quickCheck(project) {
  const there = (flow) => existsSync(project.at('recordings', flow, 'clicks.json'));
  const rows = Object.fromEntries(Object.entries(project.rows).map(([id, row]) => [id, { ...row, layers: (row.layers ?? []).filter((l) => (l.c === 'screen' ? there(l.flow) : l.c !== 'windows' || l.items.every((i) => there(i.flow)))) }]));
  const problems = checkScript(project.chapters, project.rows).filter((p) => !p.endsWith(NO_ROW));
  const draft = { ...project, rows, film: { ...project.film, voice: { engine: 'quiet' } } };
  for (const chapter of project.chapters) {
    try { resolveChapter(draft, chapter, (p) => problems.push(p)); } catch (e) { if (!e.plain) throw e; problems.push(e.message); }
  }
  return [...new Set(problems)];
}
