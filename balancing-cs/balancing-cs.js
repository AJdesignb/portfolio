// ─────────────────────────────────────────────────────────────────────────────
// Balancing Connections — interactions + motion (TEST COPY)
//
// Signature: the swing. Tap seats to sit down. It tips toward whoever is
// sitting, wobbles while it's incomplete, and only levels out when all three
// seats are taken; then the screen lights up with an icebreaker.
// Supporting motion borrows from the deck: stickers get "slapped" on, the two
// prompt decks fan out, the pressures tip toward the design. Transforms only;
// nothing moves for people who ask for reduced motion.
// ─────────────────────────────────────────────────────────────────────────────

const B_REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const B_FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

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
    const h = document.querySelector(".b-hero-block"); if (h) h.classList.add("b-ready");
  }));
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(go);
  else window.addEventListener("load", go);
})();

// ── The swing ──
(function () {
  const wrap = document.getElementById("b-swing");
  if (!wrap) return;
  const tilt = document.getElementById("b-tilt");
  const hint = document.getElementById("b-hint");
  const qEl = document.getElementById("b-q");
  const next = document.getElementById("b-next");
  const seats = Array.from(wrap.querySelectorAll(".seat"));
  const on = [false, false, false];

  // Her icebreaker prompts, from the project.
  const QS = [
    "What do you miss most about home (besides family)?",
    "If animals could talk, which one would be the sassiest?",
    "If you could teach me one phrase from your language, what would it be?",
    "What’s the strangest food combination you secretly love?",
    "Which spot on campus makes you feel most relaxed?",
    "If you could swap lives with a cartoon character for a day, who would it be?",
    "What’s one thing you were nervous about before coming here, and how did it turn out?",
    "If your life had a laugh track, when would it have played today?",
    "What’s a hobby you’ve discovered or tried since coming here?",
    "What’s one thing you wish more people understood about your culture?"
  ];
  let qi = 0;

  // Wrap a question into centred SVG lines inside the screen.
  function setQ(text) {
    const words = text.split(" "), lines = [];
    let line = "";
    words.forEach(w => {
      if ((line + " " + w).trim().length > 26 && line) { lines.push(line); line = w; }
      else line = (line + " " + w).trim();
    });
    if (line) lines.push(line);
    const lh = 24, top = 135 - ((lines.length - 1) * lh) / 2 + 7;
    qEl.textContent = "";
    lines.forEach((l, k) => {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
      t.setAttribute("x", "280"); t.setAttribute("y", String(top + k * lh)); t.textContent = l;
      qEl.appendChild(t);
    });
  }
  setQ(QS[0]);

  // Pivot = centre of the ring. Seat 1 is left, seat 2 right, seat 3 in front.
  const PIVOT = "280px 392px";
  if (window.gsap) gsap.set(tilt, { svgOrigin: "280 392" });
  else { tilt.style.transformOrigin = PIVOT; tilt.style.transformBox = "view-box"; }
  let wobble = null;

  // Once balanced, the three take turns talking (bubble, nod, hand gestures).
  let talkTimer = null, speaker = 0;
  function talk(onOff) {
    clearInterval(talkTimer); talkTimer = null;
    seats.forEach(s => s.classList.remove("talking"));
    if (!onOff) return;
    if (B_REDUCED) { seats.forEach(s => s.classList.add("talking")); return; }   // still bubbles, no motion
    const order = [0, 1, 2];
    const step = () => {
      seats.forEach(s => s.classList.remove("talking"));
      seats[order[speaker % 3]].classList.add("talking");
      speaker++;
    };
    setTimeout(() => { if (wrap.classList.contains("is-balanced")) { step(); talkTimer = setInterval(step, 1800); } }, 900);
  }

  function targetAngle() {
    const n = on.filter(Boolean).length;
    if (n === 3) return 0;
    // Empty: rests tipped toward seat 1. Otherwise it leans toward the side with
    // more weight; with just the front seat taken it pitches forward (lean right).
    const lr = (on[1] ? 1 : 0) - (on[0] ? 1 : 0);
    if (n === 0) return -7;
    if (lr === 0) return 4;
    return lr * 9;
  }

  function startWobble(base) {
    if (wobble) wobble.kill();
    if (B_REDUCED || !window.gsap) return;
    wobble = gsap.to(tilt, { rotation: base + 1.6, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.8 });
  }

  function render(first) {
    const n = on.filter(Boolean).length;
    const balanced = n === 3;
    const a = targetAngle();
    seats.forEach((s, i) => {
      s.classList.toggle("is-on", on[i]);
      s.setAttribute("aria-pressed", on[i] ? "true" : "false");
      s.setAttribute("aria-label", `Seat ${i + 1}, ${on[i] ? "taken" : "empty"}`);
    });
    if (window.gsap && !B_REDUCED) {
      if (wobble) { wobble.kill(); wobble = null; }
      gsap.to(tilt, {
        rotation: a, duration: first ? 0 : (balanced ? 1.4 : 0.9),
        ease: balanced ? "elastic.out(1, 0.45)" : "back.out(1.6)", overwrite: true,
        onComplete: () => { if (!balanced) startWobble(a); }
      });
    } else {
      tilt.style.transform = `rotate(${a}deg)`;
    }
    const was = wrap.classList.contains("is-balanced");
    wrap.classList.toggle("is-balanced", balanced);
    if (balanced !== was || first) talk(balanced);
    if (balanced) hint.innerHTML = "<b>Balanced.</b> Now the screen gives the three of you something to talk about.";
    else if (n === 0) hint.innerHTML = "Take a seat. It needs <b>all three</b> to balance.";
    else hint.innerHTML = `${n} of 3 seated. <b>${3 - n} more</b> and it levels out.`;
  }

  function toggle(i) {
    on[i] = !on[i];
    wrap.classList.add("has-sat");
    const person = seats[i].querySelector(".person");
    if (on[i] && window.gsap && !B_REDUCED) gsap.fromTo(person, { y: -40, scale: 0.9 }, { y: 0, scale: 1, duration: 0.55, ease: "back.out(2)" });
    render(false);
  }

  seats.forEach((s, i) => {
    s.addEventListener("click", () => toggle(i));
    s.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(i); } });
  });
  next.addEventListener("click", () => {
    qi = (qi + 1) % QS.length;
    if (window.gsap && !B_REDUCED) {
      gsap.to(qEl, { opacity: 0, duration: 0.15, ease: "power2.in", onComplete: () => {
        setQ(QS[qi]);
        gsap.to(qEl, { opacity: 1, duration: 0.35, ease: "expo.out", clearProps: "opacity" });
      }});
    } else setQ(QS[qi]);
  });
  render(true);
  startWobble(targetAngle());
})();

