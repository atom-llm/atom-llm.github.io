"use strict";
/* The pictures of the site, all made of one thing, a square cell. White: kept. Lilac: the rest. Gold: what is being read now. */
{
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, root = document.documentElement, on = () => root.dataset.c === "on";
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u, ramp = (t, a, d) => clamp((t - a) / d, 0, 1), easeO = t => 1 - (1 - t) ** 3, easeIO = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const WHITE = "#fff", LILAC = "#b9b4ff", MID = "#8a85ee", GOLD = "#ffc91f", COL = ["", WHITE, LILAC, MID, GOLD];
  const all = [];
  function add(cv, build, draw) {                               // a canvas that is drawn only while it can be seen
    const it = { cv, g: cv.getContext("2d"), w: 0, h: 0, t0: 0, seen: false, draw };
    const size = it.size = () => { const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; const k = Math.min(2, devicePixelRatio || 1); it.w = r.width; it.h = r.height; cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); it.g.setTransform(k, 0, 0, k, 0, 0); if (build) build(it); if (still) draw(it, 1e9); };
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver(e => { const v = e.at(-1).isIntersecting; if (v && !it.seen) it.t0 = it.t0 || performance.now(); it.seen = v; }, { rootMargin: "60px" }).observe(cv);
    document.fonts.ready.then(size); all.push(it); return it;
  }
  const loop = now => { for (const it of all) if (it.seen && it.w) it.draw(it, now - it.t0, now); requestAnimationFrame(loop); };
  if (!still) requestAnimationFrame(loop);
  const STOPS = [[92, 60, 255], [30, 144, 255], [0, 208, 196], [80, 226, 100], [255, 216, 50], [255, 138, 40], [255, 62, 92], [255, 84, 200]];
  const spec = u => { const x = clamp(u, 0, .9999) * (STOPS.length - 1), i = Math.floor(x), f = x - i; return STOPS[i].map((a, k) => Math.round(mix(a, STOPS[i + 1][k], f))); }, rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const pixels = (src, f) => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"), w = c.width = img.width, h = c.height = img.height, q = c.getContext("2d"); q.drawImage(img, 0, 0); f(q.getImageData(0, 0, w, h).data, w, h); }; img.src = src; };
  window.Cells = { add, clamp, mix, ramp, easeO, easeIO, rng, spec, rgb, pixels, GOLD, still };

  /* ---- the opening: a field of cells is read once; most are released, the ones that stay spell the name. Compressed, every four cells become one. */
  document.querySelectorAll("canvas.field").forEach(cv => {
    const hero = cv.parentElement, stage = hero.querySelector(".stage"), word = cv.dataset.word;
    let D, S, cols, rows, act, cells, kept, u = +on(), from = u, uT = -1e9;
    addEventListener("compress", e => { from = u; uT = e.detail.quiet || still ? -1e9 : performance.now(); if (still) it.draw(it, 1e9, performance.now()); });
    function raster(it, box) {                                  // how much of each cell the name covers, colour by colour
      const c = document.createElement("canvas"); c.width = it.w; c.height = Math.ceil(act * D); const q = c.getContext("2d", { willReadFrequently: true }), cls = new Uint8Array(cols * act), best = new Float32Array(cols * act).fill(.55);
      const pass = k => {
        const px = q.getImageData(0, 0, c.width, c.height).data, st = Math.max(1, D / 4);
        for (let j = 0; j < act; j++) for (let i = 0; i < cols; i++) { let n = 0, m = 0; for (let y = st / 2; y < D; y += st) for (let x = st / 2; x < D; x += st) { const X = Math.floor(i * D + x), Y = Math.floor(j * D + y); if (X < c.width && Y < c.height) n += px[4 * (Y * c.width + X) + 3] > 127; m++; } if (n / m > best[j * cols + i]) { best[j * cols + i] = n / m; cls[j * cols + i] = k; } }
        q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height);
      };
      if (word === "atom") {
        const svg = document.querySelector(".logo svg"), r = svg.getBoundingClientRect(), k = Math.min(box.w / r.width, box.h / (r.height * .77)), ox = box.x, oy = box.y + box.h / 2 - r.height * k / 2;
        for (const name of ["k", "s1", "s2", "n"]) {
          svg.querySelectorAll("." + name).forEach(e => { const m = e.getCTM(), p = e.tagName === "circle" ? new Path2D(`M${e.r.baseVal.value},0A${e.r.baseVal.value},${e.r.baseVal.value} 0 1 1 ${-e.r.baseVal.value},0A${e.r.baseVal.value},${e.r.baseVal.value} 0 1 1 ${e.r.baseVal.value},0`) : new Path2D(e.getAttribute("d")); q.setTransform(k, 0, 0, k, ox, oy); q.transform(m.a, m.b, m.c, m.d, m.e, m.f); if (name === "n") q.fill(p); else { q.lineWidth = parseFloat(getComputedStyle(e).strokeWidth); q.stroke(p); } });
          pass({ k: 1, s1: 2, s2: 3, n: 4 }[name]);
        }
      } else {
        q.font = "900 16px Literata"; q.letterSpacing = ".7px"; const k = Math.min(box.w / q.measureText(cv.dataset.fit || word).width, box.h / 13.2);      // set small and enlarged: the sturdy cut of the letters
        q.setTransform(k, 0, 0, k, box.x - k * .3, box.y + box.h / 2 + k * 5.8); q.fillText(word, 0, 0); best.fill(.44); pass(1);
      }
      return cls;
    }
    function build(it) {
      D = clamp(Math.round(it.w / 116), 4, 12); S = D * .8; cols = Math.ceil(it.w / D / 2) * 2; rows = Math.ceil(it.h / D);
      const a = stage.getBoundingClientRect(), b = hero.getBoundingClientRect(), cs = getComputedStyle(stage), pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight);
      act = Math.min(rows, Math.ceil((a.bottom - b.top) / D / 2) * 2);
      const cls = raster(it, { x: a.left - b.left + pl, y: a.top - b.top + a.height * .08, w: a.width - pl - pr, h: a.height * .84 }), r = rng(3);
      cells = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cells.push({ i, j, x: i * D, y: j * D, ph: r() * 6.28, sp: .5 + r(), jit: r(), k: j < act ? cls[j * cols + i] : 0 });
      kept = new Map();                                         // the big cell each small one joins: by its colour's majority
      const votes = new Map(); for (const c of cells) if (c.k) { const id = (c.i >> 1) + ":" + (c.j >> 1), v = votes.get(id) || [0, 0, 0, 0, 0]; v[c.k]++; votes.set(id, v); }
      votes.forEach((v, id) => { const n = v.reduce((x, y) => x + y, 0), best = v.indexOf(Math.max(...v)); if (n >= 3) kept.set(id, best); });
    }
    function draw(it, t, now = 0) {
      const g = it.g, e = easeIO(ramp(now - uT, 0, 900)); u = mix(from, +on(), e);
      if (!cells) return;
      g.clearRect(0, 0, it.w, it.h);
      const RUN = 1700, cyc = t > 4200 ? (t - 4200) % 9000 : -1, head = t < RUN + 250 ? ramp(t, 60, RUN) * 1.04 : cyc >= 0 && cyc < 3200 ? cyc / 3000 : -1, B = 2 * D;
      for (const c of cells) {                                  // the field
        const x = c.x / it.w, tw = .05 + .05 * Math.sin(c.ph + t * .0022 * c.sp); let a = still ? .06 : tw;
        if (c.j < act && !still) {
          const inT = 60 + x * RUN / 1.04 + c.jit * 160, outT = inT + 520 + c.jit * 520;
          if (t < outT + 400) { const i = ramp(t, inT, 120), o = easeO(ramp(t, outT, 320)); a = i ? mix(.42, c.k ? 0 : tw, o) * i + tw * (1 - i) : tw; }
          if (cyc >= 0 && head > x) { const age = head - x; if (age < .16 && c.jit > .45) a += (1 - age / .16) * .26; }
        }
        g.fillStyle = LILAC;
        if (u < 1) { g.globalAlpha = a * (1 - u); g.fillRect(c.x + (D - S) / 2, c.y + (D - S) / 2, S, S); }
        if (u > 0 && !(c.i & 1) && !(c.j & 1)) { g.globalAlpha = a * u; g.fillRect(c.x + D * .12, c.y + D * .12, B - D * .24, B - D * .24); }
      }
      for (const c of cells) {                                  // the name
        if (!c.k) continue;
        const id = (c.i >> 1) + ":" + (c.j >> 1), big = kept.get(id), x = c.x / it.w, off = still ? 1 : easeO(ramp(t, 60 + x * RUN / 1.04 + 520 + c.jit * 520, 320)); if (!off) continue;
        const k = u > .5 && big ? big : c.k, s = mix(S * 1.07, B * .9, u);
        g.fillStyle = COL[k]; g.globalAlpha = off * (big ? 1 : 1 - u);
        g.fillRect(mix(c.x + D / 2, (c.i >> 1) * B + D, u) - s / 2, mix(c.y + D / 2, (c.j >> 1) * B + D, u) - s / 2, s, s);
      }
      if (head > 0 && head < 1.03 && !still) { g.globalAlpha = t < RUN + 250 ? 1 : .85; g.fillStyle = GOLD; g.fillRect(Math.round(head * it.w), 0, Math.max(3, D / 3), act * D); }
      g.globalAlpha = 1;
    }
    const it = add(cv, build, draw);
    stage.addEventListener("click", () => { it.t0 = performance.now(); });
  });

  /* ---- counts as squares: one square is one unit, the same for both memories */
  document.querySelectorAll(".waffle").forEach(box => {
    const of = +box.dataset.of || 0; box.setAttribute("aria-hidden", "true");
    [["Full memory", +box.dataset.full, "f"], ["RefMem", +box.dataset.ref, "r"]].forEach(([name, n, c]) => {
      const d = document.createElement("div"), G = document.createElement("div"); d.className = "wf " + c; G.className = "gr";
      for (let k = 0; k < (of || n); k++) { const s = document.createElement("i"); if (k >= n) s.className = "no"; s.style.animationDelay = `${(c === "r" ? 350 : 0) + k * 14}ms`; G.append(s); }
      const l = document.createElement("span"); l.textContent = name; d.append(G, l); box.append(d);
    });
    new IntersectionObserver((e, o) => { if (e.at(-1).isIntersecting) { box.classList.add("in"); o.disconnect(); } }, { threshold: .25 }).observe(box);
  });
}
