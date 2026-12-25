// One row for each scene of script.md: a world and its layers. Times are words of the voice ("guess+0.2"), never numbers by hand.

// Where one may stand, how tall one is there, and what stands in front.
export const rooms = {
  street: { src: 'pictures/street.svg' },
  shop: {
    src: 'pictures/shop.svg',
    floor: [900, 1070],
    spots: {
      lamp: { x: 640, feet: 965, h: 680 },
      shelf: { x: 860, feet: 965, h: 680 },
      front: { x: 300, feet: 1030, h: 730 },
    },
    hanging: [{ name: 'the lamp', box: [1100, 0, 140, 208] }],
    front: [{ name: 'the bin', src: 'pictures/bin.svg', box: [1600, 800, 190, 216], base: 1016 }],
  },
};

const shelf = (src, more = {}) => ({ src, box: [1004, 334, 78], n: 20, step: [76, 210, 10], base: 700, ...more });

export default {
  1.1: {
    world: 'before',
    layers: [
      { c: 'room', room: 'street', cam: [{ at: 0, s: 1.02 }, { at: 'one window-0.4', s: 1.75, x: -270, y: -260, len: 3.4 }] },
      { c: 'words', box: [110, 120, 1200], lines: [{ t: 'Four', at: 'four', size: 210, tone: 'lamp', how: 'slam' }, { t: 'in the morning', at: 'in the morning', size: 120 }], gone: 'one window-0.4' },
    ],
  },
  1.2: {
    world: 'before',
    enter: { iris: [990, 560, 385, 332] },
    layers: [
      {
        c: 'room', room: 'shop',
        people: [{ who: 'ines', pose: 'carry', spot: 'lamp', steps: [{ at: 'how much', pose: 'think' }] }],
        things: [
          shelf('pictures/loaf.svg', { at: 'guess', each: 0.07, how: 'drop', sound: 'tap', gone: 'are left' }),
          shelf('pictures/loaf-old.svg', { at: 'are left', each: 0, how: 'fade' }),
        ],
      },
      { c: 'count', box: [1000, 690], at: 'twenty', until: 'loaves', to: 20, label: 'loaves nobody eats', size: 170, tone: 'lamp', source: 'invented' },
    ],
  },
  1.3: {
    world: 'before',
    carry: { src: 'pictures/loaf-old.svg', from: [1688, 544, 78], to: [1500, 1120, 60], lead: 0.6, len: 0.9 },
    layers: [
      {
        c: 'room', room: 'street',
        cam: [{ at: 0, s: 1.02 }, { at: 'nobody', s: 1.1, y: 40, len: 3 }],
        moves: [{ sel: '.w', at: 'whole', to: { attr: { fill: '#ffc83d' } }, each: 0.035, len: 0.12, sound: 'bell' }],
      },
      { c: 'words', align: 'center', box: [0, 80, 1820], lines: [{ t: 'The street knew.', at: 'knew', size: 150, tone: 'ink' }, { t: 'Nobody asked.', at: 'nobody', size: 150, tone: 'lamp', how: 'slam' }] },
    ],
  },
  2.1: {
    world: 'after',
    enter: { iris: [992, 670, 216, 186] },
    intro: { who: 'the neighbours', name: 'Ovenlist', does: 'Tells the baker tonight what you will eat tomorrow.', at: 'start', until: 'tomorrow' },
    layers: [{ c: 'screen', flow: 'street', box: [240, 60, 1440], cues: { 1: 'taps+0.15' } }],
  },
  2.2: {
    world: 'after',
    enter: 'cut',
    layers: [
      { c: 'room', room: 'shop', cam: [{ at: 0, s: 1.12, x: 30, y: -65 }], people: [{ who: 'ines', pose: 'read', spot: 'front', steps: [{ at: 'bakes', pose: 'carry' }] }] },
      { c: 'screen', flow: 'oven', name: 'Ovenlist', box: [620, 112, 1210], lift: [{ at: 'eighteen-0.2', gone: 'twelve-0.2', step: 0 }, { at: 'twelve-0.2', gone: 'and she', step: 1 }] },
    ],
  },
  2.3: {
    world: 'after',
    enter: 'cut',
    layers: [{
      c: 'room', room: 'shop',
      people: [{ who: 'ines', pose: 'read', spot: 'shelf', steps: [{ at: 'empty', pose: 'glad' }] }],
      things: [{ src: 'pictures/loaf.svg', box: [1330, 300, 130], base: 700, to: [{ at: 'the shelf', y: -60, x: 700, len: 0.9 }] }],
      cam: [{ at: 'and so-0.2', s: 1.24, x: -210, y: -50 }],
    }],
  },
  2.4: {
    world: 'morning',
    layers: [
      { c: 'room', room: 'street', cam: [{ at: 0, s: 1.06, y: 250 }, { at: 'bake', s: 1.02, y: 230, len: 4 }] },
      { c: 'end', at: 'ovenlist', box: [130, 70, 1700], name: 'Ovenlist', line: 'Bake what the street will eat.', where: 'An invented product. There is no such bakery.', credits: ['Pictures and sounds made in code'] },
    ],
    mark: false,
  },
};
