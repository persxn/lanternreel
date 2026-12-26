---
name: story
description: Writes the story and script of a product film - one person with one trouble, three beats for every screen, what carries over each cut, claims with sources. Use for a film, trailer or launch video script, or when a demo jumps between screens and nobody knows why.
---

# The story

Result: `script.md`, agreed by the person. Format at the end.

## 1. Find out

Read the product (its pages, its README) before you ask. Then ask only what you could not find, in one message:
- Who has the trouble this product takes away? What does their evening look like without it?
- What does it really do today, what is in testing, what is only planned?
- What must not be shown (customers, prices, names, a feature)?
- Who will watch, and what should they do afterwards?

## 2. One person, one trouble, one line

Write the film as one sentence: *a baker who guesses every night, and a street that could have told her.* A person, a trouble, a turn. If the sentence needs "and also", there are two films in it.

Give the person a name, a place and an hour. "Four in the morning" does more than "many bakeries". The name is invented, and is on no list of real ones.

## 3. The arc

1. **The trouble**, seen. No product yet.
2. **What it costs.** One number, one picture.
3. **The turn.** A question, or a sentence that hurts a little. Then a short silence.
4. **The thing**, in three beats for every screen:
   - *trouble*: a person needs something, one sentence;
   - *introduction*: the thing, called by what it does for that person, its name on the screen while it is said;
   - *at work*: it does exactly that, once, slowly enough to follow.
5. **The same place as in 1**, changed.
6. The name, one line, where to go.

A screen that is not built yet gets words that stay true however it turns out. Write what it does, and how, when you have seen it.

Leave screens out until each one that stays answers a trouble that was seen before.

## 4. Sentences

- Write for the ear: short, one thought each, mostly words of one or two syllables. Read them aloud.
- No formula. "This is X. It is for Y." twenty times sounds like a machine. Begin with the person or with what happens: "So now the street has…".
- Explain a puzzle before you solve it. If somebody makes a mistake in the film, the viewer must understand the mistake first; otherwise the cure is noise.
- Gentle words beside a person who is sad. Nothing that can be read as giving up on life. Feet on the floor, whole head in the picture, no cord near a head.
- A number, "first", "faster", "%" needs `- Source:`. No source, no claim.
- `[0.4]` in the words is a pause of 0.4 seconds. Use it before the turn and before the name, hardly anywhere else.
- About 2.4 words a second. A trailer of 90 seconds has 180 words, with air.

## 5. What carries over each cut

Every scene after the first has a line `- Over:`: the thing, the colour or the place that the eye takes along. The grey loaf falls out of the shelf into the next street. If you cannot write that line, the scenes are in the wrong order.

Every scene has a line `- Moves:`: which word, what moves, why. What moves without a word that needs it, stands still.

## 6. A trailer is not a cut

Scenes cut out of the long film have lost their bridges and cannot tell a story. A trailer is a chapter of its own (`## T Trailer`) with its own words. The build stops when it finds the same words twice.

## The format

```markdown
# Ovenlist

One line: a baker who guesses every night, and a street that could have told her.

## 1 The guess

### 1.1 The lit window · DRAWN
> Four in the morning. One window in the street is lit. [0.3] Ines is baking.
- Moves: "one window": the camera goes to the only light there is
- Over: (from the second scene on)
- Source: (when something is claimed)
```

The word after the dot says what is real: `DRAWN` (no product on the screen), `LIVE`, `TESTING`, `NEXT`. The last two get a stamp by themselves.

## Before you go on

Send the person the one line and the script. Read it aloud once more as somebody who has never heard of the product. Then `lantern build --draft` lists what the rules find.
