// Runs in the page of the mockup: replays a match, and measures how much of each unit can be seen.
/* global window, fetch, OffscreenCanvas, createImageBitmap, __match, __road, __clock, __hid, __owner, __waiting */
window.__clock = () => __match.runner.state.clock;
// As fast as possible up to a clock. Pictures are only drawn afterwards.
window.__ff = (to) => {
  let n = 0;
  while (__clock() < to && __match.runner.state.result === null && n++ < 40000)
    __match.runner.stepOnce(__match.afterTick);
  return __clock();
};
window.__measure = (k = 1) => {
  const W = 1280,
    H = 720,
    s = __match,
    out = { units: [], things: [] };
  const c = new OffscreenCanvas(W, H),
    g = c.getContext('2d', { willReadFrequently: true });
  const ids = new Map();
  __road.sides.forEach((side, p) => {
    side.pictures.forEach((im) => im.visible && ids.set(im, p));
  });
  const draw = (im) => {
    const f = im.frame,
      src = f.source.image;
    g.clearRect(0, 0, W, H);
    g.save();
    g.translate(im.x, im.y);
    g.rotate(im.rotation);
    {
      const z = ids.has(im) ? k : 1;
      g.scale(im.scaleX * z, im.scaleY * z);
    }
    if (im.flipX) {
      g.translate(f.realWidth * (0.5 - im.originX) * 2, 0);
      g.scale(-1, 1);
    }
    g.drawImage(
      src,
      f.cutX,
      f.cutY,
      f.cutWidth,
      f.cutHeight,
      -im.originX * f.realWidth + f.x,
      -im.originY * f.realHeight + f.y,
      f.cutWidth,
      f.cutHeight,
    );
    g.restore();
    return g.getImageData(0, 0, W, H).data;
  };
  const list = s.children.list
    .filter(
      (o) =>
        (o.type === 'Image' || o.type === 'Sprite') &&
        o.visible &&
        o.alpha > 0.3 &&
        o.frame?.source?.image,
    )
    .map((o, i) => ({ o, i }))
    .sort((a, b) => a.o.depth - b.o.depth || a.i - b.i)
    .map(({ o }) => o);
  const owner = new Int16Array(W * H).fill(-1);
  const us = [];
  for (const o of list) {
    const isU = ids.has(o);
    if (o.displayWidth > 1000 || o.name === 'outline') continue;
    let d;
    try {
      d = draw(o);
    } catch {
      continue;
    }
    let x0 = W,
      x1 = -1,
      y0 = H,
      y1 = -1,
      area = 0;
    const me = us.length;
    for (let y = 0, k = 3, q = 0; y < H; y++)
      for (let x = 0; x < W; x++, k += 4, q++)
        if (d[k] > 100) {
          area++;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
          if (isU) owner[q] = me;
        }
    if (area === 0) continue;
    const r = {
      key: o.texture.key,
      p: ids.get(o),
      x: Math.round(o.x),
      y: Math.round(o.y),
      w: x1 - x0 + 1,
      h: y1 - y0 + 1,
      x0,
      y0,
      area,
      depth: o.depth,
    };
    if (isU) us.push(r);
    else out.things.push(r);
  }
  if (k === 1) window.__owner = owner;
  const seen = new Array(us.length).fill(0);
  for (const o of owner) if (o >= 0) seen[o]++;
  us.forEach((u, i) => {
    u.seen = +(seen[i] / u.area).toFixed(2);
  });
  out.units = us;
  const st = s.runner.state;
  out.clock = st.clock;
  out.n = st.players.map((p) => p.units.length);
  out.others = {};
  for (const o of s.children.list)
    if (o.visible && o.type !== 'Image') out.others[o.type] = (out.others[o.type] ?? 0) + 1;
  return out;
};
// Hides what is drawn for the fight, other than units. Call while the scene stands still.
window.__bare = (on) => {
  const ids = { has: (o) => o.name === 'outline' || __all.has(o) },
    __all = new Set(__road.sides.flatMap((s) => s.pictures));
  if (on) {
    window.__hid = [];
    for (const o of __match.children.list) {
      if (!o.visible || ids.has(o) || o.depth < 0.00001) continue;
      const land =
        o.type === 'Image' &&
        /lodge|plot|castle|site|tree|hut|gatherer|champion/i.test(o.texture.key);
      if (land || o.depth > 0.5) continue;
      o.visible = false;
      __hid.push(o);
    }
  } else for (const o of __hid) o.visible = true;
  return __hid.length;
};
window.__covered = async (a, b) => {
  const px = async (d) => {
    const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + d)).blob());
    const c = new OffscreenCanvas(1280, 720).getContext('2d');
    c.drawImage(im, 0, 0);
    return c.getImageData(0, 0, 1280, 720).data;
  };
  const [p, q] = [await px(a), await px(b)];
  let n = 0,
    all = 0;
  for (let i = 0; i < 1280 * 720; i++)
    if (__owner[i] >= 0) {
      all++;
      const k = i * 4;
      if (
        Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]) >
        60
      )
        n++;
    }
  return n / all;
};
// Whether everything that is on screen now has been painted.
window.__painted = () =>
  __waiting(
    new Set(__match.children.list.flatMap((o) => (o.visible && o.texture ? [o.texture.key] : []))),
  ) === 0;
