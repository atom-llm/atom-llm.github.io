"use strict";
{
  const NS = "http://www.w3.org/2000/svg", $ = id => document.getElementById(id), C = window.Cells, { clamp, mix, ramp, easeO, easeIO, rng, spec, rgb, still } = C;
  const E = (tag, at, up) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (up) up.append(e); return e; };
  const T = (up, x, y, s, at) => { const e = E("text", { x, y, "font-size": 17, ...at }, up); e.textContent = s; return e; };

  /* ---- the rule: a text of up to 44 tokens, windows of 6; which entries last is drawn at random once, as an illustration */
  const W = 6, MAX = 44;
  const M = (() => { const r = rng(7), imp = [], thr = k => [0, .35, .55, .68, .78, .86, .92][Math.min(k, 6)]; for (let i = 0; i < MAX; i++) { let v = r(); if (r() < .13) v = .985; imp.push(v); } return imp.map(v => { let k = 1; while (k < 40 && v > thr(k)) k++; return k >= 40 ? Infinity : k; }); })();
  const gone = (i, p) => p - i >= M[i] * W, checked = p => { const o = []; for (let i = p - W; i >= 0; i -= W) if (p - i <= M[i] * W) o.push(i); return o; };
  const box = $("strip"), pos = $("pos"), play = $("play"), STEP = 1150;
  let N = 0, p = 0, since = 0, last = performance.now(), on = !still, shown = true, g = null;
  function build() {
    const w = box.clientWidth; if (!w) return;
    N = Math.max(20, Math.min(MAX, Math.floor(w / 23))); pos.max = N - 1; p = Math.min(p, N - 1); if (still) p = N - 1;
    const pitch = w / N, cw = pitch * .74, h = Math.max(64, Math.min(150, pitch * 4.6)), top = Math.max(90, w * .2), H = top + h + 66;
    box.textContent = ""; const svg = E("svg", { width: w, height: H, viewBox: `0 0 ${w} ${H}` }, box);
    const mid = i => i * pitch + pitch / 2;
    g = { w, pitch, cw, h, top, mid, band: E("rect", { y: top - 7, height: h + 14, rx: 7, fill: "#9a96f2", opacity: .3 }, svg), arcs: E("g", {}, svg), cells: [], ruler: E("g", {}, svg), now: E("rect", { width: 12, height: 12, y: top - 24, fill: "var(--now)" }, svg) };
    for (let i = 0; i < N; i++) g.cells.push(E("rect", { x: mid(i) - cw / 2, y: top, width: cw, height: h, rx: Math.min(5, cw / 4) }, svg));
    draw();
  }
  function draw() {
    if (!g) return;
    const { pitch, cw, h, top, mid, w } = g, list = checked(p), grow = easeO(ramp(since, 120, 380)), done = since > 520;
    g.cells.forEach((c, i) => {
      const st = i > p ? "next" : p - i < W ? "win" : gone(i, p) && (done || !list.includes(i)) ? "gone" : "kept";
      for (const [k, v] of Object.entries({ fill: st === "win" ? "#9a96f2" : "var(--ink)", "fill-opacity": st === "next" ? .06 : st === "gone" ? 0 : 1, stroke: st === "gone" ? "var(--rule)" : "none", "stroke-width": 1.5 })) c.setAttribute(k, v);
    });
    const lo = Math.max(0, p - W + 1); g.band.setAttribute("x", mid(lo) - pitch / 2); g.band.setAttribute("width", (p - lo + 1) * pitch); g.now.setAttribute("x", mid(p) - 6);
    g.arcs.textContent = ""; g.ruler.textContent = "";
    list.forEach(i => {
      const x0 = mid(p), x1 = mid(i), o = gone(i, p) ? 1 - ramp(since, 560, 260) : 1, y = top - 18, peak = y - (top - 30) * (.36 + 1.5 * (x0 - x1) / w);
      E("path", { d: `M${x0},${y}Q${(x0 + x1) / 2},${peak} ${x1},${y}`, fill: "none", stroke: "var(--now)", "stroke-width": 3.5, pathLength: 1, "stroke-dasharray": `${grow} 1`, opacity: o }, g.arcs);
      E("circle", { cx: x1, cy: y, r: 7.5, fill: done && !gone(i, p) ? "var(--ink)" : "var(--bg)", stroke: "var(--now)", "stroke-width": 2.5, opacity: o * ramp(since, 380, 80) }, g.arcs);
    });
    const ry = top + h + 24, tick = (x, c) => E("line", { x1: x, x2: x, y1: ry - 8, y2: ry + 8, stroke: c, "stroke-width": 2 }, g.ruler);
    if (p >= W) tick(mid(p), "var(--now)");
    for (let k = 1; p - k * W >= 0; k++) {
      const x = mid(p - k * W), hit = list.includes(p - k * W);
      E("line", { x1: x, x2: mid(p - (k - 1) * W), y1: ry, y2: ry, stroke: "var(--rule)", "stroke-width": 2 }, g.ruler); tick(x, hit ? "var(--now)" : "var(--rule)");
      T(g.ruler, x, ry + 32, (k > 1 ? k : "") + "W", { "text-anchor": "middle", "font-weight": hit ? 800 : 400, style: hit ? "fill:var(--ink)" : "" });
    }
    if (document.activeElement !== pos || on) pos.value = p;
  }
  const label = () => { play.textContent = on ? "Pause" : "Play"; };
  function tick(now) {
    const d = now - last; last = now;
    if (shown && g && g.cells.length && box.clientWidth) { if (on || since < STEP) since += Math.min(d, 60); if (on && since >= (p === N - 1 ? 3200 : p < W ? 260 : STEP)) { p = (p + 1) % N; since = 0; } draw(); }
    requestAnimationFrame(tick);
  }
  play.addEventListener("click", () => { on = !on; label(); });
  pos.addEventListener("input", () => { on = false; label(); p = +pos.value; since = 0; draw(); });
  new IntersectionObserver(e => { shown = e.at(-1).isIntersecting; last = performance.now(); }).observe(box);
  new ResizeObserver(build).observe(box); label(); if (still) since = STEP; requestAnimationFrame(tick);

  /* ---- RLVR, as in the film: one prompt is read in three chunks, 16 answers grow from its memory, each gets a reward, the gradient flows back.
     Of a chunk's 12 entries, those held when it is 0, 1, 2, 3 chunks old follow the paper's measured shares (1, .23, .17, .14); right and wrong are an example */
  {
    const RED = "#ff7a70", GREEN = "#50e264", CH = [.15, .36, .7].map(u => rgb(spec(u))), NEW = rgb(spec(.97)), HELD = [12, 3, 2, 2], OK = [1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1], WIDE = 170, LX = 1134, END = LX + 440, X = t => 44 + t * 300;
    const memory = t => HELD.slice(0, t + 1).flatMap((_, j) => Array.from({ length: HELD[t - j] }, (_, i) => [j, i])), cv = $("rlvr-cv");
    C.add(cv, it => {                                           // drawn 1850 units wide
      const k = it.k = it.w / 1850, F = it.F = clamp(15.5 / k, 34, 78), B = it.B = it.h / k - 2.5 * F - 54, v = B / 712, P = it.P = 13.4 * v, p = 2.9 * v, fat = it.fat = Math.min(1.7, v), r = rng(5), lines = it.lines = [], rings = it.rings = [], squares = it.squares = [];
      const line = (x0, y0, x1, y1, c, w, learns) => { const d = new Path2D(), m = (x0 + x1) / 2; d.moveTo(x0, y0); d.bezierCurveTo(m, y0, m, y1, x1, y1); lines.push({ d, c, w, learns }); }, Y = n => B - 14 - n * P, lane = it.lane = a => B - 16 - (15 - a) * 43 * v;
      for (let t = 0; t < 3; t++) {
        const next = new Map(memory(t + 1).slice(0, -12).map((e, n) => [e.join(), n]));
        memory(t).forEach((e, n) => {
          const x = X(t), y = Y(n), c = CH[e[0]], to = next.get(e.join()), out = x + WIDE; line(x, y, out, y, c, 5.4, to !== undefined); if (e[0] === t) squares.push([x, y, 12, c]);
          if (to === undefined) { const end = out + 12 + n * 7 % 10 * 8; line(out, y, end, y, c, 5.4); rings.push([end, y, 6, c]); }
          else if (t < 2) line(out, y, X(t + 1), Y(to), c, 5.4, true);
          else OK.forEach((_, a) => line(out + 60, y, LX, lane(a) - to * p, c, 1.7 * fat, true)), line(out, y, out + 60, y, c, 5.4, true);
        });
      }
      OK.forEach((_, a) => {                                    // an answer drops some of the prompt's entries and writes its own
        const len = 440 * (.62 + .38 * r()), from = memory(3).slice(0, -12);
        from.forEach(([j], n) => { const y = lane(a) - n * p, drop = r() < .38, end = LX + len * (drop ? .2 + .65 * r() : 1); line(LX, y, end, y, CH[j], 2 * fat, true); if (drop) rings.push([end, y, 2.6 * fat, CH[j]]); });
        for (let i = 0; i < 5; i++) { const y = lane(a) - (from.length + i) * p, x = LX + len * i * .16; line(x, y, i < 3 && r() < .5 ? x + len * .3 : LX + len, y, NEW, 2 * fat, true); squares.push([x, y, 5.2 * fat, NEW]); }
      });
    }, (it, now) => {
      const { g, k, F, B, P, fat } = it, LOOP = 8440, t = still ? 7300 : Math.min(7300, now % LOOP * 1.25), at = j => 350 + j * 800, ans = 2500, rew = 4300, dark = getComputedStyle(cv).getPropertyValue("--bg");
      const text = (s, x, y, c, from, align = "center", w = 400) => { g.globalAlpha = ramp(t, from, 300); g.fillStyle = c; g.textAlign = align; g.font = `${w} ${F}px Literata, serif`; g.fillText(s, x, y); }, clip = (x, w, f) => { g.save(); g.beginPath(); g.rect(x, 0, w, 9999); g.clip(); f(); g.restore(); }, rule = (x0, x1, y, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); };
      const strokes = (f, c, more) => { g.lineCap = "round"; for (const l of it.lines) if (f(l)) { g.strokeStyle = c || l.c; g.lineWidth = l.w + more; g.stroke(l.d); } g.lineCap = "butt"; };
      cv.style.opacity = still ? 1 : 1 - ramp(now % LOOP, LOOP - 500, 450); g.clearRect(0, 0, it.w, it.h); g.save(); g.scale(k, k);
      const full = B - 30 * P, small = it.w < 780;              // full memory, against the GPU's
      for (let j = 0; j < 3; j++) { const h = (j + 1) * 12 * P + 12, over = Math.max(0, h - 30 * P); g.globalAlpha = ramp(t, at(j) + 100, 350); g.fillStyle = "#ffffff10"; g.fillRect(X(j) - 12, B - h, WIDE + 24, h); g.fillStyle = "#ff7a7099"; g.fillRect(X(j) - 12, B - h, WIDE + 24, over); g.setLineDash([8, 7]); g.strokeStyle = "#85859c"; g.lineWidth = 3; g.strokeRect(X(j) - 12, B - h, WIDE + 24, h); g.setLineDash([]); }
      g.globalAlpha = 1; rule(24, 854, full, RED, 4); text(small ? "one GPU" : "memory of one GPU", 24, full - 18, RED, -300, "left"); text("full memory", X(1) + 85, B - 24 * P - 34, "#c9c9d8", at(1) + 250); text("out of memory", X(2) + 85, B - 36 * P - 34, RED, at(2) + 250, "center", 800);
      let seen = 30; for (let j = 0; j < 3; j++) seen += easeIO(ramp(t, at(j), 430)) * 198 + (j < 2) * easeIO(ramp(t, at(j) + 430, 370)) * 102;
      seen += easeIO(ramp(t, ans, 650)) * (LX - X(2) - WIDE - 14) + ramp(t, ans + 650, 1100) * 460; g.globalAlpha = 1;
      clip(0, seen, () => {
        for (let j = 0; j < 3; j++) { g.globalAlpha = .18; g.fillStyle = CH[j]; g.fillRect(X(j) - 12, B - 14 - (memory(j).length - .4) * P, WIDE + 24, 12.2 * P); } g.globalAlpha = 1; strokes(() => true, "", 0);
        for (const [x, y, s, c] of it.squares) { g.fillStyle = c; g.fillRect(x - s / 2, y - s / 2, s, s); }
        for (const [x, y, r, c] of it.rings) { g.fillStyle = dark; g.strokeStyle = c; g.lineWidth = r / 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
      });
      const u = easeIO(ramp(t, rew + 700, 1800)), tip = END - u * (END - 44); if (u > 0 && u < 1) clip(tip - 10, 300, () => strokes(l => l.learns, C.GOLD, 3));
      g.globalAlpha = 1; rule(24, 854, B, "#fff", 2.6); const y = B + F * 1.25;
      text(small ? "one prompt" : "one prompt, read in chunks", 429, y, "#c9c9d8", -300); text("16 answers", LX + 220, y, "#c9c9d8", ans + 400); text("reward", 1712, y, "#c9c9d8", rew);
      OK.forEach((good, a) => { const e = easeO(ramp(t, rew + a * 40, 350)); g.save(); g.globalAlpha = e; g.translate(1712, it.lane(a) - 16 * B / 712); g.scale(e * Math.min(1.5, fat), e * Math.min(1.5, fat)); g.fillStyle = good ? GREEN : dark; g.strokeStyle = good ? GREEN : RED; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.stroke(); g.strokeStyle = good ? dark : RED; g.lineWidth = 3.6; g.lineCap = "round"; g.stroke(new Path2D(good ? "M-7.5,.5L-2,7L8,-6" : "M-6-6L6,6M6-6L-6,6")); g.restore(); });
      if (u > 0) { g.globalAlpha = 1; rule(tip + 24, END, y + 34, C.GOLD, 7); g.fillStyle = C.GOLD; g.fill(new Path2D(`M${tip},${y + 34}l30-17v34z`)); text("exact gradient", (44 + END) / 2, y + 34 + F * 1.25, C.GOLD, rew + 700, "center", 800); }
      g.restore();
    });
  }

  /* ---- measured: accuracy after RLVR (mean, standard deviation) against the longest prompt whose training step fits one H200 (the paper's Figure 1, right).
     Each label: where it starts from its point, and its alignment */
  {
    const RUNS = [["Full memory", "163K", 162740, 56.8, .9, "#c4c0ff", 14, -11, "left"], ["DMS", "548K", 548382, 54.3, .1, "#ff8ac4", 16, 34, "left"], ["Text compaction", "961K+", 960666, 49.7, .4, "#7df0b0", 12, 44, "right"], ["RefMem", "479K", 478792, 56, .4, C.GOLD, 18, -30, "left"]];
    C.add($("plot"), null, (it, t) => {
      const { g, w, h } = it, s = w < 600 ? 14 : 18, L = s * 2.2, R = s * 1.6, B = h - s * 4, X = v => L + v / 1e6 * (w - L - R), Y = v => B - (v - 47.6) / 10.6 * (B - s * 2), e = easeO(ramp(t, 400, 1500)), x0 = X(162740), y0 = Y(50.7);
      const text = (m, x, y, c, align = "left", b = 400, k = 1) => { g.fillStyle = c; g.textAlign = align; g.font = `${b} ${s * k}px Literata, serif`; g.fillText(m, x, y); }, line = (xa, ya, xb, yb, c, lw, dash = []) => { g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(dash); g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke(); }, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      g.clearRect(0, 0, w, h); g.lineCap = "butt"; g.lineDashOffset = 0;
      g.fillStyle = "#ffffff24"; g.fillRect(L, Y(57.7), w - L - R, Y(55.9) - Y(57.7));
      for (const v of [50, 52, 54, 56, 58]) { line(L, Y(v), w - R, Y(v), "#6a67e6", 1); text(v, L - 8, Y(v) + s * .35, "#cfccff", "right"); }
      for (const v of w < 600 ? [0, 500, 1000] : [0, 250, 500, 750, 1000]) text(v === 1000 ? "1M" : v ? v + "K" : "0", X(v * 1000), B + s * 1.6, "#cfccff", "center");
      text("accuracy, %", 0, s, "#cfccff"); text(w < 600 ? "longest training prompt on one H200" : "longest training prompt that fits one H200, in tokens", w - R, h - s * .6, "#cfccff", "right");
      for (const [name, len, n, a, sd, c, dx, dy, align] of RUNS) {
        const x = mix(x0, X(n), e), y = mix(y0, Y(a), e), us = name === "RefMem";
        g.lineDashOffset = still ? 0 : -t / 50; line(x0, y0, x, y, c, us ? 5 : 2.5, [10, 8]); g.lineDashOffset = 0; g.globalAlpha = ramp(t, 1500, 400);
        line(x, Y(a - sd), x, Y(a + sd), c, us ? 5 : 3); if (name === "Text compaction") { line(x, y, x + s * 1.2, y, c, 3); line(x + s * .7, y - s * .4, x + s * 1.2, y, c, 3); line(x + s * .7, y + s * .4, x + s * 1.2, y, c, 3); }
        text(name, x + dx, y + dy, c, align, us ? 900 : 700, us ? 1.5 : 1); text(`${a.toFixed(1)}%, ${len}`, x + dx, y + dy + s * 1.2, "#fff", align, us ? 800 : 400); g.globalAlpha = 1;
        dot(x, y, us ? s * .62 : s * .42, c);
      }
      dot(x0, y0, s * .42, "#c4c0ff"); text("before RLVR, 50.7%", L + 8, Y(50) + s * 1.4, "#cfccff");
    });
  }

  /* ---- measured: one real prompt; a tile's grey level in the file says in which of the prompt's 58 chunks the entry was released (58: still held).
     The first chunk is 4,595 tokens, the others 8,192 */
  C.pixels("mw.png", (px, w, h) => {
    const r = rng(21), at = Float32Array.from({ length: w * h }, () => r()), CH = 58, T = 9500;
    C.add($("real"), null, (it, t) => {
      const g = it.g, P = it.w / w, k = still ? CH : ramp(t % T, 300, 5200) * CH, read = Math.max(4595 * k, 4595 + 8192 * (k - 1)) / 471539 * w, fade = still ? 1 : 1 - ramp(t % T, T - 500, 450);
      g.clearRect(0, 0, it.w, it.h);
      for (let x = 0; x < w && x < read; x++) { g.fillStyle = rgb(spec(x / w)); for (let y = 0; y < h; y++) { const n = y * w + x, v = px[4 * n], off = v >= CH ? 0 : clamp((k - v - at[n]) / .8, 0, 1); g.globalAlpha = fade * mix(1, .13, off); g.fillRect(x * P, y * P, P * .84, P * .84); } }
      g.globalAlpha = fade; if (k > 0 && k < CH) { g.fillStyle = C.GOLD; g.fillRect(read * P, 0, Math.max(3, P * .6), it.h); }
      g.globalAlpha = 1;
    });
  });
}
