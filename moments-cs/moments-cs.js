// ─────────────────────────────────────────────────────────────────────────────
// Moments — interactions + motion (TEST COPY)
//
// Signature: the phone in the hero. Tap a distracting app and Moments steps in
// with a breathing pause and a real-world prompt, then one reflective
// question, then a quiet "welcome back". Skipping is allowed and never
// punished. Everything else on the page moves slowly and only once.
// Transforms and opacity only; reduced motion gets the end states.
// ─────────────────────────────────────────────────────────────────────────────

const M_REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const M_FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// ── Keep the page clear of the fixed header (two rows on phones) ──
(function () {
  const head = document.querySelector(".site-header");
  if (!head) return;
  const set = () => document.documentElement.style.setProperty("--hdr", head.offsetHeight + "px");
  set(); window.addEventListener("resize", set);
  if ("ResizeObserver" in window) new ResizeObserver(set).observe(head);
})();

// ── Hero entrance ──
(function () {
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    const h = document.querySelector(".m-hero"); if (h) h.classList.add("m-ready");
  }));
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(go);
  else window.addEventListener("load", go);
})();

// ── The phone ──
(function () {
  const phone = document.getElementById("m-phone");
  if (!phone) return;
  const cap = document.getElementById("m-demo-cap");
  const CAP0 = cap.textContent;
  const $ = s => phone.querySelector(s);

  // clock
  const clock = document.getElementById("m-clock");
  const tick = () => { const d = new Date(); clock.textContent = d.getHours() % 12 || 12; clock.textContent += ":" + String(d.getMinutes()).padStart(2, "0"); };
  tick(); setInterval(tick, 20000);

  // starburst rays (the deck's motif)
  const rays = $(".m-rays");
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, r0 = 16, r1 = k % 2 ? 36 : 47;
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    l.setAttribute("x1", (Math.cos(a) * r0).toFixed(2)); l.setAttribute("y1", (Math.sin(a) * r0).toFixed(2));
    l.setAttribute("x2", (Math.cos(a) * r1).toFixed(2)); l.setAttribute("y2", (Math.sin(a) * r1).toFixed(2));
    rays.appendChild(l);
  }

  const PROMPTS = [
    ["Notice something geometric.", "something geometric"],
    ["Find something circular.", "something circular"],
    ["Find something green.", "something green"],
    ["Where’s the light coming from?", "where the light was coming from"],
    ["Touch a texture near you.", "a texture near you"]
  ];
  let pi = 0, count = 0, breathT = null, noticed = PROMPTS[0][1];

  const screens = { home: $(".m-home"), intercept: $(".m-intercept"), reflect: $(".m-reflect"), done: $(".m-done"), grace: $(".m-grace") };
  let kbd = false;   // only move focus for keyboard users (no stray rings for taps)
  phone.addEventListener("keydown", () => { kbd = true; });
  phone.addEventListener("pointerdown", () => { kbd = false; });
  function go(state, focusSel) {
    phone.dataset.state = state;
    Object.entries(screens).forEach(([k, el]) => {
      const on = k === state || (k === "home" && state === "home");
      el.setAttribute("aria-hidden", on ? "false" : "true");
      if ("inert" in el) el.inert = !on;
    });
    clearInterval(breathT);
    const word = document.getElementById("m-breath-word");
    if (state === "intercept" && !M_REDUCED) {
      let inhale = true; word.textContent = "breathe in";
      breathT = setInterval(() => {
        inhale = !inhale; word.classList.add("is-swap");
        setTimeout(() => { word.textContent = inhale ? "breathe in" : "breathe out"; word.classList.remove("is-swap"); }, 450);
      }, 4000);
    } else if (state === "intercept") word.textContent = "take a breath";
    if (focusSel && kbd) setTimeout(() => { const f = phone.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }, 80);
  }

  phone.querySelectorAll(".m-lure").forEach(btn => btn.addEventListener("click", () => {
    const app = btn.dataset.app;
    $("#m-appname").textContent = app; $(".m-appname2").textContent = app;
    const [p, short] = PROMPTS[pi++ % PROMPTS.length];
    $("#m-prompt").textContent = p; noticed = short;
    cap.textContent = `Moments steps in before ${app} opens.`;
    go("intercept", "#m-noticed");
  }));
  $("#m-noticed").addEventListener("click", () => { cap.textContent = "A quick photo, then one question."; go("reflect", ".m-chip"); });
  $("#m-skip").addEventListener("click", () => { cap.textContent = "Skipping is fine. There’s no streak to break."; go("grace", "#m-again2"); });
  phone.querySelectorAll(".m-chip").forEach(c => c.addEventListener("click", () => {
    count++;
    document.getElementById("m-count").textContent = count;
    $(".m-count span").textContent = count === 1 ? "moment today" : "moments today";
    document.getElementById("m-done-line").textContent = `You noticed ${noticed}, and you’re grateful for ${c.textContent}.`;
    cap.textContent = "No score. Just a record of what you noticed.";
    go("done", "#m-again");
  }));
  const home = () => { cap.textContent = CAP0; go("home", ".m-lure"); };
  $("#m-again").addEventListener("click", home);
  $("#m-again2").addEventListener("click", home);
  go("home");
})();

