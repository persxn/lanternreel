# Components

Every layer: `{ c: '<name>', … }`. Later layers lie on top. `at`, `gone`, `until` take words, `'start'`, `'end-1'` or seconds. `how`: `rise` (default), `fade`, `cut`, `slam`, `drop`, `grow`. `tone`: any colour name of the world. `sound` beside an `at`: `tap`, `key`, `paper`, `bell`, `low`.

**Scene**: `world`, `layers`, `enter`, `intro`, `carry`, `mark: false` (hides the small name in the corner), `lead`, `tail` (seconds before and after the voice).

| `c` | Fields |
|---|---|
| `room` | `room` (name in `rooms`), `people`, `things`, `cam`, `moves` |
| `words` | `box: [x, y, w]`, `align: 'center'`, `lines: [{ t, at, size, tone, how, gone, to: { at, tone } }]`, `ground` (a colour behind), `gone` |
| `screen` | `flow`, `box: [x, y, w]`, `cues: { 1: 'taps' }`, `lift`, `scene` (another scene's pictures), `name` (one that was introduced before), `to: { at, x, y, s }`, `gone` |
| `windows` | `name` (introduced before), `box: [x, y, w]`, `cols`, `items: [{ flow, scene, n, name, at }]` |
| `count` | `box`, `at`, `until`, `from`, `to`, `label`, `size`, `tone`, `source` |
| `card` | `box: [x, y, w, h]`, `title`, `text`, `at`, `how`, `gone` |
| `art` | `src` (an SVG) or `html`, `box`, `at`, `moves`, `gone` |
| `end` | `box`, `at`, `name`, `line`, `where`, `credits: []` |

**people**: `{ who, pose, spot, flip, at, how, gone, steps: [{ at, pose, spot, flip }] }`. Another `spot` lets the person cross the room; a pose alone changes on the word.

**things**: `{ src, box: [x, y, w, h], at, how, base, gone }`. Many: `n`, `step: [dx, dy, perRow, shift]`, `each` (seconds between them). Changes: `to: [{ at, x, y, rotation, opacity, len, each, only: [from, to] }]`. `base` is where it touches the floor; a larger one is nearer.

**cam**: `[{ at: 0, s: 1 }, { at: 'one window', s: 1.7, x: -270, y: -260, len: 3 }]`: scale about the middle, then shift in px. Heads are checked for each stop.

**moves**: parts of an inline SVG: `[{ sel: '.w', at: 'whole', to: { attr: { fill: '#ffc83d' } }, each: 0.03, len: 0.2 }]`. `to` and `from` are GSAP values.

**intro** (on the scene): `{ who, name, does, at, until }`. The first `screen` of the scene opens with the name and what it does; at `until` the name goes into the window's bar and the recording starts.

**cues** of a screen: the number of the picture (from 0) and the word at which it appears. The others are spread evenly between.

**lift** of a screen: `[{ at, gone, step }]`: the `focus` recorded with that step comes forward whole, the rest goes dim.

**carry** (on the scene): `{ src, from: [x, y, w], to: [x, y, w], lead: 0.5, len: 1 }`: one thing that travels over the cut into this scene.
