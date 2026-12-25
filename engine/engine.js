// Draws a chapter from its data. All times are seconds; build.mjs has already turned words into times.
// One place for movement: three curves, four lengths, a handful of ways to arrive.
gsap.registerPlugin(CustomEase);
const EASE = {
  settle: CustomEase.create('settle', '.22,1,.36,1'),
  slam: CustomEase.create('slam', '.3,1.4,.4,1'),
  travel: CustomEase.create('travel', '.65,0,.2,1'),
};
const LEN = { quick: 0.2, small: 0.35, layout: 0.65, long: 1.2 };
const ARRIVE = {
  rise: (tl, e, t) => tl.fromTo(e, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: LEN.layout, ease: EASE.settle }, t),
  fade: (tl, e, t) => tl.fromTo(e, { opacity: 0 }, { opacity: 1, duration: LEN.small, ease: 'none' }, t),
  cut: (tl, e, t) => { gsap.set(e, { opacity: 0 }); tl.set(e, { opacity: 1 }, t); },
  slam: (tl, e, t) => { gsap.set(e, { opacity: 0 }); tl.set(e, { opacity: 1 }, t); tl.fromTo(e, { scale: 1.7 }, { scale: 1, duration: LEN.small, ease: EASE.slam }, t); },
  drop: (tl, e, t) => { gsap.set(e, { opacity: 0 }); tl.set(e, { opacity: 1 }, t); tl.fromTo(e, { y: -520 }, { y: 0, duration: LEN.small, ease: EASE.slam }, t); },
  grow: (tl, e, t) => tl.fromTo(e, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: LEN.layout, ease: EASE.slam }, t),
};
const arrive = (tl, e, t, how = 'rise') => ARRIVE[how](tl, e, t);
const leave = (tl, e, t) => tl.to(e, { opacity: 0, duration: LEN.small, ease: 'none' }, t);

let ART = {};
const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const place = (e, [x, y, w, h]) => { Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: w ? `${w}px` : '', height: h ? `${h}px` : '' }); return e; };
/** An SVG is set into the page, so that its parts can be moved; everything else is a picture. */
const picture = (src, inline) => (inline && ART[src] ? make(`<div class="abs art">${ART[src]}</div>`) : make(`<img class="abs" src="${src}" alt="">`));

/** moves: [{ sel, at, to: {…}, from: {…}, each, len, ease }] on the parts of an inline drawing */
function movesOf(tl, host, moves = [], S) {
  for (const m of moves) {
    const parts = host.querySelectorAll(m.sel);
    if (!parts.length) throw new Error(`no part "${m.sel}" in the drawing`);
    const how = { duration: m.len ?? LEN.layout, ease: EASE[m.ease] ?? m.ease ?? EASE.settle, stagger: m.each ?? 0 };
    if (m.from) tl.fromTo(parts, m.from, { ...m.to, ...how }, S + m.at);
    else tl.to(parts, { ...m.to, ...how }, S + m.at);
  }
}