// ── Personas: tap to turn (hover does it on desktop) ──
document.querySelectorAll(".m-persona").forEach(p => {
  p.addEventListener("click", () => p.classList.toggle("is-open"));
  p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.classList.toggle("is-open"); } });
});

// ── Journey: one merged day, with the dips between stages ──
(function () {
  const root = document.querySelector(".m-journey");
  if (!root) return;
  const S = [
    { name: "Morning", mood: .52, feel: "Rushed, distracted, guilty", thought: "“I should start healthy, but I’m already rushing.”", pain: "Too many digital inputs, no time to breathe.", opp: "Gentle wake-up cues: sound, light, a short gratitude prompt." },
    { name: "Starting work", mood: .32, feel: "Tense, reactive, fragmented", thought: "“I need to focus, but my mind keeps jumping.”", pain: "Context switching and body tension.", opp: "Soft movement or breathing cues between tasks." },
    { name: "Midday focus", mood: .45, feel: "Overstimulated", thought: "“I’m working hard but losing energy.”", pain: "Too much coffee, too little movement.", opp: "Two-minute resets: stretch, sunlight, a short breather." },
    { name: "Afternoon slump", mood: .2, feel: "Drained, unmotivated", thought: "“Just a quick break… I need energy.”", pain: "The reflex scroll, then guilt about the “unproductive” break.", opp: "Swap the scroll for a small sensory pause. This is where Moments lives." },
    { name: "Evening", mood: .6, feel: "Proud but exhausted", thought: "“Did I do enough today?”", pain: "Hard to switch off mentally.", opp: "A closing ritual: an end-of-day reflection or gratitude moment." },
    { name: "Night", mood: .38, feel: "Restless, overstimulated", thought: "“I should rest better.”", pain: "Late-night screens, poor sleep rhythm.", opp: "A digital sunset: reflect before sleep instead of scrolling." }
  ];
  const W = 1000, H = 300, top = 24, span = 230;
  const X = i => (i + .5) / S.length * W;
  const Y = m => top + (1 - m) * span;

  // points: stages plus a dip in every gap between them
  const pts = [[0, Y(S[0].mood)]];
  S.forEach((s, i) => {
    pts.push([X(i), Y(s.mood)]);
    if (i < S.length - 1) pts.push([(X(i) + X(i + 1)) / 2, Y(Math.max(.04, Math.min(s.mood, S[i + 1].mood) - .16))]);
  });
  pts.push([W, Y(S[S.length - 1].mood)]);
  // Catmull-Rom → cubic Bézier
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  root.querySelector(".m-jline").setAttribute("d", d);
  root.querySelector(".m-jarea").setAttribute("d", d + ` L${W},${H} L0,${H} Z`);

  const chart = root.querySelector(".m-jchart"), gaps = root.querySelector(".m-jgaps");
  for (let i = 0; i < S.length - 1; i++) {
    const mx = (X(i) + X(i + 1)) / 2;
    const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    r.setAttribute("x", mx - 34); r.setAttribute("y", 0); r.setAttribute("width", 68); r.setAttribute("height", H);
    gaps.appendChild(r);
    if (i === 2) { const l = document.createElement("span"); l.className = "m-jgap-label"; l.textContent = "the in-between"; l.style.left = (mx / W * 100) + "%"; chart.appendChild(l); }
  }
  const dots = S.map((s, i) => {
    const el = document.createElement("span"); el.className = "m-jdot";
    el.style.left = (X(i) / W * 100) + "%"; el.style.top = (Y(s.mood) / H * 100) + "%";
    chart.appendChild(el); return el;
  });

  const tabs = root.querySelector(".m-jtabs"), panel = document.getElementById("m-jpanel");
  const btns = S.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.role = "tab"; b.id = "m-jt" + i; b.textContent = s.name;
    b.setAttribute("aria-controls", "m-jpanel");
    b.addEventListener("click", () => pick(i));
    tabs.appendChild(b); return b;
  });
  tabs.addEventListener("keydown", e => {
    const i = btns.indexOf(document.activeElement); if (i < 0) return;
    const n = e.key === "ArrowRight" ? (i + 1) % S.length : e.key === "ArrowLeft" ? (i - 1 + S.length) % S.length : -1;
    if (n >= 0) { e.preventDefault(); pick(n); btns[n].focus(); }
  });
  let cur = -1;
  function fill(i) {
    const s = S[i];
    panel.innerHTML = `<div><h4>Thinking</h4><p class="m-jthought">${s.thought}</p><p class="m-jfeel">Feeling: ${s.feel.toLowerCase()}</p></div>
      <div><h4>Pain point</h4><p>${s.pain}</p></div><div><h4>Opportunity</h4><p>${s.opp}</p></div>`;
  }
  function pick(i) {
    if (i === cur) return;
    btns.forEach((b, k) => { b.setAttribute("aria-selected", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; });
    dots.forEach((el, k) => el.classList.toggle("is-on", k === i));
    panel.setAttribute("aria-labelledby", "m-jt" + i);
    if (cur < 0 || M_REDUCED) { fill(i); cur = i; return; }
    cur = i; panel.classList.add("is-swap");
    setTimeout(() => { fill(i); panel.classList.remove("is-swap"); }, 220);
  }
  pick(3);

  // draw the line once, left to right, when it scrolls in
  const svg = root.querySelector(".m-jsvg");
  if (!M_REDUCED && window.gsap) {
    gsap.set(svg, { clipPath: "inset(-10% 100% -10% 0)" });
    gsap.set(dots, { opacity: 0 });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.disconnect();
      gsap.to(svg, { clipPath: "inset(-10% 0% -10% 0)", duration: 1.8, ease: "power2.inOut" });
      gsap.to(dots, { opacity: 1, duration: .4, stagger: .26, delay: .2, ease: "power1.out" });
    }), { threshold: .35 });
    io.observe(chart);
  }
})();

