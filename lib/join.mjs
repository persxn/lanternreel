// Chapters -> one film: voice, effects and music mixed, subtitles set in, and the result measured.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { fail, readJson, spoken } from './project.mjs';
import { RATE, effects, pad } from './sound.mjs';
import { seconds } from './render.mjs';
import { RAW, bytes, ff, load, saveWav } from './wav.mjs';

const gain = (db) => 10 ** (db / 20);

export function loudness(args, input) {
  const text = ff([...args, '-af', 'ebur128=peak=true', '-f', 'null', '-'], input).stderr.toString().split('Summary:')[1] ?? '';
  return { lufs: Number(text.match(/I:\s+(-?[\d.]+|-inf)/)?.[1] ?? NaN), peak: Number(text.match(/Peak:\s+(-?[\d.]+|-inf)/)?.[1] ?? NaN) };
}
const level = (x, target) => { const { lufs } = loudness([...RAW, '-i', '-'], bytes(x)); if (Number.isFinite(lufs) && lufs > -69) { const g = gain(target - lufs); for (let i = 0; i < x.length; i++) x[i] *= g; } return x; };
const put = (into, x, at) => { const from = Math.max(0, Math.round(at * RATE)); for (let i = 0; i < x.length && from + i < into.length; i++) into[from + i] += x[i]; };

/** Music goes down a third of a second before the voice, and comes back slowly. */
function duck(music, voice) {
  const hop = RATE / 100, n = Math.ceil(voice.length / hop), loud = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let sum = 0; for (let k = i * hop; k < Math.min(voice.length, (i + 1) * hop); k++) sum += voice[k] ** 2; loud[i] = Math.sqrt(sum / hop) > 0.012; }
  let g = 1;
  for (let i = 0; i < n; i++) {
    const want = loud.subarray(i, i + 33).includes(1) ? gain(-9) : 1, before = g;
    g += (want - g) * (want < g ? 1 / 12 : 1 / 55);
    for (let k = 0; k < hop && i * hop + k < music.length; k++) music[i * hop + k] *= before + ((g - before) * k) / hop;
  }
}

const stampOf = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',');
const srt = (subs) => subs.map((s, i) => `${i + 1}\n${stampOf(s.start)} --> ${stampOf(Math.max(s.end, s.start + 0.6) - 0.02)}\n${s.text}\n`).join('\n');

