// A room has a map: where one may stand, how tall one is there, and what stands before and behind.
// Nobody is placed by hand, and the order of depth comes from the floor alone: who stands lower is nearer.
const overlap = ([ax, ay, aw, ah], [bx, by, bw, bh]) => {
  const w = Math.min(ax + aw, bx + bw) - Math.max(ax, bx);
  const h = Math.min(ay + ah, by + bh) - Math.max(ay, by);
  return w > 0 && h > 0 ? w * h : 0;
};
const share = (part, whole) => overlap(part, whole) / (part[2] * part[3]);

/** One pose of a person on one spot -> the box it fills. */
export function standing(figure, spot, flip = false) {
  const h = spot.h * (figure.tall ?? 1);
  const w = (h * figure.size[0]) / figure.size[1];
  const [fx, fy] = figure.feet ?? [0.5, 1];
  // who sits is drawn down to the table: the drawing ends at spot.cut, the chair stands at spot.feet
  return [spot.x - (flip ? 1 - fx : fx) * w, (figure.sits ? spot.cut : spot.feet) - fy * h, w, h];
}

/** Nothing hangs above a place for people: no cord, rope, cable or lamp, with a head's width of air on both sides. */
export function hangingOver(name, room) {
  const spots = Object.entries(room.spots ?? {});
  if (!spots.length) return [];
  if (!room.hanging) return [`the map of ${name} does not say what hangs from above: hanging: [{ name, box }], or [] when nothing does`];
  return room.hanging.flatMap(({ name: thing, box: [x, y, w] }) => spots.filter(([, s]) => {
    const head = s.h * 0.23, headEnds = s.feet - s.h + head;
    return y < headEnds && x < s.x + 1.5 * head && x + w > s.x - 1.5 * head;
  }).map(([spot]) => `${thing} hangs over "${spot}" on the map of ${name}: move it a head's width to the side`));
}

/** Resolves the people of a room layer into states with boxes; returns what is wrong as a list of sentences. */
export function placePeople(layer, rooms, figures) {
  const errors = [];
  const room = rooms[layer.room];
  if (!room) return { errors: [`the room "${layer.room}" has no map in scenes.mjs`], people: [] };
  errors.push(...hangingOver(layer.room, room));
  const people = (layer.people ?? []).map((person) => {
    if (person.z !== undefined) errors.push(`${person.who} has a z of its own: the order comes from the map`);
    let now = { pose: person.pose, spot: person.spot, flip: person.flip ?? false };
    const states = [];
    for (const step of [{ at: person.at ?? 0 }, ...(person.steps ?? [])]) {
      now = { ...now, ...step };
      const figure = figures[person.who]?.[now.pose];
      const spot = room.spots?.[now.spot];
      if (!figure) { errors.push(`${person.who} has no drawing for "${now.pose}" in figures.json`); continue; }
      if (!spot) { errors.push(`"${now.spot}" is no place on the map of ${layer.room}`); continue; }
      if (Boolean(figure.sits) !== (spot.cut !== undefined)) { errors.push(`${person.who} (${now.pose}): ${figure.sits ? `sits, but "${now.spot}" is a place to stand` : `stands, but "${now.spot}" is a place to sit`}`); continue; }
      if (figure.sits && !(room.front ?? []).some((f) => f.name === spot.behind)) { errors.push(`${person.who} (${now.pose}) sits without a table: give "${now.spot}" a cut and behind: "<a front piece>"`); continue; }
      states.push({ at: now.at, src: figure.src, box: standing(figure, spot, now.flip), feet: spot.feet, flip: now.flip, pose: now.pose, spot: now.spot });
    }
    return { who: person.who, how: person.how, gone: person.gone, states };
  });

  const cameras = [{}, ...(layer.cam ?? [])];
  for (const { who, states } of people) {
    for (const s of states) {
      const name = `${who} (${s.pose}, at ${s.spot})`;
      const spot = room.spots[s.spot];
      const [top, bottom] = room.floor ?? [0, 1080];
      if (s.feet < top || s.feet > bottom) errors.push(`${name}: the feet are at ${s.feet}, the floor goes from ${top} to ${bottom}`);
      for (const c of cameras) {
        const k = c.s ?? 1;
        const head = 540 + (s.box[1] - 540) * k + (c.y ?? 0);
        const left = 960 + (s.box[0] - 960) * k + (c.x ?? 0);
        // a camera that looks at something else may leave a person out, but never cuts a head
        const inView = left + s.box[2] * k > 0 && left < 1920;
        if (inView && head < 8) errors.push(`${name}: the head is cut (${Math.round(head)} px from the upper edge)`);
      }
      for (const piece of room.front ?? []) {
        if (piece.base <= s.feet) continue; // stands behind the person
        const headBox = [s.box[0], s.box[1], s.box[2], s.box[3] * 0.24];
        if (share(headBox, piece.box) > 0.02) errors.push(`${name}: ${piece.name} hides the head`);
        else if (share(s.box, piece.box) > 0.12 && spot.behind !== piece.name) errors.push(`${name}: ${piece.name} stands in front of the body. Use a free place, or say behind: "${piece.name}" on the map`);
      }
      for (const piece of room.painted ?? []) {
        if (piece.base > s.feet && share(s.box, piece.box) > 0.05) errors.push(`${name}: stands behind ${piece.name}, but that is painted into the room and would lie under the person. Cut it out as a front piece`);
      }
    }
  }
  for (let a = 0; a < people.length; a++) for (let b = a + 1; b < people.length; b++) {
    for (const p of people[a].states) for (const q of people[b].states) {
      if (Math.max(share(p.box, q.box), share(q.box, p.box)) > 0.35) errors.push(`${people[a].who} and ${people[b].who} stand in each other (${p.spot}, ${q.spot})`);
    }
  }
  return { errors: [...new Set(errors)], people };
}
