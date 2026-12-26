// Speaks each sentence once and keeps it by the hash of its words, listens to it, and says where every word begins.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOOLKIT, fail, readJson } from './project.mjs';
import { RATE } from './sound.mjs';
import { norm, readingPace } from './time.mjs';
import { load, saveWav } from './wav.mjs';

const GAP = 0.36;
const PYTHON = () => process.env.LANTERN_PYTHON ?? 'python3';

/** "One. Two, three? [0.4] Four." -> [{ text, before }]: a sentence each, with the pause before it. */
export function sentences(text) {
  const out = [];
  let before = 0;
  for (const part of text.split(/(\[[\d.]+\])/)) {
    const pause = part.match(/^\[([\d.]+)\]$/);
    if (pause) { before = GAP + Number(pause[1]); continue; }
    for (const s of part.split(/(?<=[.?!])\s+/).map((x) => x.trim()).filter(Boolean)) { out.push({ text: s, before: out.length ? before || GAP : 0 }); before = 0; }
  }
  return out;
}

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const inWords = (word) => { const n = Number(word); return /^\d{1,2}$/.test(word) ? (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ONES[n % 10] : '')) : word; };
const letters = (words) => words.flatMap((w) => w.replace('%', ' percent').split(' ')).map((w) => inWords(norm(w))).join('');

/** 1 when both are the same letters, 0 when nothing agrees. */
export function alike(a, b) {
  const [x, y] = [letters(a), letters(b)];
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const next = [i];
    for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    row = next;
  }
  return 1 - row[y.length] / Math.max(1, x.length, y.length);
}

/** The script's words with the times the ear gave; words it misheard lie between their neighbours. */
export function wordTimes(text, heard, dur) {
  const guess = readingPace(text), scale = dur / guess.dur;
  const words = guess.words.map(([w, t]) => [w, t * scale, false]);
  let from = 0;
  for (const word of words) {
    const at = heard.findIndex(([h], i) => i >= from && i < from + 4 && inWords(norm(h)) === inWords(norm(word[0])));
    if (at >= 0) { word[1] = heard[at][1]; word[2] = true; from = at + 1; }
  }
  // the unheard: the guess, moved and stretched between the nearest words that were heard
  words.forEach((word, i) => {
    if (word[2]) return;
    const a = words.slice(0, i).findLastIndex((w) => w[2]), b = words.findIndex((w, k) => k > i && w[2]);
    const g = (k) => (k < 0 ? 0 : k >= words.length ? dur : guess.words[k][1] * scale), at = (k, edge) => (k < 0 ? edge : words[k][1]);
    const [ga, gb, ta, tb] = [a < 0 ? 0 : g(a), b < 0 ? dur : g(b), at(a, 0), at(b, dur)];
    word[1] = ta + ((g(i) - ga) / Math.max(0.01, gb - ga)) * (tb - ta);
  });
  return words.map(([w, t]) => [w, +Math.max(0, t).toFixed(3)]);
}

/** Names that the ear writes in its own way, though they were said right: "heard": { "Ovenlist": ["oven list"] }. */
export const heardAs = (heard, names = {}) => Object.entries(names).reduce((s, [name, ways]) => ways.reduce((t, way) => t.replace(new RegExp(way.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), name), s), heard);

