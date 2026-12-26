<div align="center">

<img src=".github/readme/icons/app-icon.png" alt="Lanternreel logo: a lantern whose light is a lit window" width="120">

# Lanternreel

**A film about your product that tells a story, made with Claude Code.**
You say who has the trouble. Claude writes the story, asks for the pictures, records your pages and builds the film. Scenes are data and the hard rules are scripts, so the build stops before anybody sees a cut head or a claim without a source.

<p>
<img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude_Code-plugin-d97757?logo=claude&logoColor=white">
<img alt="Node 22 or newer" src="https://img.shields.io/badge/Node-%E2%89%A5_22-5fa04e?logo=nodedotjs&logoColor=white">
<img alt="HyperFrames 0.8.61" src="https://img.shields.io/badge/HyperFrames-0.8.61-16224d">
<img alt="GSAP 3.15.1" src="https://img.shields.io/badge/GSAP-3.15.1-0ae448?logo=gsap&logoColor=white">
<img alt="Playwright 1.66.1" src="https://img.shields.io/badge/Playwright-1.66.1-2ead33">
<img alt="Licence MIT" src="https://img.shields.io/badge/licence-MIT-e5452f">
</p>

<a href="#-see-it">See it</a> ·
<a href="#-why">Why</a> ·
<a href="#-how-it-works">How it works</a> ·
<a href="#-quick-start">Quick start</a> ·
<a href="#-skills-and-tools">Skills and tools</a> ·
<a href="#-what-runs-on-its-own">On its own</a> ·
<a href="#-what-stops-the-build">Checks</a> ·
<a href="#-what-we-learned">Lessons</a> ·
<a href="#-credits-and-licence">Credits</a>

<br><br>

<img src=".github/readme/demo/ovenlist.gif" alt="A dark street at four in the morning, one bakery window is lit. Ines the baker guesses how many loaves to bake, and twenty stay on the shelf and turn grey. The windows of the street light up one by one. Then the room is yellow: neighbours tap a loaf in a page called Ovenlist, Ines reads eighteen and twelve, and in the evening her shelf is empty." width="800">

<sub>The example film, 49 seconds, made by the toolkit from one script and one file of rows. <a href=".github/readme/demo/ovenlist.mp4">Watch it with sound</a>. Ovenlist, Ines and all numbers are invented; pictures and effects are made in code, the voice is a computer's (Kokoro).</sub>

</div>

---

## <img src=".github/readme/icons/why.svg" width="26" align="top"> Why

Ask an agent for a product video and you get screens that jump: a dashboard, a chart, a slogan. Nobody knows whose they are. We made a long film about a real product that way, showed it, and were told what was wrong, minute by minute. This is what was left after we had put it right.

| The trouble | What Lanternreel does |
|---|---|
| Screens without a story | One person with one trouble. A screen nobody introduced **stops the build** |
| Scenes written as pages, a thousand lines each | A scene is **a row of data**, some ten lines. The engine draws it |
| Timing by hand, wrong after every change | Times are **words**: `at: 'guess'` is the moment the voice says it |
| Looking at videos costs tokens, or cannot be done | **Contact sheets**: twelve moments in one small picture |
| Generated people with broken arms | Prompts that ask for **whole poses**, and a cutter for the sheets |
| "It looked fine to me" | Text is measured against its box, people against the map of their room, the film against its script |

## <img src=".github/readme/icons/see.svg" width="26" align="top"> See it

This is the second scene of the film above. The words:

```markdown
### 1.2 Twenty left · DRAWN
> But how much will they eat? She has to guess. [0.3] And in the evening, twenty loaves are left.
- Moves: "guess": the shelf fills without a plan; "are left": all twenty turn grey, because nobody wants them now
- Over: the lit window opens and becomes her room
- Source: invented, like the bakery
```

And what is seen while they are said:

```js
1.2: {
  world: 'before',
  enter: { iris: [990, 560, 385, 332] },
  layers: [
    { c: 'room', room: 'shop',
      people: [{ who: 'ines', pose: 'carry', spot: 'lamp', steps: [{ at: 'how much', pose: 'think' }] }],
      things: [
        shelf('pictures/loaf.svg', { at: 'guess', each: 0.07, how: 'drop', sound: 'tap', gone: 'are left' }),
        shelf('pictures/loaf-old.svg', { at: 'are left', each: 0, how: 'fade' }) ] },
    { c: 'count', box: [1000, 690], at: 'twenty', until: 'loaves', to: 20, label: 'loaves nobody eats', size: 170, tone: 'lamp', source: 'invented' },
  ],
},
```

This is all that has to be looked at to judge a chapter (`lantern look 1`):

