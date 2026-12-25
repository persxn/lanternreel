// Everything heard that is not the voice is made here from numbers, so there is no licence to keep.
export const RATE = 48000;

/** The same noise every time: a film rendered twice is the same film. */
const noise = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed / 1073741823.5) - 1; };
const tone = (f, t) => Math.sin(2 * Math.PI * f * t);
const shape = (seconds, wave) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => wave(i / RATE));

export function effects() {
  const n = noise();
  return {
    tap: shape(0.24, (t) => 0.34 * tone(150 - 90 * t, t) * Math.exp(-28 * t) + 0.04 * n() * Math.exp(-180 * t)),
    key: shape(0.06, (t) => 0.1 * n() * Math.exp(-160 * t) + 0.07 * tone(420, t) * Math.exp(-110 * t)),
    paper: shape(0.13, (t) => 0.06 * n() * Math.sin((Math.PI * t) / 0.13) ** 2),
    bell: shape(1.4, (t) => 0.1 * tone(784, t) * Math.exp(-4 * t) + 0.06 * tone(1176, t) * Math.exp(-6 * t) + 0.03 * tone(1960, t) * Math.exp(-9 * t)),
    low: shape(0.9, (t) => 0.3 * tone(62 - 14 * t, t) * Math.exp(-5 * t)),
  };
}

/** A quiet pad: four slow chords and a few high notes. A bed until there is music, and enough for a short film. */
export function pad(seconds) {
  const out = new Float32Array(Math.round(seconds * RATE));
  const note = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const chords = [[45, 52, 60, 64], [41, 48, 57, 64], [48, 55, 60, 67], [43, 50, 59, 62]], bars = 5.5;
  for (let c = 0; c * bars < seconds; c++) {
    const from = c * bars, chord = chords[c % chords.length];
    const voices = [...chord.map((m) => [note(m), 0.05, 0]), ...chord.slice(1).map((m, i) => [note(m + 12), 0.035, 0.4 + i * 1.35])];
    for (const [f, level, late] of voices) {
      const plucked = late > 0, length = plucked ? 3.2 : bars + 1.6;
      for (let i = 0; i < length * RATE; i++) {
        const at = Math.round((from + late) * RATE) + i;
        if (at >= out.length) break;
        const t = i / RATE;
        const swell = plucked ? Math.min(1, t / 0.02) * Math.exp(-1.7 * t) : Math.min(1, t / 1.5) * Math.min(1, (length - t) / 1.6);
        out[at] += level * swell * (tone(f, t) + 0.5 * tone(f * 1.003, t) + (plucked ? 0.2 * tone(2 * f, t) : 0));
      }
    }
  }
  return out;
}
