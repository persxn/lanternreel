// Cues: a scene is timed by the words of its own voice, never by hand.
export const norm = (word) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const offsets = (text) => (text.match(/[+-][\d.]+/g) ?? []).reduce((sum, x) => sum + Number(x), 0);

/** "loaves+0.2", "start", "end-1" or a number -> seconds from the start of the scene; null when the words are not said. */
export function cue(value, { words, lead, dur }) {
  if (typeof value === 'number') return value;
  const [, name, shift] = value.match(/^(.*?)((?:[+-][\d.]+)*)$/);
  if (name === 'start') return Math.max(0, offsets(shift));
  if (name === 'end') return dur + offsets(shift);
  const want = name.split(/\s+/).map(norm).filter(Boolean);
  const said = words.map(([w]) => norm(w));
  const i = said.findIndex((_, a) => want.every((w, b) => said[a + b] === w));
  return i < 0 || !want.length ? null : Math.max(0, +(lead + words[i][1] + offsets(shift)).toFixed(3));
}

/** Timing without a voice: a calm reader, with a breath after each comma and stop. For sketches and silent films. */
export function readingPace(text, start = 0) {
  let t = start;
  const words = [];
  for (const token of text.split(/\s+/).filter(Boolean)) {
    const pause = token.match(/^\[([\d.]+)\]$/);
    if (pause) { t += Number(pause[1]); continue; }
    words.push([token, +t.toFixed(3)]);
    t += 0.16 + 0.055 * norm(token).length + (/[.?!]$/.test(token) ? 0.42 : /[,:;]$/.test(token) ? 0.2 : 0);
  }
  return { words, dur: +t.toFixed(3) };
}

/** Subtitles: the script's own words, one line at a time, a long sentence in parts of about the same length. */
export function subtitles(words, start, end, longest = 46) {
  const lines = [];
  for (let a = 0; a < words.length;) {
    let b = a;
    while (b < words.length - 1 && !/[.?!]$/.test(words[b][0])) b++;
    const sentence = words.slice(a, b + 1), size = sentence.map(([w]) => w).join(' ').length;
    const part = size / Math.ceil(size / longest);
    let line = [];
    sentence.forEach((word, i) => {
      line.push(word);
      const have = line.map(([w]) => w).join(' ').length, next = sentence[i + 1]?.[0].length ?? 0;
      if (!next || have + next / 2 >= part || have + 1 + next > longest) { lines.push({ from: a + i + 1 - line.length, to: a + i + 1, text: line.map(([w]) => w).join(' ') }); line = []; }
    });
    a = b + 1;
  }
  return lines.map(({ from, to, text }) => ({ start: +(start + words[from][1]).toFixed(3), end: +(start + (words[to]?.[1] ?? end)).toFixed(3), text }));
}
