// ─────────────────────────────────────────────────────────────────────────────
// This Year in Books — interactions + motion
//
// Signature: the front page drops onto the page and unfolds (CSS, on load).
// Then: the masthead anatomy (numbered pins), the storefront contents list that
// jumps the screen recording to each section and follows along as it plays,
// counters for the "India by the book" figures, and the homepage card colourways.
// ─────────────────────────────────────────────────────────────────────────────

const T_REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const T_FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// ── Keep the page clear of the fixed header (two rows on phones) ──
(function () {
  const head = document.querySelector(".site-header");
  if (!head) return;
  const set = () => document.documentElement.style.setProperty("--hdr", head.offsetHeight + "px");
  set(); window.addEventListener("resize", set);
  if ("ResizeObserver" in window) new ResizeObserver(set).observe(head);
})();

// ── Hero entrance: the paper drops and unfolds ──
(function () {
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    const h = document.querySelector(".t-hero"); if (h) h.classList.add("t-ready");
  }));
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(go);
  else window.addEventListener("load", go);
})();

// ── Masthead anatomy ──
(function () {
  const parts = [
    ["A heavy, all-caps serif", "Set big and black like a broadsheet nameplate. It’s the one loud thing on the page, so everything else can stay quiet."],
    ["Sketched book stacks", "Pen-and-ink books bookend the name, like the ornaments on an old masthead. They tie the newspaper back to what the page is selling."],
    ["A deck line between double rules", "“Celebrating the year end, celebrating you, the readers…” The double rules are pure newspaper; the line puts the readers first."],
    ["The cover shelf", "Real bestselling covers, edge to edge, drifting slowly. The colour on the page comes only from the books."],
    ["The Kindle", "It glides along the shelf and shows each cover it passes. Print and Kindle in one image, which is what the whole campaign is about."]
  ];
  const pins = [...document.querySelectorAll(".t-pin")];
  const copy = document.querySelector(".t-anat-copy");
  const h = document.getElementById("t-anat-h"), p = document.getElementById("t-anat-p");
  const dots = document.querySelector(".t-anat-dots");
  if (!pins.length || !copy) return;
  parts.forEach(() => dots.appendChild(document.createElement("span")));
  let cur = -1, timer = null, user = false;
  function show(i) {
    if (i === cur) return;
    cur = i;
    pins.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
    h.textContent = parts[i][0]; p.textContent = parts[i][1];
    copy.classList.remove("is-swap"); void copy.offsetWidth; copy.classList.add("is-swap");
  }
  pins.forEach((b, i) => b.addEventListener("click", () => { user = true; clearInterval(timer); show(i); }));
  show(0);
  // walk through the parts on its own until someone clicks a pin
  if (!T_REDUCED && "IntersectionObserver" in window) {
    new IntersectionObserver(es => es.forEach(e => {
      clearInterval(timer);
      if (e.isIntersecting && !user) timer = setInterval(() => show((cur + 1) % parts.length), 3600);
    }), { threshold: .5 }).observe(copy.parentElement);
  }
})();

// ── Storefront: contents list ↔ screen recording ──
(function () {
  const secs = [
    ["Top 10 Books of 2022", 0], ["India by the book", 5], ["Top 5 New Releases", 8.5],
    ["Most read on Prime Reading", 12.5], ["Most read on Kindle Unlimited", 15], ["Top 5 Self-Published", 17],
    ["Top 5 Most Wished For", 18.5], ["Trending in Indian languages", 20.5], ["Top 5 Children’s", 23],
    ["Top 5 Gifted", 26.5], ["How the lists were ranked", 29.6]
  ];
  const list = document.querySelector(".t-sections");
  const v = document.getElementById("t-scroll");
  const now = document.getElementById("t-now");
  if (!list || !v) return;
  const btns = secs.map(([name, t], i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button"; b.textContent = name; b.dataset.cursor = "play";
    b.addEventListener("click", () => {
      v.preload = "auto";
      want = t + .05;
      const seek = () => { try { v.currentTime = t + .05; } catch (e) {} v.play().catch(() => {}); };
      if (v.readyState >= 1) seek(); else v.addEventListener("loadedmetadata", seek, { once: true });
      mark(i);
    });
    li.appendChild(b); list.appendChild(li); return b;
  });
  // Some simple servers can't serve part of a file, so the video can't jump.
  // Load it once as a blob when the section comes near; then any jump works.
  let blobbed = false, want = null;
  function blob() {
    if (blobbed || !window.fetch) return; blobbed = true;
    fetch(v.currentSrc || v.src).then(r => r.ok ? r.blob() : null).then(b => {
      if (!b) return;
      const t = want != null ? want : v.currentTime, playing = !v.paused || want != null;
      v.src = URL.createObjectURL(b);
      v.addEventListener("loadedmetadata", () => { try { v.currentTime = t; } catch (e) {} if (playing) v.play().catch(() => {}); }, { once: true });
      want = null;
    }).catch(() => {});
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { if (es[0].isIntersecting) blob(); }, { rootMargin: "600px 0px" }).observe(v);
  else blob();
  let on = -1;
  function mark(i) {
    if (i === on) return;
    on = i;
    btns.forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-current", k === i ? "true" : "false"); });
    if (now) now.textContent = secs[i][0];
    // keep the active chip visible on phones (scroll the strip only, never the page)
    if (getComputedStyle(list).display === "flex") {
      const b = btns[i], l = list;
      const x = b.parentElement.offsetLeft - (l.clientWidth - b.offsetWidth) / 2;
      l.scrollTo({ left: Math.max(0, x), behavior: T_REDUCED ? "auto" : "smooth" });
    }
  }
  mark(0);
  v.addEventListener("timeupdate", () => {
    let i = 0;
    for (let k = 0; k < secs.length; k++) if (v.currentTime + .01 >= secs[k][1]) i = k;
    mark(i);
  });
})();

