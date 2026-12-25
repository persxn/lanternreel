// The pictures this film would ask a picture maker for. (The example's own are drawn in code; these show the form.)
export const style = 'flat vector illustration, no outlines, large simple shapes, friendly but not childish. Only these colours: night blue #16224d and #24367a, lamp yellow #ffc83d, tomato red #e5452f, cream #fff3dc, crust brown #d98236, natural skin tones. No gradients, no texture, no 3D, no photo look.';

const INES = 'Ines, an invented baker, about 45, brown skin, dark chin-length hair, a red headscarf knotted at the side, a cream shirt with rolled sleeves, a long red apron with one pocket, blue trousers, red clogs.';

export default [
  { id: 'style-night', kind: 'style', title: 'Before: one lit window', why: 'The leading picture. Everything else must fit it.', what: 'A street of narrow old houses at four in the morning, all dark. Only the window of a small bakery is lit.' },
  { id: 'ines-stands', kind: 'poses', title: 'Ines, standing', who: 'ines', person: INES, why: 'She is in every room of the film.', attach: 'the style picture you liked', parts: { think: 'one hand at her chin, the other arm across, worried eyebrows', carry: 'holding a tray with three loaves in front of her, calm', glad: 'both hands on her hips, eyes closed, a warm smile' } },
  { id: 'breads', kind: 'things', title: 'Bread', why: 'They fill the shelf when she guesses.', attach: 'the style picture', parts: { loaf: 'a dark rye loaf with three cuts', 'loaf-old': 'the same loaf, grey and stale', oat: 'a round loaf with oat flakes' } },
  { id: 'shop', kind: 'room', title: 'The bakery', why: 'It is seen twice: at night and in the light.', what: 'A small bakery room at night: one hanging lamp on the right, above the shelves and never over the place where she stands, one window to the left, two long empty wooden shelves on the right wall.' },
];