const LAYERS = {
  /** A room with its map: people on places, pieces before and behind, a camera. */
  room(tl, host, o, S, scene) {
    const plane = make('<div class="abs plane"></div>');
    host.append(plane);
    const back = place(picture(o.map.src, true), o.map.box ?? [0, 0, 1920, 1080]);
    plane.append(back);
    movesOf(tl, back, o.moves, S);
    for (const piece of o.map.front ?? []) {
      const e = place(picture(piece.src), piece.box);
      e.style.zIndex = Math.round(piece.base);
      plane.append(e);
    }
    for (const t of o.things ?? []) things(tl, plane, t, S);
    for (const p of o.people ?? []) person(tl, plane, p, S, scene.dur);
    for (const c of o.cam ?? []) {
      const to = { x: c.x ?? 0, y: c.y ?? 0, scale: c.s ?? 1 };
      if (c.at === 0) gsap.set(plane, to);
      else tl.to(plane, { ...to, duration: c.len ?? 1.8, ease: EASE.travel }, S + c.at);
    }
  },

  /** A drawing of its own, with moving parts. */
  art(tl, host, o, S) {
    const e = place(o.html ? make(`<div class="abs art">${o.html}</div>`) : picture(o.src, true), o.box);
    host.append(e);
    if (o.at !== undefined) arrive(tl, e, S + o.at, o.how);
    movesOf(tl, e, o.moves, S);
    if (o.gone !== undefined) leave(tl, e, S + o.gone);
  },

  /** Words that are the picture: a line arrives when it is said. */
  words(tl, host, o, S) {
    if (o.ground) host.append(make(`<div class="abs full" style="background:var(--${o.ground})"></div>`));
    const block = place(make(`<div class="abs words ${o.align ?? 'left'}"></div>`), o.box);
    host.append(block);
    for (const line of o.lines) {
      const e = make(`<div class="line" data-text style="font-size:${line.size ?? 150}px;color:var(--${line.tone ?? 'ink'})">${esc(line.t)}</div>`);
      block.append(e);
      arrive(tl, e, S + line.at, line.how);
      if (line.to) tl.to(e, { color: `var(--${line.to.tone})`, duration: LEN.small }, S + line.to.at);
      if (line.gone !== undefined) leave(tl, e, S + line.gone);
    }
    if (o.gone !== undefined) leave(tl, host, S + o.gone);
  },

  /** A number that counts while it is said. */
  count(tl, host, o, S) {
    const e = place(make(`<div class="abs count"><b data-text style="font-size:${o.size ?? 260}px;color:var(--${o.tone ?? 'ink'})">${o.from ?? 0}</b><span data-text>${esc(o.label ?? '')}</span></div>`), o.box);
    host.append(e);
    arrive(tl, e, S + o.at, o.how ?? 'fade');
    const v = { n: o.from ?? 0 }, out = e.querySelector('b');
    tl.to(v, { n: o.to, duration: Math.max(0.3, (o.until ?? o.at + 1) - o.at), ease: 'power1.out', onUpdate: () => { out.textContent = Math.round(v.n); } }, S + o.at);
    if (o.gone !== undefined) leave(tl, e, S + o.gone);
  },

  /** Text in a box. The build measures that it stays inside. */
  card(tl, host, o, S) {
    const e = place(make(`<div class="abs card box">${o.title ? `<b data-text>${esc(o.title)}</b>` : ''}<span data-text>${esc(o.text)}</span></div>`), o.box);
    host.append(e);
    arrive(tl, e, S + (o.at ?? 0), o.how);
    if (o.gone !== undefined) leave(tl, e, S + o.gone);
  },

  /** The product. The window opens with its name and what it does, then the name moves into the bar and the thing works. */
  screen(tl, host, o, S, scene) {
    const [x, y, w] = o.box, k = w / 1280, bar = o.bar;
    const e = place(make(`<div class="abs window"><div class="bar"><i class="tag" data-text>${esc(scene.film.words.invented)}</i>${scene.stamp ? `<i class="tag stamp" data-text>${esc(scene.stamp)}</i>` : ''}</div><div class="abs view"><div class="abs sheet"></div></div></div>`), [x, y, w, 720 * k + bar]);
    host.append(e);
    const view = place(e.querySelector('.view'), [0, bar, w, 720 * k]);
    const sheet = place(e.querySelector('.sheet'), [0, 0, w, 720 * k]);
    const intro = scene.intro && !o.name ? scene.intro : null;
    const from = o.at ?? 0;
    arrive(tl, e, S + (intro ? intro.at : from), o.how);

    const name = make(`<div class="abs name" data-text>${esc(o.name ?? intro.name)}</div>`);
    e.append(name);
    if (intro) {
      const cover = place(make(`<div class="abs cover box"><p data-text>${esc(intro.does)}</p></div>`), [0, bar, w, 720 * k]);
      e.insertBefore(cover, name);
      const until = S + intro.until;
      gsap.set(name, { x: 50, y: 720 * k * 0.3, scale: 5.2, color: 'var(--paper)' });
      tl.to(name, { x: 0, y: 0, scale: 1, duration: LEN.layout, ease: EASE.travel }, until - 0.35);
      tl.to(cover.firstElementChild, { opacity: 0, duration: LEN.quick }, until - 0.4);
      tl.fromTo(cover, { clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)', duration: LEN.layout, ease: EASE.travel }, until - 0.1);
    }

    o.steps.forEach((s, i) => {
      const img = make(`<img class="abs full" src="${s.img}" alt="">`);
      sheet.append(img);
      if (i) { gsap.set(img, { opacity: 0 }); tl.set(img, { opacity: 1 }, S + s.t); }
    });

    const clicks = o.steps.map((s, i) => ({ ...s, next: o.steps[i + 1]?.t })).filter((s) => s.act === 'click' && s.at && s.next !== undefined);
    if (clicks.length) {
      const hand = make('<div class="abs hand"><i></i><svg viewBox="0 0 24 24" width="46" height="46"><path d="M5 2.5 19 13l-6.4.9L9.4 20z"/></svg></div>');
      sheet.append(hand);
      const ring = hand.querySelector('i');
      gsap.set(hand, { x: w * 0.8, y: 720 * k * 0.86, opacity: 0 });
      gsap.set(ring, { scale: 0.2, opacity: 0 });
      clicks.forEach((s, i) => {
        const t = S + s.next, free = S + (i ? clicks[i - 1].next + 0.12 : Math.max(from, intro?.until ?? 0));
        const len = Math.min(0.7, Math.max(0.1, t - free - 0.1));
        if (!i) tl.to(hand, { opacity: 1, duration: 0.15 }, t - 0.12 - len);
        tl.to(hand, { x: s.at[0] * k, y: s.at[1] * k, duration: len, ease: EASE.travel }, t - 0.12 - len);
        tl.fromTo(ring, { scale: 0.2, opacity: 0.9 }, { scale: 1.5, opacity: 0, duration: 0.45, ease: 'power2.out', immediateRender: false }, t - 0.06);
      });
    }

    // one whole part comes forward and the rest goes back; the view never cuts through text
    for (const l of o.lift ?? []) {
      const step = o.steps[l.step];
      const [fx, fy, fw, fh] = step.focus, W = fw * k, H = fh * k;
      const z = Math.min(l.s ?? 1.35, (w - 60) / W, (720 * k - 60) / H);
      const part = place(make('<div class="abs lifted"></div>'), [fx * k, fy * k, W, H]);
      Object.assign(part.style, { backgroundImage: `url(${step.img})`, backgroundSize: `${w}px ${720 * k}px`, backgroundPosition: `${-fx * k}px ${-fy * k}px` });
      const scrim = make('<div class="abs full scrim"></div>');
      view.append(scrim, part);
      const inside = (at, size, whole) => Math.min(whole - 30 - (at + size / 2 + (size * z) / 2), Math.max(30 - (at + size / 2 - (size * z) / 2), 0));
      gsap.set([scrim, part], { opacity: 0 });
      tl.to(scrim, { opacity: 0.62, duration: LEN.small, ease: 'none' }, S + l.at);
      tl.set(part, { opacity: 1 }, S + l.at);
      tl.fromTo(part, { scale: 1, x: 0, y: 0 }, { scale: z, x: inside(fx * k, W, w), y: inside(fy * k, H, 720 * k), duration: LEN.layout, ease: EASE.settle }, S + l.at);
      const gone = S + (l.gone ?? scene.dur);
      tl.to(part, { scale: 1, x: 0, y: 0, duration: LEN.small, ease: EASE.travel }, gone - LEN.small);
      tl.to(scrim, { opacity: 0, duration: LEN.small, ease: 'none' }, gone - LEN.small);
      tl.set(part, { opacity: 0 }, gone);
    }
    if (o.to) tl.to(e, { x: o.to.x ?? 0, y: o.to.y ?? 0, scale: o.to.s ?? 1, duration: LEN.long, ease: EASE.travel }, S + o.to.at);
    if (o.gone !== undefined) leave(tl, e, S + o.gone);
  },

  /** Several screens: whole windows, one scale, each with its name. Never cut-outs. */
  windows(tl, host, o, S, scene) {
    const n = o.items.length, cols = o.cols ?? (n <= 3 ? n : Math.ceil(n / 2)), gap = 56, [x, y, w] = o.box;
    const each = (w - gap * (cols - 1)) / cols, height = (each * 720) / 1280 + 56;
    o.items.forEach((item, i) => {
      const e = place(make(`<div class="abs window"><div class="bar"></div><div class="abs name" data-text>${esc(item.name)}</div>${i === n - 1 ? `<i class="tag corner" data-text>${esc(scene.film.words.invented)}</i>` : ''}<img class="abs" src="${item.img}" alt="" style="top:56px;left:0;width:100%"></div>`), [x + (i % cols) * (each + gap), y + Math.floor(i / cols) * (height + gap), each, height]);
      host.append(e);
      arrive(tl, e, S + (item.at ?? 0), o.how);
    });
  },

  /** The last picture: the name, what it is for, where to go, who is owed thanks. */
  end(tl, host, o, S) {
    const e = place(make(`<div class="abs end"><b data-text>${esc(o.name)}</b><p data-text>${esc(o.line)}</p>${o.where ? `<em data-text>${esc(o.where)}</em>` : ''}<small data-text>${(o.credits ?? []).map(esc).join(' · ')}</small></div>`), o.box);
    host.append(e);
    [...e.children].forEach((part, i) => arrive(tl, part, S + o.at + (i ? 0.35 + i * 0.15 : 0), i ? 'rise' : 'slam'));
  },
};

/** One thing, or n of them that arrive one after the other. */
function things(tl, plane, o, S) {
  const [x, y, w, h] = o.box;
  for (let i = 0; i < (o.n ?? 1); i++) {
    const [dx, dy, perRow, rowDx = 0] = o.step ?? [0, 0];
    const col = perRow ? i % perRow : i, row = perRow ? Math.floor(i / perRow) : 0;
    const e = place(picture(o.src), perRow ? [x + col * dx + row * rowDx, y + row * dy, w, h] : [x + i * dx, y + i * dy, w, h]);
    e.style.zIndex = Math.round(o.base ?? 1);
    plane.append(e);
    if (o.at !== undefined) arrive(tl, e, S + o.at + i * (o.each ?? 0.08), o.how);
    for (const m of o.to ?? []) {
      const { at, len, each = 0, only, ...to } = m;
      if (only && (i < only[0] || i >= only[1])) continue;
      tl.to(e, { ...to, duration: len ?? LEN.layout, ease: EASE.travel }, S + at + (i - (only?.[0] ?? 0)) * each);
    }
    if (o.gone !== undefined) leave(tl, e, S + o.gone);
  }
}

/** Whole drawings, one for each pose, exchanged on a word. No limbs, no dissolves. */
function person(tl, plane, p, S, dur) {
  p.states.forEach((s, i) => {
    const e = place(make(`<div class="abs person"><img src="${s.src}" alt=""></div>`), s.box);
    const img = e.firstElementChild;
    e.style.zIndex = Math.round(s.feet);
    if (s.flip) img.style.transform = 'scaleX(-1)';
    plane.append(e);
    const from = S + s.at, before = p.states[i - 1], until = p.states[i + 1]?.at ?? dur;
    if (i === 0 && s.at === 0) gsap.set(e, { opacity: 1 });
    else if (i === 0) arrive(tl, e, from, p.how ?? 'fade');
    else {
      gsap.set(e, { opacity: 0 });
      tl.set(e, { opacity: 1 }, from);
      if (before.spot !== s.spot) tl.fromTo(e, { x: before.box[0] - s.box[0], y: before.box[1] + before.box[3] - s.box[1] - s.box[3] }, { x: 0, y: 0, duration: LEN.long, ease: EASE.travel, immediateRender: false }, from);
      else tl.fromTo(e, { scaleY: 0.965, scaleX: 1.02 }, { scaleY: 1, scaleX: 1, duration: LEN.small, ease: EASE.slam, immediateRender: false }, from);
    }
    if (p.states[i + 1]) tl.set(e, { opacity: 0 }, S + until);
    // a breath now and then, so that nobody freezes
    for (let t = s.at + 0.8; t + 2.4 < until; t += 3.6) tl.to(e, { scaleY: 1.009, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, S + t);
    if (p.gone !== undefined) leave(tl, e, S + p.gone);
  });
}

function film(D) {
  ART = D.art;
  const tl = gsap.timeline({ paused: true });
  const root = document.getElementById('root');
  const { look, words, captions, name } = D.film;
  for (const [world, colours] of Object.entries(look.worlds)) {
    document.head.append(make(`<style>.${world}{${Object.entries(colours).map(([k, v]) => `--${k}:${v}`).join(';')}}</style>`));
  }
  document.head.append(make(`<style>${Object.entries(look.fonts).map(([use, f]) => (f.file ? `@font-face{font-family:"${f.family}";src:url(fonts/${f.file});font-weight:${f.weights ?? 400};font-display:block}` : '') + `:root{--${use}:"${f.family}",${f.fallback ?? 'sans-serif'}}`).join('')}</style>`));

  D.scenes.forEach((scene, i) => {
    scene.film = D.film;
    const S = scene.start, world = make(`<div class="world ${scene.world}"></div>`);
    document.getElementById(`s${i}`).append(world);
    for (const layer of scene.layers) {
      const host = make('<div class="layer"></div>');
      world.append(host);
      if (!LAYERS[layer.c]) throw new Error(`${scene.id}: there is no component "${layer.c}"`);
      LAYERS[layer.c](tl, host, layer, S, scene);
    }
    if (scene.stamp && !scene.shows) world.append(make(`<i class="tag stamp alone" data-text>${esc(scene.stamp)}</i>`));
    if (scene.mark !== false) world.append(make(`<div class="abs mark">${esc(name)}</div>`));

    if (i && scene.enter !== 'cut') {
      if (scene.enter?.iris) {
        const [x, y, w, h] = scene.enter.iris;
        tl.fromTo(world, { clipPath: `inset(${y}px ${1920 - x - w}px ${1080 - y - h}px ${x}px round 12px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: LEN.layout, ease: EASE.travel }, S);
      } else if (scene.enter === 'push') tl.fromTo(world, { yPercent: 100 }, { yPercent: 0, duration: LEN.layout, ease: EASE.travel }, S);
      else tl.fromTo(world, { opacity: 0 }, { opacity: 1, duration: LEN.small, ease: 'none' }, S);
    }
    // what is carried over the cut lies above both scenes
    if (scene.carry) {
      const { src, from, to, lead = 0.5, len = 1 } = scene.carry;
      const e = place(picture(src), from);
      root.append(e);
      e.style.zIndex = 50;
      gsap.set(e, { opacity: 0, transformOrigin: '0 0' });
      tl.set(e, { opacity: 1 }, S - lead);
      tl.to(e, { x: to[0] - from[0], y: to[1] - from[1], scale: to[2] / from[2], duration: len, ease: EASE.travel }, S - lead);
      tl.set(e, { opacity: 0 }, S - lead + len);
    }
  });

  if (captions) {
    const host = make('<div class="abs captions"></div>');
    root.append(host);
    D.subs.forEach((s) => {
      const e = make(`<p>${esc(s.text)}</p>`);
      host.append(e);
      gsap.set(e, { opacity: 0 });
      tl.set(e, { opacity: 1 }, s.start).set(e, { opacity: 0 }, s.end);
    });
  }
  window.__timelines = window.__timelines || {};
  window.__timelines[root.dataset.compositionId] = tl;
}