// ── Counters for the "India by the book" figures ──
(function () {
  const els = document.querySelectorAll("[data-count]");
  if (T_REDUCED || !("IntersectionObserver" in window)) return;
  els.forEach(el => { el.textContent = "0"; });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1300;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(to * ease));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  els.forEach(el => io.observe(el));
})();

// ── Homepage card colourways ──
(function () {
  const img = document.getElementById("t-kiosk-img");
  const chips = document.querySelectorAll(".t-chips button");
  if (!img || !chips.length) return;
  // warm the cache so switching is instant
  chips.forEach(c => { const i = new Image(); i.src = `tyib-cs/img/kiosk-${c.dataset.k}.webp`; });
  chips.forEach(c => c.addEventListener("click", () => {
    chips.forEach(x => x.setAttribute("aria-pressed", String(x === c)));
    const src = `tyib-cs/img/kiosk-${c.dataset.k}.webp`;
    if (T_REDUCED) { img.src = src; return; }
    img.classList.add("is-fading");
    setTimeout(() => { img.src = src; img.classList.remove("is-fading"); }, 160);
  }));
})();

// ── Reveals + play videos only while they're on screen ──
(function () {
  const els = document.querySelectorAll(".t-reveal");
  if (T_REDUCED || !("IntersectionObserver" in window)) els.forEach(el => el.classList.add("is-in"));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: .12, rootMargin: "0px 0px -8% 0px" });
    els.forEach(el => io.observe(el));
  }
  const vids = document.querySelectorAll(".t-main video");
  if (T_REDUCED) { vids.forEach(v => { v.removeAttribute("autoplay"); v.pause(); v.controls = true; }); return; }
  if (!("IntersectionObserver" in window)) return;
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .3 });
  vids.forEach(v => vio.observe(v));
})();

// ── Shared cursor on a transparent p5 overlay (tracks the live pointer) ──
let tPX = -100, tPY = -100, tInside = false;
let scrollDirection = "";
let tScrollT = null, tLastY = window.scrollY;
window.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; tPX = e.clientX; tPY = e.clientY; tInside = true; }, { passive: true });
document.addEventListener("pointerleave", () => { tInside = false; });
window.addEventListener("blur", () => { tInside = false; });
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (y !== tLastY) scrollDirection = y > tLastY ? "down" : "up";
  tLastY = y; clearTimeout(tScrollT); tScrollT = setTimeout(() => { scrollDirection = ""; }, 220);
}, { passive: true });

function setup() {
  initTheme();
  if (!T_FINE) { noCanvas(); noLoop(); return; }
  createCanvas(windowWidth, windowHeight).parent("t-cursor-layer");
  document.documentElement.classList.add("t-cursor");
}
function windowResized() { if (T_FINE) resizeCanvas(windowWidth, windowHeight); }
function draw() {
  updateThemeBlend();
  clear();
  if (!tInside) return;
  const el = document.elementFromPoint(tPX, tPY);
  const hit = el && el.closest("[data-cursor], .t-pin, .t-chips button");
  let kind = "";
  if (hit) kind = hit.getAttribute("data-cursor") || "eye";
  drawPortfolioCursor(kind, tPX, tPY);
}
