import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseScript, spoken } from '../lib/project.mjs';
import { cue, readingPace, subtitles } from '../lib/time.mjs';
import { checkScript } from '../lib/rules.mjs';
import { placePeople } from '../lib/rooms.mjs';
import { judge } from '../lib/check.mjs';
import { alike, heardAs, sentences, wordTimes } from '../lib/voice.mjs';
import { findPieces, keyOut } from '../lib/cut.mjs';
import { privateThings } from '../lib/capture.mjs';
import { realNames, sharedParts } from '../lib/names.mjs';
import { promptOf } from '../lib/prompts.mjs';

const script = (body) => parseScript(`# F\n## 1 One\n### 1.1 A · DRAWN\n> Words here.\n- Moves: "words": they move\n${body}`);
const good = { 1.1: { world: 'before', layers: [] } };
const hits = (list, re) => list.some((p) => re.test(p));

test('the script: words, state, notes and pauses', () => {
  const [chapter] = script('- Source: a page');
  assert.deepEqual(chapter.scenes[0], { id: '1.1', title: 'A', state: 'DRAWN', text: 'Words here.', notes: { moves: '"words": they move', source: 'a page' } });
  assert.equal(spoken('One. [0.4] Two.'), 'One. Two.');
  assert.deepEqual(checkScript([chapter], good), []);
});

test('a scene without state, a claim without source, hard words beside a person', () => {
  const chapters = parseScript('## 1 One\n### 1.1 A\n> It is 40% faster. She will give up.\n');
  const found = checkScript(chapters, { 1.1: { layers: [{ c: 'room', people: [{ who: 'x' }] }] } });
  for (const re of [/what is real/, /Source/, /gently/, /Moves/]) assert.ok(hits(found, re), String(re));
});

test('no screen without an introduction, no trailer from cut-out scenes', () => {
  const chapters = parseScript('## 1 One\n### 1.1 A · LIVE\n> Same words.\n- Moves: x\n## T Trailer\n### T1 A · LIVE\n> Same words.\n- Moves: x\n');
  const rows = { 1.1: { layers: [{ c: 'screen', flow: 'a' }] }, T1: { intro: { who: 'a', name: 'N', does: 'd', at: 0 }, layers: [{ c: 'screen', flow: 'a' }] } };
  const found = checkScript(chapters, rows);
  assert.ok(hits(found, /1\.1: a screen that nobody introduced/));
  assert.ok(hits(found, /T1: the same words as in chapter 1/));
  assert.ok(!hits(found, /T1: a screen that nobody/));
});

test('cues follow the voice, subtitles are the script', () => {
  const { words, dur } = readingPace('Four in the morning. One window is lit, and nobody else in the whole street is awake.');
  const at = { words, lead: 0.5, dur: dur + 1 };
  assert.equal(cue('one window+0.2', at), +(0.5 + words[4][1] + 0.2).toFixed(3));
  assert.equal(cue('two windows', at), null);
  assert.ok(Math.abs(cue('end-1', at) - dur) < 0.001);
  const subs = subtitles(words, 0, dur);
  assert.equal(subs.map((s) => s.text).join(' '), words.map(([w]) => w).join(' '));
  assert.ok(subs.every((s) => s.text.length <= 46 && s.end > s.start));
});

const figures = { a: { stand: { src: 'a', size: [40, 100] }, type: { src: 'b', size: [40, 50], tall: 0.56, sits: true } } };
const room = (spot, more = {}) => ({ hall: { floor: [800, 1060], spots: { here: spot }, hanging: [], ...more } });
const put = (rooms, person = {}, layer = {}) => placePeople({ room: 'hall', people: [{ who: 'a', pose: 'stand', spot: 'here', ...person }], ...layer }, rooms, figures).errors;

test('the map of a room: feet, head, furniture, tables, two people', () => {
  const spot = { x: 900, feet: 1000, h: 700 };
  assert.deepEqual(put(room(spot)), []);
  assert.ok(hits(put(room({ ...spot, feet: 600 })), /the floor goes/));
  assert.ok(hits(put(room(spot), {}, { cam: [{ at: 1, s: 2.6 }] }), /head is cut/));
  assert.ok(hits(put(room(spot), { spot: 'there' }), /no place on the map/));
  const chair = { name: 'a chair', box: [700, 700, 400, 360], base: 1050 };
  assert.ok(hits(put(room(spot, { front: [chair] })), /a chair stands in front of the body/));
  assert.deepEqual(put(room({ ...spot, behind: 'a chair' }, { front: [chair] })), []);
  assert.ok(hits(put(room(spot, { painted: [chair] })), /painted into the room/));
  assert.ok(hits(put(room(spot), { pose: 'type' }), /place to stand/));
  assert.deepEqual(put(room({ ...spot, cut: 740, behind: 'a chair' }, { front: [chair] }), { pose: 'type' }), []);
  const lamp = (x) => ({ hanging: [{ name: 'a lamp', box: [x, 0, 140, 200] }] });
  assert.ok(hits(put(room(spot, lamp(830))), /a lamp hangs over "here"/));
  assert.ok(hits(put(room(spot, lamp(1100))), /a lamp hangs over/), 'beside the head, but too near');
  assert.deepEqual(put(room(spot, lamp(1160))), []);
  assert.ok(hits(put(room(spot, { hanging: undefined })), /does not say what hangs/));
  assert.ok(hits(placePeople({ room: 'hall', people: [{ who: 'a', pose: 'stand', spot: 'here' }, { who: 'b', pose: 'stand', spot: 'here' }] }, room(spot), { ...figures, b: figures.a }).errors, /stand in each other/));
});

