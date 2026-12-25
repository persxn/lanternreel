---
name: pictures
description: Gets the drawings for a film from Gemini or another picture maker - writes the prompts, a page with copy buttons, judges what comes back, cuts green sheets into separate pictures. Use when a film or animation needs people, rooms or objects, or when generated characters come out with wrong arms, joints or text.
---

# Pictures

Result: `pictures/*.png`, people in `figures.json`, rooms with a map in `scenes.mjs`.

## 1. Write the list

`pictures.mjs` holds the style in one sentence and one entry for each sheet:

```js
export const style = 'flat vector illustration, no outlines, only these colours: …';
export default [
  { id: 'ines-stands', kind: 'poses', who: 'ines', title: 'Ines, standing', why: 'She is in every room.', attach: 'the style picture',
    person: 'Ines, invented, about 45, …', parts: { think: 'one hand at her chin', carry: 'holding a tray' } },
  { id: 'breads', kind: 'things', title: 'Bread', why: '…', parts: { loaf: 'a dark rye loaf', cup: '…' } },
  { id: 'shop', kind: 'room', title: 'The bakery', why: '…', what: 'one hanging lamp, two empty shelves on the right' },
];
```

Kinds: `style`, `poses` (add `sits: true` for people at a table), `things`, `room`. The rules that belong in every prompt (flat green ground, whole figures, no shadows, no letters, even gaps) are added by the tool. Write only what is particular.

Most important picture first: the person may stop after five.

## 2. Hand it over

`lantern prompts` writes `build/prompts.html`: one card for each picture, a copy button, a tick when it is done. It works on a phone. Give the person the file, or publish it privately if you have a tool for that and they agree. Tell them the file names to send back.

## 3. What we learned about prompts

- **Whole poses, never limbs.** Arms joined to a body by code look wrong at shoulders and hands. Three poses on a sheet at most; four or more and the hands fail.
- The same person: describe them in the same words each time *and* attach the sheet that was good.
- A person at a table is drawn without the table, cut off in a straight line at its height.
- Furniture somebody stands behind is an object of its own, not painted into the room.
- An empty room, a free floor, nothing important in the lower right corner: some makers put their sign there. Frame it out. Do not paint over it.
- Letters in a picture come out broken. Words belong to the film's own type.

## 4. Judge what comes back

Look at each sheet once, at about 1200 px, one picture for each look. Ask in this order: right person? hands with five fingers, joined to the arms? pieces apart, nothing cut off? style the same? letters anywhere?

To redo, say only what is wrong and what stays: "Same picture, same person. Only the left hand: five fingers, resting on the tray." A new long prompt brings a new person.

## 5. Cut

```
lantern cut pictures/in/ines-stands.png --as ines:think,carry
lantern cut pictures/in/ines-sits.png --as ines:type,tired --sits
lantern cut pictures/in/breads.png --as things:loaf,cup
```

Names in reading order. It takes the green out, leaves no green edge, measures where the feet are, writes `figures.json`, and stops when the count is wrong or a piece touches the edge. Look once at the sheet it names.

## 6. Give each room its map

```js
export const rooms = {
  shop: {
    src: 'pictures/shop.png', floor: [900, 1070],               // where feet may be, in px of 1920x1080
    spots: {
      lamp: { x: 560, feet: 985, h: 690 },                       // h: how tall a standing person is here
      desk: { x: 1200, feet: 960, h: 700, cut: 760, behind: 'the table' },   // a place to sit
    },
    hanging: [{ name: 'the lamp', box: [1500, 0, 140, 208] }],    // cords, ropes, cables, lamps; [] when nothing hangs
    front: [{ name: 'the table', src: 'pictures/table.png', box: [900, 740, 620, 300], base: 1040 }],
    painted: [{ name: 'the oven', box: [100, 500, 400, 440], base: 940 }],   // painted into the room: nobody may stand behind it
  },
};
```

People further back have a smaller `feet` and a smaller `h`. The order of depth follows from the floor. The build stops when something hangs above a place for people (a head's width of air on both sides), when furniture hides a person who has not said `behind`, when a head is cut, when feet are off the floor, or when two people stand in each other.

## 7. Credit

Say in the film or beside it how the pictures were made. A drawing by a person is credited by name, with their consent. No faces of real people.
