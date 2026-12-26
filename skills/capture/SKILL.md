---
name: capture
description: Records a product's pages for a film by script - stills at twice the size with clicks and focus, invented people, no private data. Use when a film, trailer or demo needs real screens, or when screenshots are cropped, blurred or show real names.
---

# Recordings

Result: `recordings/<flow>/` with stills, `clicks.json` (where the pointer went, what mattered) and `words.txt` (everything that could be read, for the checks). A screen that changes is recorded again with one command.

## 1. First, invented people

- Record a test copy with invented data, never the live one with real people. If there is no test copy, ask for one; do not hide names afterwards with bars.
- Whole names that belong to nobody you know of. `lantern names <list.txt>` compares every name in the film with a list of real ones (customers, staff). The list stays outside the film's folder. Before you fill the test copy: `lantern names <list.txt> --people <invented.txt>`, because a first name alone can already be somebody.
- A small, real place or team is a person too. If its numbers are invented, write "Sample data" (`words.invented` in `film.json`) and say it once near the start.
- Fill the screens. A class of three or an empty inbox looks like a fault. The same people in every screen: the viewer has met them.
- Numbers that agree with each other and with the voice.

## 2. A flow

One file in `flows/` for each stretch of the film:

```js
export const url = 'http://127.0.0.1:3000';      // or: export const site = 'site';  a folder with a static page
export const width = 1280;                        // smaller: the product folds itself and is larger in the film
export const hide = '.cookie-banner, .toast';    // what does not belong to the story
export const context = { colorScheme: 'light' }; // any option of a Playwright context, such as storageState

export default async ({ page, open, snap, type }) => {
  await open('/orders');
  await snap('2.1', { click: page.getByRole('button', { name: 'Rye' }) });  // picture, then the click
  await type('2.1', '#note', 'Sliced, please');                             // a picture every few letters
  await snap('2.1', { focus: '#rye' });                                     // what matters now
};
```

`snap(scene, …)`: the scene is the number in `script.md`. `click` and `focus` take a selector or a Playwright locator. `page` is a Playwright page: wait for what you need before you snap.

A login belongs in `context.storageState` or in environment variables, never in the file.

## 3. Run it

`lantern capture flows/orders.mjs`. It stops when the pointer would leave the window, when a target is not to be seen, and when the page shows an email address, a phone number, a key or an address of your computer. What may stay goes into `film.json`: `"allow": ["hello@example.com"]`.

## 4. What makes a recording good

- The whole window, always. If the important thing is small, let it come forward in the scene (`lift`); if it is still too small, record with `width = 960`. Never crop.
- `focus` is one whole thing of the page: a card, a table, a dialog. The left menu is either whole or not there.
- One flow does one thing. Five steps are many.
- Nothing cut at an edge: scroll until a card stands whole. The command names each line of text that an edge cuts through; on a long page give the `focus`, then only that must stand whole.
- Waiting may be cut out, speed may not be invented: if an answer takes ten seconds, show the start and the end, and do not say "at once".
- Look at the flow once as a sheet in the film: `lantern look <chapter> <scene>`.
