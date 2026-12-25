// The rules of the script and the rows. Each returns sentences a person can act on.
import { STATES, spoken } from './project.mjs';

// Words that turn a sad picture into a terrible one when a person stands beside them.
const HARSH = /\b(give up|gives up|end it|ends it|hang(s|ing)? (himself|herself|themselves)|kill|suicide|no way out|can't go on|cannot go on)\b/i;
const CLAIM = /\d\s?%|\b(per ?cent|percent|million|billion|fastest|cheapest|first ever|number one|proven|times (faster|more|less|cheaper))\b/i;
const flat = (layers) => layers.flatMap((l) => [l, ...(l.layers ?? [])]);
const SHOWS = new Set(['screen', 'windows']);

export const NO_ROW = 'no row in scenes.mjs';

export function checkScript(chapters, rows) {
  const errors = [];
  const seenText = new Map();
  const introduced = new Set();
  let formulas = 0;
  for (const chapter of chapters) {
    chapter.scenes.forEach((scene, i) => {
      const { id, text, notes } = scene;
      const say = (message) => errors.push(`${id}: ${message}`);
      const row = rows[id];
      if (!row) say(NO_ROW);
      if (!text) say('no words (a line that starts with >)');
      if (!STATES.includes(scene.state)) say(`says nothing about what is real: end the heading with · ${STATES.join(', · ')}`);
      if (!notes.moves) say('no line "- Moves: which word, what moves, why"');
      if (i > 0 && !notes.over) say('no line "- Over: what is carried over the cut"');
      if (CLAIM.test(spoken(text)) && !notes.source) say('claims something and names no "- Source:"');
      const layers = flat(row?.layers ?? []);
      if (HARSH.test(text) && layers.some((l) => l.people?.length)) say('hard words beside a person: say it gently');
      formulas += (text.match(/\bThis is [^.]*\. (It|Here)\b/g) ?? []).length;

      const before = seenText.get(text);
      if (text && before && before !== chapter.n) say(`the same words as in chapter ${before}: a trailer has a script of its own`);
      seenText.set(text, chapter.n);

      if (row?.intro) {
        for (const key of ['who', 'name', 'does', 'at']) if (row.intro[key] === undefined) say(`the introduction has no "${key}"`);
        introduced.add(`${chapter.n}/${row.intro.name}`);
      }
      for (const layer of layers) {
        if (SHOWS.has(layer.c)) {
          const name = layer.name ?? row.intro?.name;
          if (!name || !introduced.has(`${chapter.n}/${name}`)) say('a screen that nobody introduced: give the scene an intro (who, name, does, at), or the layer the name of an earlier one');
          if (scene.state === 'DRAWN') say('shows a recorded screen but is marked DRAWN: LIVE, TESTING or NEXT');
        }
        if (layer.c === 'count' && !layer.source) say(`the number ${layer.to} has no source (write "invented" for the example's own)`);
      }
    });
  }
  if (formulas > 2) errors.push(`script: "This is X. It is ..." ${formulas} times. That sounds like a machine: begin with the person`);
  return errors;
}
