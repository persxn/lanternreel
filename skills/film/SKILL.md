---
name: film
description: Front door for making a film, trailer, launch video or animated presentation about a product. Says where the film stands and which step comes next. Use when somebody says "make a film about it", "a trailer for our app", "a product video", or wants to go on with a film that has a film.json.
---

# A film about a product

The film is a folder: `film.json` (settings), `script.md` (the words), `scenes.mjs` (what is seen while they are said). You write words and rows. The command `lantern` does everything that can be done by rule. Never write a page, a timeline or an ffmpeg line by hand.

If `lantern` is not found, call `${CLAUDE_PLUGIN_ROOT}/bin/lantern`. The first time on a computer: `lantern setup`.

## Where are we?

Look at the folder and take the first line that fits. Load only that skill.

| What is there | Next |
|---|---|
| No `film.json` | `lantern init <folder> --blank`, then **story**. To learn the form, read `script.md` and `scenes.mjs` of the example (`lantern init`) |
| `script.md` not yet agreed by the person | **story** |
| Agreed words, but no worlds in `film.json` and no style picture chosen | **direction** |
| People, rooms or things to draw | **pictures** |
| Screens to show, nothing in `recordings/` | **capture** |
| All of it there, no film | **build** |
| A film, and somebody has seen it | **review** |

Do not wait for pictures: build the first sketch with words and recordings, and put pictures in when they come.

## The order that saves work

1. Words. Changing a sentence costs a minute, changing a finished scene costs an hour.
2. A sketch with `"voice": { "engine": "quiet" }` within the first hour. Show it. Polish later.
3. Voice, because its length is the length of every scene.
4. Pictures and recordings, side by side.
5. Sheets and checks, then one render, then the person looks.
6. Feedback collected to the end, then put right in one pass.

## Rules in every step

- One person, one trouble. If you cannot say the film in one sentence, go back to the story.
- Show nothing the product does not have. What is being built gets a stamp, what is only an idea is not in the film.
- Only invented people and numbers on the screen. `lantern names <list>` compares them with real ones.
- Publish nothing yourself. Tell the person where the file is; they decide who sees it.
- Contact sheets go to the agent `lanternreel:film-critic`: `lantern look <chapter>`, then give it the paths of the sheet and of `script.md`. It answers in ten lines and the picture stays out of this conversation. Open a sheet yourself only to settle a doubt, one for each look, never single frames in full size: a large picture has made an agent hang.
- When a check stops the build, change the row or the words, not the check.

## How to talk to the person

Short. Send one thing to decide at a time: the one-line story, three style pictures, the name spoken in numbered takes, the sketch. Say what is still unproven. Give times you have measured (`lantern render` prints them), none that you guess.

## Other skills worth loading, if they are installed

See `CREDITS.md` for where they come from. They are not copied here.

- `hyperframes-core` or `hyperframes-cli` when the renderer itself complains.
- `gsap-timeline` when you write a new component for `engine.js`.
- `design-taste-frontend` or `impeccable` for the direction, `animate` and `review-animations` for movement.
