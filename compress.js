"use strict";
/* Compression of the page: every text is written twice, whole and in short. The slider's ratio is counted from the page: words left out against words kept.
   Words that the short text shares with the whole one move to it; the others fold into their neighbours. */
{
  const root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)"), $ = id => document.getElementById(id);
  const blocks = [...document.querySelectorAll(".t")], range = $("c"), out = document.querySelector(".scale output"), ends = [...document.querySelectorAll(".scale button")];
  const on = () => root.dataset.c === "on", shown = b => b.querySelector(":scope > .v." + (on() ? "i" : "w"));
  /* every word becomes a span, once */
  const walk = (el, f) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n = []; while (w.nextNode()) n.push(w.currentNode); n.forEach(f); };
  blocks.forEach(b => b.querySelectorAll(":scope > .v").forEach(v => walk(v, n => {
    const f = document.createDocumentFragment();
    n.data.split(/([ \n\t\r]+)/).forEach(s => { if (!s) return; if (/^[ \n\t\r]+$/.test(s)) return f.append(" "); const e = document.createElement("span"); e.className = "wr"; e.textContent = s; f.append(e); });
    n.replaceWith(f);
  })));
  const near = r => r.bottom > -200 && r.top < innerHeight + 200, key = s => s.toLowerCase().replace(/[^\p{L}\p{N}×]/gu, "");
  const take = els => els.map(e => ({ e, r: e.getBoundingClientRect(), s: e.textContent, c: getComputedStyle(e) })).filter(x => near(x.r) && x.r.width);
  const EASE = "cubic-bezier(.5,0,.1,1)", D = 820;
  function match(a, b) {                                        // the longest common run of words, in order
    const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)), pairs = [];
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = key(a[i].s) === key(b[j].s) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    for (let i = 0, j = 0; i < n && j < m;) if (key(a[i].s) === key(b[j].s)) pairs.push([i++, j++]); else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    return pairs;
  }
  const fly = (x, r) => x.e.animate([{ transform: `translate(${r.left - x.r.left}px,${r.top - x.r.top}px) scale(${(r.height / x.r.height).toFixed(3)})`, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], { duration: D, easing: EASE });
  function morph(a, b, ink) {
    const pairs = match(a, b), to = new Map(pairs), hit = new Set(pairs.map(p => p[1]));
    pairs.forEach(([i, j]) => fly(b[j], a[i].r));
    a.forEach((x, i) => {                                       // let go: folds into the nearest piece that stays
      if (to.has(i)) return;
      let d = 1; while (d < a.length && !to.has(i + d) && !to.has(i - d)) d++;
      const j = to.get(i + d) ?? to.get(i - d), t = j !== undefined ? b[j].r : b[0] && b[0].r, g = document.createElement("span");
      g.className = "ghost"; g.textContent = x.s; g.style.cssText = `color:${ink};left:${x.r.left}px;top:${x.r.top}px;font:${x.c.font};letter-spacing:${x.c.letterSpacing};font-variation-settings:${x.c.fontVariationSettings};line-height:${x.r.height}px`;
      document.body.append(g);
      g.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: t ? `translate(${t.left + t.width / 2 - x.r.left}px,${t.top + t.height / 2 - x.r.top}px) scale(.2)` : "scale(.2)" }], { duration: D * .75, easing: EASE, fill: "forwards" }).onfinish = () => g.remove();
    });
    b.forEach((x, j) => { if (!hit.has(j)) x.e.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: D * .6, delay: D * .4, easing: "ease-out", fill: "backwards" }); });
  }
  const set = c => { if (c) root.dataset.c = "on"; else delete root.dataset.c; };
  function go(next, quiet) {
    if (next === on() && !quiet) return;
    document.querySelectorAll(".ghost").forEach(g => g.remove());
    const anim = !quiet && !still.matches, seen = blocks.filter(b => near(b.getBoundingClientRect()));
    /* the block under the bar stays where it is */
    const anchor = blocks.find(b => b.getBoundingClientRect().bottom > 110), y0 = anchor && scrollY > 40 ? anchor.getBoundingClientRect().top : null;
    const pieces = b => { const v = shown(b); return v ? take([...v.querySelectorAll(".wr")]) : []; };
    const before = anim ? seen.map(pieces) : [];
    set(next);
    if (y0 !== null && anchor.getBoundingClientRect().height) scrollBy(0, anchor.getBoundingClientRect().top - y0);
    if (anim) seen.forEach((b, k) => morph(before[k], pieces(b), getComputedStyle(b).color));
    try { sessionStorage.c = next ? "on" : ""; } catch (e) { /* private window */ }                  // the next page opens the same way
    history.replaceState(null, "", (next ? "?compressed" : location.pathname) + location.hash); label();
    dispatchEvent(new CustomEvent("compress", { detail: { quiet } }));
  }
  /* counted from the page itself: the words of both versions, figures left out */
  const size = s => s.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length, main = document.querySelector("main");
  const figs = [...main.querySelectorAll(".fig")], count = () => { figs.forEach(f => { f.style.display = "none"; }); const n = size(main.innerText); figs.forEach(f => { f.style.display = ""; }); return n; };
  let words = [0, 0];
  function measure() { const now = on(); words = [false, true].map(c => { set(c); return count(); }); set(now); label(); }
  function label() {
    if (!words[1]) return;
    const r = words[0] / words[1], ratio = (r < 9.95 ? r.toFixed(1) : Math.round(r)) + "×";
    ends[1].textContent = ratio; out.textContent = `${words[+on()].toLocaleString("en")} words`; range.value = +on(); range.setAttribute("aria-valuetext", on() ? ratio : "1×"); ends.forEach((b, k) => b.setAttribute("aria-pressed", k === +on()));
  }
  range.addEventListener("input", () => { const v = +range.value; go(v > .5); range.value = v; });
  range.addEventListener("change", () => { range.value = +on(); });
  range.addEventListener("keydown", e => { const k = { ArrowRight: 1, ArrowUp: 1, End: 1, ArrowLeft: 0, ArrowDown: 0, Home: 0 }[e.key]; if (k !== undefined) { e.preventDefault(); go(!!k); } });
  ends.forEach((b, k) => b.addEventListener("click", () => go(!!k)));
  let asked = new URLSearchParams(location.search).has("compressed"); try { asked = asked || sessionStorage.c === "on"; } catch (e) { /* private window */ }
  go(asked, true); measure(); document.fonts.ready.then(measure);

  /* gold marks what is being read now: the section under the eye, in the page and in the menu */
  const secs = [...document.querySelectorAll("section.s")], links = [...document.querySelectorAll(".bar nav a")];
  const mark = () => {
    const y = innerHeight * .42; let cur = null; for (const s of secs) if (s.getBoundingClientRect().top < y) cur = s;
    if (cur && scrollY + innerHeight > document.documentElement.scrollHeight - 4) cur = secs[secs.length - 1];
    secs.forEach(s => s.classList.toggle("now", s === cur));
    if (!root.dataset.page) links.forEach(a => a.classList.toggle("now", !!cur && a.getAttribute("href") === "#" + cur.id));
  };
  addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); addEventListener("compress", () => setTimeout(mark, 50)); mark();
}