<img src=".github/readme/demo/look-1.jpg" alt="A contact sheet of twelve small frames from chapter one, each with its scene number and second" width="800">

## <img src=".github/readme/icons/how.svg" width="26" align="top"> How it works

```mermaid
flowchart LR
  S["script.md<br/>words, sources, states"] --> B{{"lantern build"}}
  R["scenes.mjs<br/>rows and room maps"] --> B
  V["voice<br/>word times"] --> B
  P["pictures<br/>prompts, green sheets, cutter"] --> B
  C["recordings<br/>stills and clicks"] --> B
  B -->|a rule is broken| X["one plain line:<br/>which scene, what, why"]
  B --> L["lantern look<br/>contact sheet"]
  B --> F["render, join, measure"] --> M["film.mp4<br/>sound and subtitles"]
```

- **The voice sets the time.** Each sentence is spoken once and kept by its hash. A recogniser can listen and say where every word begins, and which one came out wrong.
- **Rooms have maps.** Where one may stand, how tall one is there, what stands before and behind. Nobody is placed by hand.
- **Recordings are stills**, at twice the size, with the places of the clicks. The pointer and the page changes are drawn in the film, on the word.
- **Two worlds from one drawing.** Rooms are SVG with named colours; *before* and *after* give the values.
- **Chapters are files.** One that did not change is not drawn again. Trailers and cuts are lists of chapters.
- **Music and effects** can be made from numbers, so there is no licence to look after. Your own music needs a credit, or the join stops.

## <img src=".github/readme/icons/run.svg" width="26" align="top"> Quick start

You need Node 22 or newer and ffmpeg. In Claude Code:

```
/plugin marketplace add persxn/lanternreel
/plugin install lanternreel@lanternreel
make a film about the product at https://your-product.example
```

Claude starts with the story and asks you before it builds. `lantern setup` runs once and fetches the packages and a small browser.

Without Claude, to see the example come out on your own computer:

```bash
git clone https://github.com/persxn/lanternreel && lanternreel/bin/lantern setup
lanternreel/bin/lantern init my-film && cd my-film
../lanternreel/bin/lantern make
```

The film lies in `my-film/out/film/film.mp4`. It is silent but for a pad and effects, because the example's voice is set to `quiet`. To let it speak, `pip install kokoro-onnx soundfile faster-whisper` and set in `film.json`:

```json
"voice": { "engine": "hyperframes", "voice": "bf_emma", "ear": true }
```

**Tried on:** Linux on ARM64 with 20 cores, Node 22, ffmpeg 6.1. There the whole example takes about 50 seconds from recording to finished file. **Not tried:** macOS, Windows, Linux on Intel. If it fails there, an issue with the output of `lantern setup` helps.

## <img src=".github/readme/icons/skills.svg" width="26" align="top"> Skills and tools

Seven skills, each under 80 lines, so that Claude reads only what the step needs.

| Skill | What it does |
|---|---|
| `film` | The front door: where the film stands and what comes next |
| `story` | From a product to one person, one trouble, one line, and a script |
| `direction` | Two worlds, one leading picture, movement that means a word |
| `pictures` | Prompts for Gemini or another picture maker, what to redo and how to say it, room maps |
| `capture` | Recordings by script, with invented people |
| `build` | Rows, components, voice, music, render, cuts |
| `review` | The faults that really happened; feedback collected and put right in one pass |

One command does what can be done by rule. It prints plain lines and ends with 1 when something must be put right.

| `lantern …` | |
|---|---|
| `init <folder>` | a new film from the example, or `--blank`; what is already in the folder stays |
| `prompts` | a page with one card and one copy button for each picture |
| `cut <sheet> --as ines:think,carry` | a green sheet into separate pictures, feet measured |
| `capture <flow>` | plays the product and keeps stills, clicks and all words seen |
| `voice`, `voice takes` | speaks what changed; the product's name in numbered takes |
| `build [chapter]` | rows to pages, with all checks |
| `look <chapter> [scene]` | a contact sheet |
| `render`, `join`, `make` | chapters, the finished film, everything in one go |
| `verify`, `phone`, `names` | measures any video; a copy under 28 MB; invented names against a list of real ones |

## <img src=".github/readme/icons/on-its-own.svg" width="26" align="top"> What runs on its own

Three small hooks and one agent come with the plugin. A hook is a Node script that takes 35 to 60 ms (measured here); none of them calls a model. In a folder that is not a Lanternreel film they say nothing, and nothing said is no tokens. A film is known by `"lantern": 1` in its `film.json`, which `lantern init` writes; put the line into a film made with 0.1.0.