function speaker(voice) {
  if (voice.engine === 'hyperframes') return (text, out) => [process.execPath, join(TOOLKIT, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs'), 'tts', text, '-v', voice.voice ?? 'af_heart', '-o', out, ...(voice.speed ? ['-s', String(voice.speed)] : [])];
  if (voice.engine === 'command') return (text, out) => voice.speak.map((a) => a.replaceAll('{text}', text).replaceAll('{out}', out));
  return fail(`film.json: voice.engine is "${voice.engine}". It can be quiet, hyperframes or command`);
}

function run([cmd, ...args], what) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1e9, env: { HYPERFRAMES_PYTHON: PYTHON(), HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', ...process.env } });
  if (r.status !== 0) fail(`${what}: ${(r.error?.message ?? `${r.stdout}${r.stderr}`).trim().split('\n').slice(-4).join(' ')}`);
  return r.stdout;
}

/** items: [{ text, out }]. "speakAll" is one call for all of them, so that a large model is loaded once. */
function sayAll(voice, items, list) {
  if (!items.length) return;
  if (voice.engine === 'command' && voice.speakAll) {
    writeFileSync(list, JSON.stringify(items));
    run(voice.speakAll.map((a) => a.replaceAll('{list}', list)), 'the voice did not speak');
  } else {
    const command = speaker(voice);
    for (const { text, out } of items) run(command(text, out), 'the voice did not speak');
  }
  for (const { out } of items) saveWav(out, trimmed(out));
}

function trimmed(path) {
  const x = load(path), loud = (v) => Math.abs(v) > 0.01, first = x.findIndex(loud), last = x.findLastIndex(loud);
  if (first < 0) fail(`${path}: the voice said nothing`);
  return x.subarray(Math.max(0, first - 0.03 * RATE), Math.min(x.length, last + 0.09 * RATE));
}

export function speak(project, { say = () => {}, again = false } = {}) {
  const { film } = project, { voice } = film;
  if (voice.engine === 'quiet') { say('the voice is "quiet": subtitles only, nothing to speak'); return []; }
  const cache = (...p) => project.at('voice', 'cache', ...p), problems = [];
  mkdirSync(cache(), { recursive: true });
  const aloud = (t) => Object.entries(voice.say ?? {}).reduce((s, [a, b]) => s.replaceAll(a, b), t);
  const keyOf = (t) => createHash('sha1').update(JSON.stringify([voice.engine, voice.voice, voice.speakAll ?? voice.speak, voice.speed, aloud(t)])).digest('hex').slice(0, 16);
  const scenes = project.chapters.flatMap((c) => c.scenes);
  const all = new Map(scenes.flatMap((s) => sentences(s.text)).map((s) => [keyOf(s.text), s.text]));
  const isName = (t) => voice.name && norm(t.replace(/\s/g, '')) === norm(voice.name.text.replace(/\s/g, ''));

  let todo = [...all].filter(([k]) => again || !existsSync(cache(`${k}.json`)));
  say(`${todo.length} of ${all.size} sentences to speak`);
  // a model that rolls dice may be asked three times; one that does not says the same thing again
  for (let turn = 0; todo.length && turn < (voice.engine === 'command' ? 3 : 1); turn++) {
    const silent = todo.filter(([k]) => turn || again || !existsSync(cache(`${k}.wav`))); // the others were spoken before, only not heard yet
    const taken = silent.filter(([, text]) => isName(text) && voice.name.take);
    for (const [k] of taken) { copyFileSync(project.at(voice.name.take), cache(`${k}.wav`)); saveWav(cache(`${k}.wav`), trimmed(cache(`${k}.wav`))); }
    sayAll(voice, silent.filter((t) => !taken.includes(t)).map(([k, text]) => ({ text: aloud(text), out: cache(`${k}.wav`) })), cache('list.json'));
    const heard = voice.ear ? JSON.parse(run([PYTHON(), join(TOOLKIT, 'lib', 'ear.py'), film.language ?? 'en', ...todo.map(([k]) => cache(`${k}.wav`))], 'the ear did not hear').trim().split('\n').at(-1)) : {};
    todo = todo.filter(([k, text]) => {
      const words = heard[cache(`${k}.wav`)] ?? [], dur = load(cache(`${k}.wav`)).length / RATE;
      const match = voice.ear ? alike(aloud(text).split(/\s+/), heardAs(words.map(([w]) => w).join(' '), voice.heard).split(/\s+/)) : null;
      writeFileSync(cache(`${k}.json`), JSON.stringify({ text, dur, match, heard: words.map(([w]) => w).join(' '), words: wordTimes(text, words, dur) }));
      return match !== null && match < 0.8;
    });
  }

  const index = {};
  for (const scene of scenes) {
    const parts = [], words = [];
    let t = 0;
    for (const { text, before } of sentences(scene.text)) {
      const k = keyOf(text), note = readJson(cache(`${k}.json`));
      if (note.match !== null && note.match < 0.8) problems.push(`${scene.id}: "${text}" was heard as "${note.heard}". Listen to it, or give film.json a spelling in voice.say`);
      parts.push(new Float32Array(Math.round(before * RATE)), load(cache(`${k}.wav`)));
      words.push(...note.words.map(([w, x]) => [w, +(t + before + x).toFixed(3)]));
      t += before + note.dur;
    }
    const x = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    parts.reduce((at, p) => { x.set(p, at); return at + p.length; }, 0);
    saveWav(project.at('voice', `${scene.id}.wav`), x);
    index[scene.id] = { text: scene.text, dur: +t.toFixed(3), words };
  }
  writeFileSync(project.at('voice', 'index.json'), JSON.stringify(index));
  say(`${Object.values(index).reduce((s, v) => s + v.dur, 0).toFixed(1)} s of speech`);
  return problems;
}

/** The product's name in several spellings, each after its number: a person chooses one by number. */
export function takes(project) {
  const { voice, name } = project.film, spellings = voice.spellings ?? fail(`film.json: give voice.spellings, for example ["${name}", "..."]`);
  const dir = project.at('voice', 'takes');
  mkdirSync(dir, { recursive: true });
  const items = spellings.map((s, i) => [`${ONES[i + 1] ?? i + 1}.`, s].map((text, k) => ({ text, out: join(dir, `${k ? '' : 'number-'}${i + 1}.wav`) })));
  sayAll(voice, items.flat(), join(dir, 'list.json'));
  const parts = items.flatMap((pair) => {
    const files = pair.map(({ out }) => load(out));
    return [files[0], new Float32Array(0.4 * RATE), files[1], new Float32Array(RATE)];
  });
  const x = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => { x.set(p, at); return at + p.length; }, 0);
  saveWav(join(dir, 'all.wav'), x);
  return `${join(dir, 'all.wav')}\n${spellings.map((s, i) => `  ${i + 1}  ${s}`).join('\n')}\nthen in film.json: "name": { "text": "${name}", "take": "voice/takes/<number>.wav" }`;
}