// ── Interviewee tabs (Sharada / Jatin) ──
(function () {
  const tabs = Array.from(document.querySelectorAll(".b-people [role=tab]"));
  if (!tabs.length) return;
  function select(t) {
    tabs.forEach(x => {
      const sel = x === t;
      x.setAttribute("aria-selected", sel ? "true" : "false");
      x.tabIndex = sel ? 0 : -1;
      const p = document.getElementById(x.getAttribute("aria-controls"));
      p.hidden = !sel;
      if (sel && window.gsap && !B_REDUCED) gsap.from(p.querySelectorAll(".b-map > div"), { y: 14, opacity: 0, duration: 0.45, stagger: 0.05, ease: "expo.out" });
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", e => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); select(n);
      }
    });
  });
})();

// ── Scroll motion ──
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const $$ = (q, r = document) => Array.from(r.querySelectorAll(q));
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {

    // Stickers and stamped statements get slapped on, like the deck's #tags.
    $$(".b-stamp").forEach(el => {
      gsap.from(el, { scale: 1.12, rotation: "+=6", opacity: 0, duration: 0.6, ease: "back.out(1.8)",
        scrollTrigger: { trigger: el, start: "top 80%", once: true } });
    });
    $$(".b-measures, .b-words").forEach(row => {
      gsap.from(row.children, { scale: 1.25, opacity: 0, duration: 0.45, ease: "back.out(2)", stagger: 0.12,
        scrollTrigger: { trigger: row, start: "top 85%", once: true } });
    });

    // Pressures: chips drift in from their own side, then the fulcrum settles.
    const forces = document.querySelector(".b-forces");
    if (forces) {
      gsap.timeline({ scrollTrigger: { trigger: forces, start: "top 78%", once: true } })
        .from($$(".pull .b-chip", forces), { x: -40, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.06 })
        .from($$(".push .b-chip", forces), { x: 40, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.06 }, 0.1)
        .from(".b-fulcrum", { rotation: -14, opacity: 0, duration: 0.9, ease: "elastic.out(1, 0.5)" }, 0.3);
    }

    // Ideas: dealt in; the chosen one lands last and a touch bigger.
    const ideas = $$(".b-idea");
    if (ideas.length) {
      gsap.from(ideas, { y: 50, rotation: i => [-3, 2, -1.5][i] || 0, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.12,
        scrollTrigger: { trigger: ".b-ideas", start: "top 80%", once: true } });
    }

    // The bench sketch draws itself in (wipe), like ink on paper.
    $$(".b-sketch").forEach(s => {
      gsap.fromTo(s, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", ease: "none",
        scrollTrigger: { trigger: s, start: "top 85%", end: "center 55%", scrub: 0.6 } });
    });

    // The two question decks: stacked, then fanned out as you scroll.
    $$(".b-pile").forEach((pile, pi) => {
      const cards = $$(".b-qcard", pile);
      const dir = pi === 0 ? -1 : 1;
      const tl = gsap.timeline({ scrollTrigger: { trigger: pile, start: "top 85%", end: "center 50%", scrub: 0.8 } });
      cards.forEach((c, i) => {
        tl.fromTo(c, { x: 0, y: 0, rotation: (i - 1) * 2 },
          { x: i * 26, y: i * 62, rotation: dir * (i - 1) * 4, ease: "none" }, 0);
      });
    });

    // Results numbers rise in.
    const nums = document.querySelector(".b-nums");
    if (nums) gsap.from(nums.children, { y: 30, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.08,
      scrollTrigger: { trigger: nums, start: "top 82%", once: true } });
  });
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

