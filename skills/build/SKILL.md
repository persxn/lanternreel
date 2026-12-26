---
name: build
description: Turns script.md and scenes.mjs into a finished film with the lantern command - rows, components, voice, music, sketch, render, chapters and cuts. Use when a Lanternreel film has its words and needs scenes, sound or a finished mp4, or when lantern build stops with faults.
---

# From rows to a film

## The loop

```
lantern build 1 --draft     rows -> page, all faults listed
lantern look 1              twelve small pictures of the chapter: for the agent film-critic, not for you
lantern look 1 1.2          twelve of one scene: is the movement right?
lantern build 1             must say "all checks passed"
lantern make                everything, to out/<cut>/<cut>.mp4
```

Work chapter by chapter. A chapter that did not change is not rendered again.

## A row

```js
1.2: {
  world: 'before',
  enter: { iris: [990, 560, 385, 332] },       // 'fade' (default), 'cut', 'push', or a window that opens from a box
  layers: [
    { c: 'room', room: 'shop',
      people: [{ who: 'ines', pose: 'carry', spot: 'lamp', steps: [{ at: 'how much', pose: 'think' }] }],
      things: [{ src: 'pictures/loaf.svg', box: [1004, 334, 78], n: 20, step: [76, 210, 10], at: 'guess', each: 0.07, how: 'drop', sound: 'tap' }] },
    { c: 'count', box: [1000, 690], at: 'twenty', to: 20, label: 'loaves nobody eats', source: 'invented' },
  ],
}
```

**Times are words.** `at: 'guess'` is the moment the voice says it; `'guess+0.2'`, `'start'`, `'end-1'` work too. Several words when one is not unique. When the voice changes, the film moves with it. The picture is 1920 × 1080; boxes are `[x, y, width, height]`.

All components and their fields: `references/components.md`. Read it once before the first row.

## Voice

1. Sketch with `{ "engine": "quiet" }`: a calm reading pace, subtitles, no sound of a voice.
2. `{ "engine": "hyperframes", "voice": "bf_emma", "ear": true }`: a free local voice through HyperFrames. Needs `pip install kokoro-onnx soundfile faster-whisper` in the Python that `LANTERN_PYTHON` names.
3. `{ "engine": "command", "speak": ["python3", "speak.py", "{text}", "{out}"], "ear": true }`: any other voice, or files that a person has read. A large model: `"speakAll": ["python3", "speak.py", "{list}"]` instead of `speak`. It is called once with a JSON file, `[{ "text", "out" }]`, and writes every `out`.

`lantern voice` speaks only sentences that changed. With `"ear": true` a recogniser listens and names each sentence that it heard differently; very short sentences fail most, join them with their neighbour. A name that is said right and written differently: `"heard": { "Ovenlist": ["oven list"] }`.

**The name.** A voice says a new name differently each time. `"spellings": ["Ovenlist", "Oven list"]`, then `lantern voice takes`: numbered takes in one file, the person chooses a number. Put the take into `"name": { "text": "Ovenlist", "take": "voice/takes/2.wav" }` (used wherever the name stands alone) and the spelling into `"say": { "Ovenlist": "Oven list" }`.

A program and its voice model have two licences. The model's decides whether you may publish. Never copy a real person's voice without their written consent.

## Music

`"music": "pad"` is made from numbers, free of any licence. A piece of your own: `"music": { "file": "music/x.mp3", "credit": "title, author, licence" }`; without the credit the join stops. It goes down under the voice by itself.

## Cuts

`"cuts": { "film": ["1", "2"], "trailer": ["T"] }`: `lantern join trailer`. `lantern phone out/film/film.mp4` makes a copy under 28 MB for a chat.

## When it takes long

Render one chapter first and read the time it prints; tell the person that number. `LANTERN_WRAP="nice -n 15"` puts a command before the renderer. An agent that waits for more than 12 minutes without output is probably stuck: look, do not wait.

## New components

Only when no component can say it. Add a function to `LAYERS` in `engine/engine.js`: `(tl, host, o, S, scene)`, times relative to `S`, movement from `EASE`, `LEN` and `arrive`. Text gets `data-text`, its container `box`, so that the build can measure it. For a drawing that moves in one scene, `c: 'art'` with `moves` is enough.
