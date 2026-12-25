---
name: direction
description: Sets the visual direction of a product film - two worlds, one leading picture, movement that means a word, typographic moments, colours and fonts in film.json. Use before pictures are drawn or scenes are built, or when a film looks like every other product video.
---

# The visual direction

Result: `look` in `film.json`, one leading picture, and three style pictures of which the person has chosen one. Nothing else is drawn before that.

If a skill for taste is installed (`design-taste-frontend`, `impeccable`, `frontend-design`), load it now for this one step.

## 1. Two worlds

The film has a *before* and an *after*, and one sees at once which one it is, without sound.
- Choose what separates them: night and morning, crowded and empty, cold and warm.
- Same drawing, other colours: rooms are SVG with `var(--wall)`, `var(--sky)`; each world in `film.json` gives the values. The viewer recognises the place and sees that it has changed.
- Three to five colours in all. One of them belongs to the trouble *and* to the cure: the lamp that was the only light becomes the wall of the whole room.
- Take the product's own colours for the window it lives in. Do not repaint its screens.

## 2. One leading picture

One image that is the film: *one lit window in a dark street*. It opens the film, comes back in the middle, and is different at the end. Everything else is judged by it.

## 3. Movement means a word

For each scene, one line: word, what moves, why. "Guess": loaves fall without a plan. "Are left": they turn grey.
- Arrivals: `slam` for a hard fact, `drop` for weight, `grow` for something that opens, `rise` for the rest, `cut` for a shock. One film uses three of them.
- The camera goes somewhere because the voice says so, and then rests.
- Whole poses change on the strong word. Nobody's arm turns at a joint.
- Never more than three changes of brightness in a second.

## 4. Typographic moments

When a sentence is the picture, make it one: two to four words, very large, arriving as they are said. Good places: the hour at the start, the turn, a reversal ("on purpose"). A dark stretch without words looks like a fault; with one large word it is the strongest second of the film.
Two or three in a minute, not ten. `size` 150 to 300, one word in the accent colour.

## 5. Rooms and people

- A room has a map before anybody stands in it: places to stand with the height one has there, places to sit with a table, what stands before and behind.
- Leave a third of the room free. The words, the count or the window go there.
- No empty places that look like missing pictures: what waits holds a dim drawing of what will come, lists arrive with all rows.
- Screens are shown as whole windows at one scale, with their name. One part comes forward (`lift`); nothing is cut through its text.

## 6. Three style pictures

Write three prompts of kind `style` in `pictures.mjs` that differ in *kind* (flat and geometric, paper cut, ink and one colour), not only in hue. `lantern prompts` makes the page. The person chooses by number. Only then go on to people and rooms.

No picture maker at hand? Draw in SVG, as the example does: large flat shapes, one light, no outlines.

## film.json

```json
"look": {
  "fonts": { "display": { "family": "Caprasimo", "file": "caprasimo.woff2" }, "text": { "family": "Figtree", "file": "figtree.woff2", "weights": "300 900" } },
  "worlds": { "before": { "ground": "#16224d", "ink": "#fff3dc", "accent": "#e5452f", "on-accent": "#fff3dc", "paper": "#fff3dc", "on-paper": "#0e1736", "lamp": "#ffc83d" }, "after": { } }
}
```

`ground, ink, accent, on-accent, paper, on-paper` are needed in every world; any other name is yours (`tone: 'lamp'`, `var(--lamp)`). Fonts lie in `fonts/` with their licence; take open ones (SIL OFL). A `look.css` beside `film.json` may change every shape.

Change the example's look. A film that arrives in Ovenlist's colours is not a direction.