// ── Question cards: drag them around to read the ones underneath.
//    Scrolling the section fully out of view (up or down) puts them back. ──
(function () {
  const wraps = Array.from(document.querySelectorAll(".b-qwrap"));
  if (!wraps.length || !window.gsap || !window.Draggable) return;
  gsap.registerPlugin(Draggable);
  let z = 10;
  wraps.forEach(w => {
    w.setAttribute("data-cursor", "grab");
    Draggable.create(w, {
      type: "x,y", zIndexBoost: false,
      onPress() { w.style.zIndex = ++z; w.classList.add("is-held"); },
      onRelease() { w.classList.remove("is-held"); }
    });
  });
  const home = () => wraps.forEach(w => { gsap.set(w, { x: 0, y: 0 }); w.style.zIndex = ""; });
  if (window.ScrollTrigger) {
    ScrollTrigger.create({ trigger: ".b-decks", start: "top bottom", end: "bottom top", onLeave: home, onLeaveBack: home });
  }
})();

// ── Shared cursor on a transparent p5 overlay (tracks the live pointer) ──
let bPX = -100, bPY = -100, bInside = false;
let scrollDirection = "";
let bScrollT = null, bLastY = window.scrollY;
window.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; bPX = e.clientX; bPY = e.clientY; bInside = true; }, { passive: true });
document.addEventListener("pointerleave", () => { bInside = false; });
window.addEventListener("blur", () => { bInside = false; });
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (y !== bLastY) scrollDirection = y > bLastY ? "down" : "up";
  bLastY = y; clearTimeout(bScrollT); bScrollT = setTimeout(() => { scrollDirection = ""; }, 220);
}, { passive: true });

function setup() {
  initTheme();
  if (!B_FINE) { noCanvas(); noLoop(); return; }
  createCanvas(windowWidth, windowHeight).parent("b-cursor-layer");
  document.documentElement.classList.add("b-cursor");
}
function windowResized() { if (B_FINE) resizeCanvas(windowWidth, windowHeight); }
function draw() {
  updateThemeBlend();
  clear();
  if (!bInside) return;
  const el = document.elementFromPoint(bPX, bPY);
  const hit = el && el.closest("[data-cursor], .seat, .b-people button, #b-next");
  let kind = "";
  if (hit) kind = hit.getAttribute("data-cursor") || "play";
  if (kind === "grab" && document.querySelector(".b-qwrap.is-held")) kind = "grabbing";
  drawPortfolioCursor(kind, bPX, bPY);
}