// ── Reveals ──
(function () {
  document.querySelectorAll(".m-ins").forEach(el => el.classList.add("m-reveal"));
  const els = document.querySelectorAll(".m-reveal");
  if (M_REDUCED || !("IntersectionObserver" in window)) { els.forEach(el => el.classList.add("is-in")); return; }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: "0px 0px -8% 0px" });
  els.forEach(el => io.observe(el));
})();

// ── Numbers count up once ──
(function () {
  const nums = document.querySelectorAll("[data-count]");
  if (M_REDUCED || !window.gsap) return;
  nums.forEach(el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || "", o = { v: 0 };
    el.textContent = "0" + suf;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.disconnect();
      gsap.to(o, { v: end, duration: 1.4, ease: "power3.out", onUpdate: () => { el.textContent = Math.round(o.v) + suf; } });
    }), { threshold: .6 });
    io.observe(el);
  });
})();

// ── Iteration screens fan out as you scroll to them; idea chips come together ──
(function () {
  if (!window.gsap) return;
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  const fans = document.querySelectorAll(".m-fan");
  const POS = [{ k: -.66, r: -9, y: 4 }, { k: 0, r: 0, y: -4 }, { k: .66, r: 9, y: 4 }];
  fans.forEach(fan => {
    const imgs = [...fan.querySelectorAll("img")];
    gsap.set(imgs, { xPercent: -50, yPercent: -50 });
    const end = (img, i) => ({ x: () => img.offsetWidth * POS[i].k * (innerWidth < 760 ? .9 : 1), y: () => img.offsetHeight * POS[i].y / 100, rotation: POS[i].r });
    if (M_REDUCED || !window.ScrollTrigger) { imgs.forEach((img, i) => gsap.set(img, end(img, i))); return; }
    // stacked, then they deal out once when the section arrives
    imgs.forEach((img, i) => gsap.set(img, { x: 0, y: 40, rotation: (i - 1) * 2, opacity: i === 1 ? 1 : 0 }));
    let dealt = false;
    ScrollTrigger.create({ trigger: fan, start: "top 72%", once: true, onEnter: () => {
      dealt = true;
      imgs.forEach((img, i) => gsap.to(img, { ...end(img, i), opacity: 1, duration: 1.1, delay: i === 1 ? 0 : .12, ease: "expo.out" }));
    } });
    window.addEventListener("resize", () => { if (dealt) imgs.forEach((img, i) => gsap.set(img, end(img, i))); });
  });

  const eq = document.querySelector(".m-equation");
  if (eq && !M_REDUCED && window.ScrollTrigger) {
    const parts = eq.children;
    gsap.from(parts, { opacity: 0, y: 18, scale: .96, duration: .7, stagger: .14, ease: "power3.out", scrollTrigger: { trigger: eq, start: "top 78%", once: true } });
  }
})();

// ── Shared cursor on a transparent p5 overlay (tracks the live pointer) ──
let mPX = -100, mPY = -100, mInside = false;
let scrollDirection = "";
let mScrollT = null, mLastY = window.scrollY;
window.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; mPX = e.clientX; mPY = e.clientY; mInside = true; }, { passive: true });
document.addEventListener("pointerleave", () => { mInside = false; });
window.addEventListener("blur", () => { mInside = false; });
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (y !== mLastY) scrollDirection = y > mLastY ? "down" : "up";
  mLastY = y; clearTimeout(mScrollT); mScrollT = setTimeout(() => { scrollDirection = ""; }, 220);
}, { passive: true });

function setup() {
  initTheme();
  if (!M_FINE) { noCanvas(); noLoop(); return; }
  createCanvas(windowWidth, windowHeight).parent("m-cursor-layer");
  document.documentElement.classList.add("m-cursor");
}
function windowResized() { if (M_FINE) resizeCanvas(windowWidth, windowHeight); }
function draw() {
  updateThemeBlend();
  clear();
  if (!mInside) return;
  const el = document.elementFromPoint(mPX, mPY);
  const hit = el && el.closest("[data-cursor], .m-lure, .m-pbtn, .m-chip, .m-jtabs button");
  let kind = "";
  if (hit) kind = hit.getAttribute("data-cursor") || "play";
  drawPortfolioCursor(kind, mPX, mPY);
}
