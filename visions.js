"use strict";
/* What we study, one picture per area, in full colour: a photo that falls into pieces, the lifetimes of a real memory, a grafted tree, the many futures of one state. */
{
  const C = window.Cells, { clamp, mix, ramp, easeO, easeIO, rng, spec, rgb, still } = C, $ = id => document.getElementById(id);
  const layer = (it, n = "lay") => { const c = it[n] = document.createElement("canvas"), k = it.cv.width / it.w; c.width = it.cv.width; c.height = it.cv.height; const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); return g; };
  const put = (it, c, a = 1) => { it.g.globalAlpha = a; it.g.drawImage(c, 0, 0, it.w, it.h); it.g.globalAlpha = 1; };

  /* ---- a photo falls into pieces: neighbours of similar colour join, two at a time (Ward's criterion), so detail stays fine and plain ground becomes one piece */
  {
    const cv = $("v-pieces"), GW = 192, GH = 109, N = GW * GH, img = new Image(), out = $("n-pieces"); let order = null, levels = null, base = null, mx = -9, my = -9, hot = 0;
    const LV = 30, KMIN = 200, count = l => Math.round(N * (KMIN / N) ** (l / (LV - 1)));
    function grow() {
      const c = document.createElement("canvas"); c.width = GW; c.height = GH; const q = c.getContext("2d", { willReadFrequently: true }); q.imageSmoothingQuality = "high"; q.drawImage(img, 0, 0, GW, GH); const px = q.getImageData(0, 0, GW, GH).data;
      const par = new Int32Array(2 * N).fill(-1), sz = new Float64Array(2 * N), S = [0, 1, 2].map(() => new Float64Array(2 * N)), nb = new Array(2 * N), alive = new Uint8Array(2 * N);
      base = new Float32Array(3 * N);
      for (let i = 0; i < N; i++) { sz[i] = 1; alive[i] = 1; for (let k = 0; k < 3; k++) { base[3 * i + k] = px[4 * i + k]; S[k][i] = 25 * Math.sqrt(px[4 * i + k] / 255) * 4; } nb[i] = new Set(); }
      const heap = [], less = (a, b) => a[0] < b[0], push = e => { let i = heap.push(e) - 1; while (i) { const p = i - 1 >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
      const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && less(heap[a], heap[m])) m = a; if (b < heap.length && less(heap[b], heap[m])) m = b; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return r; };
      const cost = (a, b) => { let d = 0; for (let k = 0; k < 3; k++) { const x = S[k][a] / sz[a] - S[k][b] / sz[b]; d += x * x; } return d * sz[a] * sz[b] / (sz[a] + sz[b]) + .02 * Math.min(sz[a], sz[b]); };
      const join = (a, b) => { nb[a].add(b); nb[b].add(a); push([cost(a, b), a, b]); };
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (x + 1 < GW) join(i, i + 1); if (y + 1 < GH) join(i, i + GW); }
      let n = N, next = N, lv = 1; const lab = new Int32Array(N).map((_, i) => i), find = i => { while (par[i] >= 0) { if (par[par[i]] >= 0) par[i] = par[par[i]]; i = par[i]; } return i; };
      levels = [{ lab: Int32Array.from(lab), col: Float32Array.from(base) }];
      while (lv < LV) {
        while (n > count(lv)) { const [, a, b] = pop(); if (!alive[a] || !alive[b]) continue; const m = next++; alive[a] = alive[b] = 0; alive[m] = 1; par[a] = par[b] = m; sz[m] = sz[a] + sz[b]; for (let k = 0; k < 3; k++) S[k][m] = S[k][a] + S[k][b]; nb[m] = new Set(); for (const o of [a, b]) { for (const z of nb[o]) if (alive[z]) { nb[z].delete(o); if (!nb[m].has(z)) join(m, z); } nb[o] = null; } n--; }
        const L = new Int32Array(N), sum = new Map(), col = new Float32Array(3 * N); for (let i = 0; i < N; i++) { const r = L[i] = find(i); let s = sum.get(r); if (!s) sum.set(r, s = [0, 0, 0, 0]); for (let k = 0; k < 3; k++) s[k] += base[3 * i + k]; s[3]++; }
        for (let i = 0; i < N; i++) { const s = sum.get(L[i]); for (let k = 0; k < 3; k++) col[3 * i + k] = s[k] / s[3]; }
        levels.push({ lab: L, col }); lv++;
      }
    }
    const small = document.createElement("canvas"); small.width = GW; small.height = GH; const sq = small.getContext("2d"), id = sq.createImageData(GW, GH), at = new Float32Array(N);
    function draw(it, t) {
      const g = it.g; if (!levels) { if (img.complete && img.naturalWidth) { const z = Math.max(it.w / GW, it.h / GH); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(img, (it.w - GW * z) / 2, (it.h - GH * z) / 2, GW * z, GH * z); } return; }
      const T = 14800, q = still ? 8000 : t % T, deep = q < 800 ? 0 : q < 6800 ? 1 - (1 - (q - 800) / 6000) ** 2 : q < 10800 ? 1 : 1 - easeIO(ramp(q, 10800, 2500)), s = Math.max(it.w / GW, it.h / GH), ox = (it.w - GW * s) / 2, oy = (it.h - GH * s) * .5;
      hot = mix(hot, mx > -1 ? 1 : 0, .06); const cx = (mx - ox) / s, cy = (my - oy) / s;
      for (let i = 0; i < N; i++) { const x = i % GW - cx, y = (i / GW | 0) - cy, f = hot > .01 ? Math.exp(-(x * x + y * y) / 300) * hot : 0; at[i] = deep * (LV - 1) * (1 - f); }
      for (let i = 0; i < N; i++) { const l = at[i], a = Math.floor(l), b = Math.min(LV - 1, a + 1), f = l - a, A = levels[a].col, B = levels[b].col; for (let k = 0; k < 3; k++) id.data[4 * i + k] = clamp((mix(A[3 * i + k], B[3 * i + k], f) - 118) * 1.1 + 124, 0, 255); id.data[4 * i + 3] = 255; }
      sq.putImageData(id, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(small, ox, oy, GW * s, GH * s);
      const clear = 1 - easeIO(ramp(deep, .12, .5)); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; if (clear > 0) { g.globalAlpha = clear; g.drawImage(img, ox, oy, GW * s, GH * s); g.globalAlpha = 1; }
      if (hot > .01 && clear < 1) {                             // where you point, the photo
        const L = it.lens || (it.lens = document.createElement("canvas")), q2 = L.getContext("2d"), rad = 17 * s, d = Math.ceil(2 * rad), k = it.cv.width / it.w; if (L.width !== Math.ceil(d * k)) L.width = L.height = Math.ceil(d * k); q2.setTransform(k, 0, 0, k, 0, 0); q2.globalCompositeOperation = "source-over"; q2.clearRect(0, 0, d, d); q2.drawImage(img, ox - mx + rad, oy - my + rad, GW * s, GH * s);
        const gr = q2.createRadialGradient(rad, rad, rad * .35, rad, rad, rad); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); q2.globalCompositeOperation = "destination-in"; q2.fillStyle = gr; q2.fillRect(0, 0, d, d); g.globalAlpha = hot; g.drawImage(L, mx - rad, my - rad, d, d); g.globalAlpha = 1;
      }
      const e = ramp(deep, .18, .3); if (e > 0) {                // the edges of the pieces
        const R = i => levels[Math.min(LV - 1, Math.round(at[i]))].lab[i]; g.fillStyle = "#000"; g.globalAlpha = .62 * e; const w = Math.max(1, s * .15);
        for (let y = 0; y < GH; y++) { const Y = oy + y * s; if (Y > it.h || Y + s < 0) continue; for (let x = 0; x < GW; x++) { const i = y * GW + x, r = R(i); if (at[i] < 6 || hot > .2 && (x - cx) ** 2 + (y - cy) ** 2 < 210) continue; if (x + 1 < GW && R(i + 1) !== r) g.fillRect(ox + (x + 1) * s - w / 2, Y, w, s); if (y + 1 < GH && R(i + GW) !== r) g.fillRect(ox + x * s, Y + s - w / 2, s, w); } }
        g.globalAlpha = 1;
      }
      const k = deep < .02 ? N : count(Math.round(deep * (LV - 1))), txt = k.toLocaleString("en") + " pieces"; if (out.textContent !== txt) out.textContent = txt;
    }
    const it = C.add(cv, null, draw); cv.parentElement.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }); cv.parentElement.addEventListener("pointerleave", () => { mx = my = -9; });
    img.onload = () => setTimeout(() => { grow(); if (still && it.w) draw(it, 0); }, 60); img.src = "assets/flower.jpg";
  }

  /* ---- store and access on one sequence, a real memory (the data of the RefMem page). One arc per stored entry, from when it was read to when it was dropped;
     the row below darkens where little is held. The arcs still held reach to where the model is reading, and the few that light up are read now (illustrative) */
  {
    const hash = (t, i) => { let s = Math.imul(t + 1, 374761393) ^ Math.imul(i + 1, 668265263); s = Math.imul(s ^ s >>> 13, 1274126177); return ((s ^ s >>> 16) >>> 0) / 4294967296; };
    const cv = $("v-memory"), cap = cv.parentElement.querySelector(".cap"), CH = 58; let A = null, E = null, w = 0, h = 0, kept = null;
    const T = 13500, RUN = 8600, place = it => { const top = cap.offsetTop || it.h * .7; it.bar = clamp(it.h * .04, 18, 34); it.memY = Math.min(top - it.bar - 24, it.h * .8); it.base = it.memY; };
    const it = C.add(cv, it => { it.done = 0; it.last = undefined; place(it); }, (it, t) => {
      if (!A) return; const g = it.g, q = still ? RUN + 500 : t % T, W = it.w, X = u => W * (.02 + .96 * u), head = ramp(q, 200, RUN) * 1.0001, fresh = it.last === undefined || it.last > q; if (fresh) { it.done = 0; place(it); kept.fill(1); } it.last = q;
      const { base, memY, bar } = it, tall = clamp(base * .93 / (W * .48), 1.02, 2), arc = (c, a, x1) => { const x0 = X(a.b), r = (x1 - x0) / 2; c.beginPath(); c.ellipse(x0 + r, base - 3, r, Math.min(base * .95, r * tall) * a.j, 0, Math.PI, 2 * Math.PI); c.stroke(); };
      while (it.done < A.length && !A[it.done].keep && A[it.done].e <= head) it.done++;     // dropped: its arc is gone
      const fade = still ? 1 : 1 - ramp(q, T - 900, 850); g.clearRect(0, 0, W, it.h);
      g.globalCompositeOperation = "lighter"; g.lineWidth = 1.1;  // the entries held now reach to where the model is reading
      const step = Math.floor(Math.min(q, 200 + RUN) / 220), lit = [];   // the reads stop changing once the last token is read
      for (let i = it.done; i < A.length; i++) { const a = A[i]; if (a.b >= head) continue; if (hash(step, i) < .06) { lit.push(a); continue; } g.strokeStyle = rgb(a.c, .14 * fade); arc(g, a, X(head)); }
      g.lineWidth = 1.8; for (const a of lit) { g.strokeStyle = rgb(a.c, .95 * fade); arc(g, a, X(head)); }
      g.globalCompositeOperation = "source-over";
      let sum = 0; for (let x = 0; x < w; x++) { const f = clamp(head * w - x, 0, 1); if (!f) break; let n = 0; const e = E[x]; for (let y = 0; y < h; y++) n += e[y] > head; kept[x] = still || fresh ? n / h : mix(kept[x], n / h, .22); sum += kept[x] * f; }
      const pw = W * .96 / w, y0 = base + 2;
      for (let x = 0; x < w; x++) { const f = clamp(head * w - x, 0, 1); if (!f) break; g.fillStyle = rgb(spec(x / w), fade); g.fillRect(X(x / w), y0, Math.max(.6, pw * f - 1), bar * kept[x]); }
      g.globalAlpha = fade; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.shadowColor = "#000"; g.shadowBlur = 10;
      if (head > .012) { g.font = `700 ${W < 600 ? 17 : 20}px Literata, serif`; g.fillText(`${(100 * sum / (head * w)).toFixed(0)}% held`, Math.min(X(head) + 14, W - (W < 600 ? 110 : 130)), y0 - bar * .9); }
      g.font = `400 ${W < 600 ? 13 : 15}px Literata, serif`; g.fillStyle = "rgba(255,255,255,.6)"; g.fillText("Bright arcs: read at this step (illustrative)", X(0), clamp(it.h * .06, 24, 56)); g.shadowBlur = 0; g.globalAlpha = 1;
    });
    C.pixels("blog/refmem/mw.png", (px, pw, ph) => {
      const r = rng(8); w = pw; h = ph; A = []; E = []; kept = new Float32Array(w);
      for (let x = 0; x < w; x++) E.push(new Float32Array(h));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = px[4 * (y * w + x)], b = (x + r()) / w, keep = v >= CH, e = keep ? 1 : Math.min(1, (v + r()) / CH); E[x][y] = keep ? 9 : Math.max(e, b); if (y % 2 || e - b < .004) continue; A.push({ b, e, keep, c: spec(b), j: .82 + .18 * r() }); }
      A.sort((a, b) => a.e - b.e); it.size();
    });
  }

  /* ---- one trunk, left as it is; small grafts (gold), and every limb flowers in its own colour, dot by dot */
  {
    const cv = $("v-graft"), HUES = [[255, 236, 240], [255, 110, 160], [255, 70, 60], [255, 150, 40], [255, 214, 60], [120, 226, 90], [40, 214, 190], [60, 160, 255], [130, 100, 255], [226, 90, 255]];
    const it = C.add(cv, it => {
      const g = layer(it, "wood"), r = rng(41), W = it.w, H = it.h, gy = H * .7, U = Math.min(H * .9, W * .5), cx = W * .5, dots = [], grafts = []; it.fg = layer(it, "flow"); it.n = 0; it.petals = []; it.lq = undefined; g.lineCap = "round";
      const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += r(); return (s - 2) / 1.15; };
      const wood = [], seg = (...a) => wood.push(a), paint = (x0, y0, x1, y1, w) => { const k = 52 + 22 * r(); g.strokeStyle = rgb([k * 1.5, k * 1.02, k * 1.14].map(Math.round)); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); if (w > 4) { g.strokeStyle = `rgba(255,190,200,${.1 + .08 * r()})`; g.lineWidth = w * .18; g.beginPath(); g.moveTo(x0 - w * .25, y0); g.lineTo(x1 - w * .23, y1); g.stroke(); } };
      const puff = (x, y, c, R, o) => { const m = Math.round(26 + 26 * r()); for (let k = 0; k < m; k++) { const dx = gauss() * R, dy = gauss() * R * .8; if (y + dy > gy - U * .03) continue; const lit = clamp(.8 - (dx * .5 + dy) / R * .26 + (r() - .5) * .34, .4, 1.2); dots.push({ x: x + dx, y: y + dy, s: U * mix(.0018, .0052, r() ** 2) + .5, c: c.map(v => Math.round(clamp(v * Math.min(1, lit) + (lit > .95 ? (lit - .95) * 300 : 0), 0, 255))), o: o + r() * .22 }); } };
      const limb = (x, y, a, len, w, d, hue, o) => {
        const n = 7; let px = x, py = y, aa = a; for (let i = 0; i < n; i++) { aa += (r() - .5) * .2; const nx = px + Math.cos(aa) * len / n, ny = py + Math.sin(aa) * len / n; seg(px, py, nx, ny, w * mix(1, .7, i / n)); px = nx; py = ny; if (hue && d >= 2 && i > 1 && (d > 2 ? i % 2 : 1)) puff(px, py, hue, U * (d > 2 ? .028 : .04), o); }
        if (d >= 5) { puff(px, py, hue, U * .034, o); return; }
        const kids = d === 0 ? 6 : d === 1 ? 3 : 2 + (r() < .5);
        for (let i = 0; i < kids; i++) {
          const sp = d === 0 ? mix(-1.28, 1.28, i / (kids - 1)) + (r() - .5) * .1 : (i - (kids - 1) / 2) * mix(.52, .74, r()) + (r() - .5) * .22; let na = aa + sp; na = clamp(na, .16 - Math.PI, -.16);
          const c = d === 0 ? null : d === 1 ? HUES[Math.floor(clamp((px - cx) / (U * .62) * .5 + .5 + (i - 1) * .06, 0, .999) * HUES.length)] : hue, l2 = len * (d === 0 ? mix(1.25, 1.02, Math.abs(sp) / 1.28 < .4 ? 1 : 0) : mix(.64, .82, r()));
          if (d === 1) grafts.push({ x: px, y: py, w: w * .6, a: na }); limb(px, py, na, l2, w * (d === 0 ? .5 : .6), d + 1, c, d === 1 ? r() * .4 : o);
        }
      };
      limb(cx, gy + U * .05, -Math.PI / 2, U * .2, U * .07, 0, null, 0);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9; for (const b of dots) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); y0 = Math.min(y0, b.y); } const yb = gy + U * .05, kh = H * (W < 600 ? .58 : .68) / (yb - y0), kx = Math.min(W * .94 / (x1 - x0), kh * 1.22), k = Math.min(kh, kx * 1.7), fx = x => W / 2 + (x - (x0 + x1) / 2) * kx, fy = y => H * (W < 600 ? .66 : .74) + (y - yb) * k;
      wood.forEach(a => paint(fx(a[0]), fy(a[1]), fx(a[2]), fy(a[3]), a[4] * k)); for (const b of dots) { b.x = fx(b.x); b.y = fy(b.y); b.s = Math.max(.8, b.s * k); } for (const b of grafts) { b.x = fx(b.x); b.y = fy(b.y); b.w *= k; }
      it.dots = dots.sort((a, b) => a.o - b.o); it.grafts = grafts.sort((a, b) => a.x - b.x); it.gy = H * .7; it.U = U;
    }, (it, t) => {
      const g = it.g, T = 22000, q = still ? 13000 : t % T, f = it.fg, n = Math.floor(it.dots.length * easeIO(ramp(q, 2200, 8000))); if (it.lq === undefined || it.lq > q) { f.clearRect(0, 0, it.w, it.h); it.n = 0; it.petals = []; } it.lq = q;
      for (; it.n < n; it.n++) { const b = it.dots[it.n]; f.fillStyle = rgb(b.c); f.beginPath(); f.arc(b.x, b.y, b.s, 0, 6.29); f.fill(); if (it.n % 170 === 0 && it.petals.length < 150) it.petals.push({ ...b, t: t + 4000 * Math.random(), a: Math.random() * 6.28, l: Math.random() }); }
      g.clearRect(0, 0, it.w, it.h); const fade = still ? 1 : ramp(q, 0, 700) * (1 - ramp(q, T - 1200, 1100)); put(it, it.wood, fade);
      it.grafts.forEach((b, i) => { const e = easeO(ramp(ramp(q, 800, 1300) * it.grafts.length, i, 3)); if (!e) return; g.save(); g.globalAlpha = fade * e; g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = "#ffc91f"; g.fillRect(b.w * .1, -b.w * .62, Math.max(3, b.w * .55), b.w * 1.24); g.restore(); });
      put(it, it.flow, fade);
      if (!still) for (const b of it.petals) { const s = (t - b.t) / 1000; if (s < 0) continue; const x = b.x + Math.sin(s * .9 + b.a) * 24 + s * 12, y = b.y + s * (18 + 16 * b.l); if (y > it.gy + it.U * .08) { b.t = t + 3000 * Math.random(); continue; } g.globalAlpha = fade * ramp(s, 0, .6); g.fillStyle = rgb(b.c); g.beginPath(); g.arc(x, y, b.s * 1.1, 0, 6.29); g.fill(); }
      g.globalAlpha = 1;
    });
  }

  /* ---- the Lorenz equations from almost the same state many times: while the paths agree their colours add up to white, then they part */
  {
    const cv = $("v-future"), M = 84, K = 210, DT = .005, P = new Float64Array(3 * M); let A, V, head, len, acc;
    const reset = () => { for (let i = 0; i < M; i++) { const u = i / (M - 1) - .5; P[3 * i] = -9.2 + u * .3; P[3 * i + 1] = -13.2; P[3 * i + 2] = 20.4; } A = new Float32Array(M * K); V = new Float32Array(M * K); head = 0; len = 0; acc = 0; };
    const f = (a, b, c) => [10 * (b - a), a * (28 - c) - b, a * b - 8 / 3 * c];
    const step = i => { const x = P[i], y = P[i + 1], z = P[i + 2], k1 = f(x, y, z), k2 = f(x + k1[0] * DT / 2, y + k1[1] * DT / 2, z + k1[2] * DT / 2), k3 = f(x + k2[0] * DT / 2, y + k2[1] * DT / 2, z + k2[2] * DT / 2), k4 = f(x + k3[0] * DT, y + k3[1] * DT, z + k3[2] * DT); for (let k = 0; k < 3; k++) P[i + k] += DT / 6 * (k1[k] + 2 * k2[k] + 2 * k3[k] + k4[k]); };
    const tick = () => { for (let i = 0; i < M; i++) { step(3 * i); A[i * K + head] = P[3 * i] * .9 + P[3 * i + 1] * .3; V[i * K + head] = P[3 * i + 2]; } head = (head + 1) % K; len = Math.min(K, len + 1); };
    C.add(cv, () => { if (!A) reset(); }, (it, t) => {
      const g = it.g, T = 26000, q = still ? 20000 : t % T; if (it.lq === undefined || it.lq > q) { reset(); if (still) for (let k = 0; k < 3300; k++) tick(); it.lq = q; } acc += Math.min(60, q - it.lq) / 1000 * 1.15 / DT; it.lq = q; for (; acc >= 1; acc--) tick();
      const nar = it.w < 600, sy = it.h * (nar ? .52 : .66) / 44, sx = Math.min(it.w / 56, sy * 2.2), X = v => it.w / 2 + v * sx, Y = v => it.h * (nar ? .6 : .72) - (v - 4) * sy, fade = still ? 1 : 1 - ramp(q, T - 1300, 1200);
      g.clearRect(0, 0, it.w, it.h); g.globalCompositeOperation = "lighter"; g.lineJoin = g.lineCap = "round"; const PARTS = 5, L = len - 1;
      for (let i = 0; i < M; i++) { const c = spec(i / (M - 1)); for (let p = 0; p < PARTS; p++) { const a = Math.floor(L * p / PARTS), b = Math.floor(L * (p + 1) / PARTS); if (b <= a) continue; g.strokeStyle = rgb(c, fade * mix(.1, .8, ((p + 1) / PARTS) ** 1.5)); g.lineWidth = mix(1.2, 3, (p + 1) / PARTS); g.beginPath(); for (let k = a; k <= b; k++) { const j = i * K + (head - len + k + 2 * K) % K; k === a ? g.moveTo(X(A[j]), Y(V[j])) : g.lineTo(X(A[j]), Y(V[j])); } g.stroke(); }
        const j = i * K + (head - 1 + K) % K; g.fillStyle = rgb(c, fade); g.beginPath(); g.arc(X(A[j]), Y(V[j]), 3.4, 0, 6.29); g.fill(); }
      g.globalCompositeOperation = "source-over";
    });
  }

  /* ---- the same GPU, one training step: with full memory it fills at 163K tokens; RefMem lets go of old entries (the data of its page) and reads on to 479K */
  {
    const cv = $("v-race"), CH = 58, WALL = 162740 / 478792; let D = null, w0 = 0, h0 = 0, at = null;
    const it = C.add(cv, null, (it, t) => {
      if (!D) return; const g = it.g, T = 12500, q = still ? 8600 : t % T, nar = it.w < 620, cols = nar ? 72 : 144, P = it.w / cols, R = Math.max(4, Math.floor((it.h - (nar ? 104 : 108)) / 2 / P)), S = P * .84, wall = Math.round(WALL * cols), head = ramp(q, 300, 7600) * cols, fade = still ? 1 : 1 - ramp(q, T - 800, 750), y2 = R * P + (nar ? 50 : 46), full = head >= wall;
      g.clearRect(0, 0, it.w, it.h); g.globalAlpha = fade;
      for (let x = 0; x < cols && x < head; x++) { const c = spec(x / cols), X = Math.floor(x / cols * w0); g.fillStyle = rgb(c);
        if (x < wall) { g.globalAlpha = fade; for (let y = 0; y < R; y++) g.fillRect(x * P, y * P, S, S); }
        for (let y = 0; y < R; y++) { const n = (y * 3 % h0) * w0 + X, v = D[4 * n], off = v >= CH ? 0 : clamp((head / cols * CH - (v + at[n])) / .8, 0, 1); g.globalAlpha = fade * mix(1, .14, off); g.fillRect(x * P, y2 + y * P, S, S); } }
      g.globalAlpha = fade; g.fillStyle = C.GOLD; if (full) g.fillRect(wall * P, -2, 5, R * P); else if (head > 0) g.fillRect(head * P, 0, 3, R * P - P + S); if (head > 0 && head < cols) g.fillRect(head * P, y2, 3, R * P - P + S);
      const big = nar ? 27 : clamp(it.w * .036, 34, 52), sm = nar ? 16 : 20, name = (x, y, n, v, al) => { g.textAlign = al; g.fillStyle = "#fff"; g.font = `900 ${big}px Literata, serif`; g.fillText(v, x, y); const vw = g.measureText(v).width; g.font = `500 ${sm}px Literata, serif`; g.fillText(n, al === "left" ? x + vw + 14 : x - vw - 14, y); };
      if (full) name(wall * P + (nar ? 14 : 24), R * P / 2 + big * .34, nar ? "full memory" : "full memory, and the GPU is full", "163K", "left"); g.globalAlpha = fade * (head >= cols ? 1 : .0); name(it.w, y2 + R * P + big * .95, "RefMem, on the same GPU", "479K", "right");
      g.globalAlpha = 1;
    });
    C.pixels("blog/refmem/mw.png", (px, w, h) => { const r = rng(21); D = px; w0 = w; h0 = h; at = Float32Array.from({ length: w * h }, () => r()); it.size(); });
  }
}