export function join(project, name) {
  const chapters = project.film.cuts[name] ?? fail(`film.json has no cut "${name}" (it has: ${Object.keys(project.film.cuts).join(', ')})`);
  const { music } = project.film, quiet = project.film.voice.engine === 'quiet';
  if (music?.file && !music.credit) fail('film.json: the music has no credit (name, author, licence)');
  const out = (file) => project.at('out', name, file);
  mkdirSync(project.at('out', name), { recursive: true });

  const parts = chapters.map((n) => {
    const file = project.at('out', 'chapters', `${n}.mp4`);
    if (!existsSync(file)) fail(`chapter ${n} is not drawn yet. Run: lantern render ${n}`);
    return { file, mix: readJson(project.at('build', n, 'mix.json')) };
  });
  const dur = parts.reduce((sum, p) => sum + p.mix.dur, 0), size = Math.ceil(dur * RATE);
  const voice = new Float32Array(size), sounds = new Float32Array(size), fx = effects(), subs = [];
  let t = 0;
  for (const { mix } of parts) {
    if (!quiet) for (const [id, at] of mix.voice) put(voice, load(project.at('voice', `${id}.wav`)), t + at);
    for (const [at, kind] of mix.sounds) put(sounds, fx[kind] ?? fail(`there is no sound "${kind}" (${Object.keys(fx).join(', ')})`), t + at);
    subs.push(...mix.subs.map((s) => ({ ...s, start: s.start + t, end: s.end + t })));
    t += mix.dur;
  }
  if (!quiet) level(voice, -16);
  const bed = new Float32Array(size);
  if (music === 'pad' || music?.file) {
    const src = music === 'pad' ? pad(dur) : load(project.at(music.file));
    for (let i = 0; i < size; i++) bed[i] = src[i % src.length];
    level(bed, quiet ? -20 : -28);
    if (!quiet) duck(bed, voice);
    const fadeIn = 1.5 * RATE, fadeOut = 2.5 * RATE;
    for (let i = 0; i < size; i++) bed[i] *= Math.min(1, i / fadeIn, (size - i) / fadeOut);
  }
  const mix = voice.map((v, i) => { const x = v + sounds[i] + bed[i], a = Math.abs(x), top = 0.8; return a <= 0.6 ? x : Math.sign(x) * (0.6 + (top - 0.6) * Math.tanh((a - 0.6) / (top - 0.6))); });
  saveWav(out('sound.wav'), mix, 2);
  writeFileSync(out(`${name}.srt`), srt(subs));
  writeFileSync(out('parts.txt'), parts.map((p) => `file '${p.file.replaceAll("'", "'\\''")}'`).join('\n'));
  const film = out(`${name}.mp4`);
  ff(['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', out('parts.txt'), '-i', out('sound.wav'), '-i', out(`${name}.srt`), '-map', '0:v', '-map', '1:a', '-map', '2:s', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-c:s', 'mov_text', '-movflags', '+faststart', film]);
  return { film, dur, problems: verify(project, film, chapters) };
}

/** Brightness that jumps up and down again, in one part of the film. More than `most` in `within` seconds is a blink. */
function blinks(film, crop, jump, most, within) {
  const text = ff(['-i', film, '-vf', `${crop}scale=64:-2,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-`, '-an', '-f', 'null', '-']).stdout.toString();
  const times = [...text.matchAll(/pts_time:([\d.]+)\s+\S+YAVG=([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  // a fade goes one way; a blink goes back
  let last = 0;
  const jumps = times.filter(([, y], i) => { const d = i ? y - times[i - 1][1] : 0; if (Math.abs(d) <= jump || Math.sign(d) === last) return false; last = Math.sign(d); return true; }).map(([t]) => t);
  return jumps.find((t, i) => jumps[i + most] - t <= within);
}

/** The finished file, looked at once more from outside. */
export function verify(project, film, chapters) {
  const problems = [];
  const report = ff(['-i', film, '-vf', 'blackdetect=d=0.5:pix_th=0.06,freezedetect=n=0.0003:d=6', '-an', '-f', 'null', '-']).stderr.toString();
  for (const m of report.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)) problems.push(`black from ${(+m[1]).toFixed(1)} s to ${(+m[2]).toFixed(1)} s: say something there, or cut it`);
  for (const m of report.matchAll(/freeze_start: ([\d.]+)/g)) problems.push(`nothing moves for 6 s or more from ${(+m[1]).toFixed(1)} s`);
  const corner = blinks(film, 'crop=iw*0.16:ih*0.07:iw*0.84:ih*0.91,', 4, 4, 2), whole = blinks(film, '', 25, 3, 1);
  if (corner !== undefined) problems.push(`the lower right corner blinks from ${corner.toFixed(1)} s`);
  if (whole !== undefined) problems.push(`the picture flashes more than three times a second from ${whole.toFixed(1)} s: that can hurt people`);
  if (chapters) {
    const want = chapters.reduce((sum, n) => sum + readJson(project.at('build', n, 'mix.json')).dur, 0), have = seconds(film);
    if (Math.abs(want - have) > 0.2) problems.push(`the picture is ${have.toFixed(1)} s long, the script needs ${want.toFixed(1)} s`);
    const script = chapters.flatMap((n) => project.chapters.find((c) => c.n === n).scenes.map((s) => spoken(s.text))).join(' ').replace(/\s+/g, ' ');
    const subs = execFileSync('ffmpeg', ['-v', 'error', '-i', film, '-map', '0:s:0', '-f', 'srt', '-'], { encoding: 'utf8' }).split(/\r?\n/).filter((l) => l && !/^\d+$|-->/.test(l)).join(' ').replace(/\s+/g, ' ');
    if (subs !== script) problems.push('the subtitles are not the words of the script');
  }
  const { lufs, peak } = loudness(['-i', film]);
  if (project.film.voice.engine !== 'quiet' && (lufs < -18 || lufs > -14)) problems.push(`loudness ${lufs} LUFS, wanted about -16`);
  if (peak > -1) problems.push(`peaks at ${peak} dBFS, wanted -1 or lower`);
  return problems;
}

/** A copy small enough for a phone and a chat. */
export function phone(film, megabytes = 28) {
  const out = film.replace(/\.mp4$/, '-phone.mp4'), dur = seconds(film);
  const kbit = Math.min(2500, Math.floor((megabytes * 8000) / dur) - 100);
  ff(['-v', 'error', '-y', '-i', film, '-map', '0:v', '-map', '0:a', '-vf', 'scale=1280:-2', '-c:v', 'libx264', '-preset', 'medium', '-b:v', `${kbit}k`, '-maxrate', `${kbit * 1.5}k`, '-bufsize', `${kbit * 2}k`, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out]);
  return `${out} (${(statSync(out).size / 1e6).toFixed(1)} MB)`;
}