test('text against its box, the picture, the subtitles and other text', () => {
  const t = (key, ink, box) => ({ key, words: `t${key}`, ink, box, boxed: true, scale: 1 });
  const look = (texts, caption) => judge({ texts, caption }, { texts });
  assert.deepEqual(look([t(1, [130, 130, 100, 40], [100, 100, 300, 200])]), []);
  assert.ok(hits(look([t(1, [130, 270, 100, 40], [100, 100, 300, 200])]), /its box/));
  assert.ok(hits(look([t(1, [1850, 100, 100, 40])]), /the picture/));
  assert.ok(hits(look([t(1, [800, 980, 100, 40])], [700, 970, 500, 60]), /subtitles/));
  assert.ok(hits(look([t(1, [100, 100, 100, 40]), t(2, [120, 110, 100, 40])]), /on each other/));
  assert.deepEqual(judge({ texts: [t(1, [1850, 100, 100, 40])] }, { texts: [t(1, [1700, 100, 100, 40])] }), [], 'what still moves is not judged');
});

test('the voice: sentences, what was heard, where words begin', () => {
  assert.deepEqual(sentences('One. [0.4] Two?').map((s) => [s.text, +s.before.toFixed(2)]), [['One.', 0], ['Two?', 0.76]]);
  assert.equal(alike(['twenty', 'loaves'], ['20', 'loaves']), 1);
  assert.ok(alike(['twelve', 'oat'], ['12', '.0']) < 0.8);
  assert.equal(alike(['fifty-nine', 'percent.'], ['59%.']), 1);
  assert.equal(heardAs('So the street has oven list.', { Ovenlist: ['oven list'] }), 'So the street has Ovenlist.');
  const words = wordTimes('She has to guess.', [['She', 0], ['has', 0.2], ['guess', 0.9]], 1.3);
  assert.deepEqual(words.map(([w]) => w), ['She', 'has', 'to', 'guess.']);
  assert.ok(words[2][1] > 0.2 && words[2][1] < 0.9);
});

test('cutting: green goes, pieces come in reading order, the maker’s sign is no piece', () => {
  const [W, H] = [300, 200], rgb = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) rgb[i * 3 + 1] = 255;
  const fill = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) rgb.set([200, 60, 40], (y * W + x) * 3); };
  fill(200, 22, 40, 60); fill(20, 20, 40, 60); fill(20, 120, 40, 60); fill(285, 185, 8, 8);
  const rgba = keyOut(rgb), { pieces } = findPieces(rgba, W, H);
  assert.deepEqual(pieces.map((p) => [p.x0, p.y0]), [[20, 20], [200, 22], [20, 120]]);
  assert.equal(rgba[3], 0);
});

test('nothing private, no real person', () => {
  assert.equal(privateThings('Rye, 18 from this street').length, 0);
  assert.equal(privateThings(['write to jo', 'example.org'].join('@')).length, 1);
  assert.equal(privateThings('http://localhost:3000/x').length, 1);
  // an invented person may not carry a real one's first name either
  assert.deepEqual(sharedParts('Zoe Birch\nInes Quarry', 'Zoë Quill\nPat Moor'), ['Zoe Birch']);
  assert.deepEqual(realNames('Orders by Zoë Quill and Sam', 'Zoe Quill\nSam\nPat Moor'), ['Zoe Quill']);
});

test('a sheet asks for three whole poses at most', () => {
  const sheet = { id: 'x', kind: 'poses', person: 'P', parts: { a: '1', b: '2', c: '3' } };
  assert.match(promptOf(sheet, 'flat'), /ONE complete drawing[\s\S]*#00FF00[\s\S]*NEVER: text/);
  assert.throws(() => promptOf({ ...sheet, parts: { ...sheet.parts, d: '4' } }, 'flat'), /more than three poses/);
});