| When | What | What it costs |
|---|---|---|
| A session starts in a film's folder | Two lines: how many chapters, scenes and finished cuts, and what comes next. Read from files, as numbers only | about 50 tokens |
| Claude has edited `script.md` or `scenes.mjs` | The rules that need no browser. Only broken ones come back, five lines at most | nothing when all is well, else some 25 tokens a line |
| Claude ends its answer with the name of a finished film that is behind its own words or rows | One line that says so, once. Claude then goes on and can put it right | nothing when the film is up to date, else one short extra turn |
| A contact sheet was made | The agent `film-critic` (Sonnet, may only read files) looks at it in a context of its own and answers in ten lines at most | about 8,500 tokens and ten seconds a sheet, measured in five runs; some 3 US cents at list price |

The seven skills and the agent are announced to Claude in every session, film or not: that is about 590 tokens.

The agent does not make a film cheaper in tokens altogether. It keeps the pictures out of your conversation, and it is a second pair of eyes. We tried a smaller model first: it overlooked a loaf of bread on the baker's head three times out of three, Sonnet found it both times. Its remarks are remarks; Claude and you decide.

**Whose code runs.** `scenes.mjs` is code. No hook runs it at the start or at the end. After an edit it is run only in a film that `lantern init` or `lantern build` has worked in on this computer (the list is `~/.lanternreel/films.json`); in any other film, such as one you have just cloned, only the words are checked. `lantern build` itself runs the rows, so use it only on films you trust.

**Off:** `"env": { "LANTERN_HOOKS": "off" }` in Claude Code's `settings.json` for the hooks, `"permissions": { "deny": ["Agent(lanternreel:film-critic)"] }` for the agent. `/hooks` shows what is there. Edits made with a shell command are not seen by the second hook; `lantern build` checks everything anyway.

## <img src=".github/readme/icons/checks.svg" width="26" align="top"> What stops the build

- **Words:** a claim without a source, a scene that does not say whether it is live, hard words beside a person, a formula said too often, a trailer with the long film's sentences.
- **Screens:** nobody introduced it, it is marked as drawn, the stamp is missing, the pointer leaves the window, an edge cuts through its text, a part comes forward before the whole was seen, an email address or a phone number is on it.
- **People:** a head outside the picture, feet above the floor, a cord or a lamp hanging over somebody's place, sitting without a table, furniture over the body, two people in one place.
- **Text:** touches or leaves its box or the picture, lies on other text or under the subtitles. Measured twice a second in a real browser.
- **The finished file:** black or still stretches, blinking, loudness and peaks, length, subtitles that are not the script.

What no script can see is a list of questions in the `review` skill. `npm test` runs all of this on the example, once good and once with faults put in.

## <img src=".github/readme/icons/lessons.svg" width="26" align="top"> What we learned

The three that changed the most:

1. **Every screen has three beats:** a person's trouble, the thing introduced by what it does for them, the thing at work.
2. **A puzzle must be explained before its solution.** Viewers cannot be glad about a cure for a mistake they did not understand.
3. **Whole drawings, exchanged on a strong word,** look alive. Joined arms never do.

All of them, with what watches over each: [docs/LESSONS.md](docs/LESSONS.md).

## <img src=".github/readme/icons/map.svg" width="26" align="top"> Repository map

```
.claude-plugin/     plugin and marketplace
bin/lantern         the command
skills/             seven skills, one reference for the components
agents/             the film critic
hooks/              what runs on its own
lib/                one file for each tool
engine/             the components, the movement, the shapes
examples/ovenlist/  the invented product, its film and its pictures
test/               rules, hooks, the whole way in a browser, a scan for private things
docs/LESSONS.md     what went wrong, and what stops it now
```

## <img src=".github/readme/icons/credits.svg" width="26" align="top"> Credits and licence

Lanternreel stands on [HyperFrames](https://github.com/heygen-com/hyperframes), [GSAP](https://github.com/greensock/GSAP), [Playwright](https://github.com/microsoft/playwright), [sharp](https://github.com/lovell/sharp) and [FFmpeg](https://ffmpeg.org). Its skills learned from those of [HyperFrames](https://github.com/heygen-com/hyperframes), [GSAP](https://github.com/greensock/gsap-skills), [Leonxlnx](https://github.com/Leonxlnx/taste-skill), [Paul Bakaus](https://github.com/pbakaus/impeccable) and [Emil Kowalski](https://github.com/emilkowalski/skills); none of their text is copied, and Claude loads theirs beside ours when you have them. What came from whom, with licences: [CREDITS.md](CREDITS.md).

The code is [MIT](LICENSE). GSAP is free to use under [its own licence](https://gsap.com/standard-license), which is not an open source one; it is installed, not included. The two fonts of the example are under the SIL Open Font License.
