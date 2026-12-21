// ─────────────────────────────────────────────────────────────────────────────
// kārigaṛ case study — motion + shared cursor (TEST COPY)
//
// 1. Hero entrance: once, on load (staggered, strong ease-out — in CSS).
// 2. Image reveals: clip-path wipe, fires once per image (IntersectionObserver).
// 3. Focal moment: the craft cards fade as you scroll past them, right-most
//    first — the game's "unfinished crafts fade" rule, played on the page.
// 4. Cursor: the portfolio's shared cursor (cursor.js) drawn on a transparent
//    p5 overlay. Tracks the live pointer, so it never lags during wheel-scroll.
// ─────────────────────────────────────────────────────────────────────────────

const K_REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const K_FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// ── 1. Hero entrance ──
function kStartHero() {
  const hero = document.querySelector(".k-hero-block");
  if (!hero) return;
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add("k-ready")));
}
if (document.fonts && document.fonts.ready) {
  // Wait for fonts (max 600ms) so the title doesn't swap mid-entrance.
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(kStartHero);
} else {
  window.addEventListener("load", kStartHero);
}

// ── 1a. Keep the page clear of the fixed header (it wraps to two rows on phones) ──
(function () {
  const head = document.querySelector(".site-header");
  if (!head) return;
  const set = () => document.documentElement.style.setProperty("--hdr", head.offsetHeight + "px");
  set();
  window.addEventListener("resize", set);
  if ("ResizeObserver" in window) new ResizeObserver(set).observe(head);
})();

// ── 1c. Craft cards: tap one to lift it and show its recipe; tap again or elsewhere to put it back ──
(function () {
  const cards = Array.from(document.querySelectorAll(".k-strip-card"));
  if (!cards.length) return;
  const close = except => cards.forEach(c => { if (c !== except) c.classList.remove("is-open"); });
  cards.forEach(c => {
    c.addEventListener("click", e => {
      e.stopPropagation();
      const open = !c.classList.contains("is-open");
      close(c);
      c.classList.toggle("is-open", open);
    });
    c.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); c.click(); }
      if (e.key === "Escape") c.classList.remove("is-open");
    });
  });
  document.addEventListener("click", () => close(null));
})();

// ── 1b. Toran: repeat the inline SVG tile across the width; sway pauses off-screen ──
(function () {
  const band = document.querySelector(".k-toran");
  const tile = band && band.querySelector(".k-toran-tile");
  if (!tile) return;
  function fill() {
    const tileW = tile.getBoundingClientRect().width || 1;
    const need = Math.ceil(window.innerWidth / tileW) + 1;
    let have = band.querySelectorAll(".k-toran-tile").length;
    while (have < need) {
      const c = tile.cloneNode(true);
      c.style.setProperty("--t", have % 3);   // offset each tile's sway a little
      band.appendChild(c);
      have++;
    }
  }
  fill();
  window.addEventListener("resize", fill);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => band.classList.toggle("is-off", !e.isIntersecting)).observe(band);
  }
})();

// ── 2. Image choreography (GSAP + ScrollTrigger) ──
// Every moment borrows a gesture from the game table instead of one generic wipe:
// dealing, fanning, passing the phone, a disruption landing, a helping hand.
// Transforms + opacity only. Content stays visible if GSAP fails to load, and
// nothing moves for people who ask for reduced motion.
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => Array.from(r.querySelectorAll(q));
  const EASE = "expo.out";          // strong deceleration, no bounce

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {

    // Hero: the two phones are dealt onto the table, then the hand picks one up.
    const hero = gsap.timeline({ delay: 0.25, defaults: { ease: EASE, duration: 1.2 } });
    hero.from(".k-ph-back",  { y: 120, rotation: 7, opacity: 0 })
        .from(".k-ph-front", { x: -90, y: 60, rotation: -9, opacity: 0 }, 0.14)
        .from(".k-hand",     { y: 160, x: 40, rotation: 6, opacity: 0, duration: 1.4 }, 0.45);

    // The store: three screens start as one stack and are dealt out as you scroll.
    const mkt = $$(".k-phones-mkt img");
    if (mkt.length === 3) {
      gsap.timeline({ scrollTrigger: { trigger: ".k-phones-mkt", start: "top 88%", end: "center 55%", scrub: 0.8 } })
        .from(mkt[0], { xPercent: 105, rotation: -6, ease: "none" }, 0)
        .from(mkt[2], { xPercent: -105, rotation: 6, ease: "none" }, 0)
        .from(mkt[1], { scale: 0.92, ease: "none" }, 0);
    }

    // The pivot: both screens rise into place and settle into their lean,
    // the store first, the game a beat later.
    const ba = $$(".k-ba .k-ba-ph img");
    if (ba.length === 2) {
      gsap.from(ba, {
        y: 60, rotation: 0, opacity: 0, duration: 1.2, ease: EASE, stagger: 0.18,
        scrollTrigger: { trigger: ".k-ba", start: "top 75%", once: true }
      });
    }

    // Paper → laptop → phone → today: the timeline draws itself left to right.
    const evo = $(".k-evo");
    if (evo) {
      gsap.fromTo(evo, { clipPath: "inset(0 100% 0 0 round 16px)" }, {
        clipPath: "inset(0 0% 0 0 round 16px)", ease: "none",
        scrollTrigger: { trigger: evo, start: "top 85%", end: "center 50%", scrub: 0.6 }
      });
    }

    // Insights: disruption and helper cards fall from above and land in a loose pile,
    // scrubbed to scroll so they drop as you read. Each spins a little on the way down.
    // Once every card has landed, they can be picked up and dragged anywhere.
    // Leaving the section (up or down) puts them all back in the pile.
    const pile = $(".k-rain");
    const rain = $$(".k-rain-card img");
    if (pile && rain.length) {
      const holders = $$(".k-rain-card");
      let live = false, z = 10, drags = [];

      const fall = gsap.timeline({
        scrollTrigger: {
          trigger: ".k-insights-wrap", start: "top 85%", end: "bottom 75%", scrub: 0.9,
          onUpdate: self => setLive(self.progress > 0.985)
        }
      });
      rain.forEach((card, i) => {
        const spin = (i % 2 ? 1 : -1) * (18 + (i * 7) % 14);
        fall.from(card, { y: -(window.innerHeight * 0.7 + i * 40), rotation: "+=" + spin, opacity: 0, ease: "power2.out", duration: 1 }, i * 0.35);
      });

      function regather(instant) {
        holders.forEach(h => gsap.to(h, { x: 0, y: 0, duration: instant ? 0 : 0.6, ease: EASE, overwrite: true }));
        holders.forEach(h => { h.style.zIndex = ""; });
      }

      function setLive(on) {
        if (on === live) return;
        live = on;
        pile.classList.toggle("is-live", on);
        holders.forEach(h => on ? h.setAttribute("data-cursor", "grab") : h.removeAttribute("data-cursor"));
        drags.forEach(d => on ? d.enable() : d.disable());
        if (!on) regather(false);          // cards must be home before they fall again
      }

      if (window.Draggable) {
        gsap.registerPlugin(Draggable);
        drags = holders.map(h => Draggable.create(h, {
          type: "x,y", zIndexBoost: false,
          onPress()   { h.style.zIndex = ++z; h.classList.add("is-held"); },
          onRelease() { h.classList.remove("is-held"); }
        })[0]);
        drags.forEach(d => d.disable());
      }

      // Scrolled fully away in either direction: everything goes back to the pile.
      ScrollTrigger.create({
        trigger: ".k-insights-wrap", start: "top bottom", end: "bottom top",
        onLeave: () => regather(true), onLeaveBack: () => regather(true)
      });
    }

    const decisions = $$(".k-decision");

    // Decision 1: the phone is passed across the table to you.
    if (decisions[0]) {
      gsap.from($(".k-phones img", decisions[0]), {
        x: 260, rotation: 14, opacity: 0, duration: 1.3, ease: EASE,
        scrollTrigger: { trigger: decisions[0], start: "top 70%", once: true }
      });
    }

    // Decision 2: the disruption drops in hard; the helper follows, gently.
    if (decisions[1]) {
      const [flood, help] = $$(".k-phones img", decisions[1]);
      gsap.timeline({ scrollTrigger: { trigger: decisions[1], start: "top 70%", once: true } })
        .from(flood, { y: -140, rotation: -5, opacity: 0, duration: 0.7, ease: "power4.in" })
        .to(flood,   { keyframes: { x: [0, -7, 6, -3, 0], ease: "none" }, duration: 0.32 })
        .from(help,  { x: 120, opacity: 0, rotation: 4, duration: 1.1, ease: EASE }, "-=0.1");
    }

    // Decision 3: finishing the craft fans its cards out from behind the phone.
    if (decisions[2]) {
      const fan = $(".k-fan", decisions[2]);
      gsap.timeline({ scrollTrigger: { trigger: fan, start: "top 80%", end: "center 50%", scrub: 0.8 } })
        .from($(".c1", fan), { xPercent: 70, rotation: 0, ease: "none" }, 0)
        .from($(".c2", fan), { xPercent: -70, rotation: 0, ease: "none" }, 0);
    }

    // The ten crafts drift sideways with scroll, like a deck sliding across a table.
    const strip = $(".k-cardstrip");
    if (strip) {
      gsap.fromTo(strip, { xPercent: 6 }, {
        xPercent: -6, ease: "none",
        scrollTrigger: { trigger: strip, start: "top bottom", end: "bottom top", scrub: 0.5 }
      });
    }

    // How it plays: each row of screens is dealt one card at a time.
    $$(".k-steps").forEach(row => {
      gsap.from($$("li", row), {
        y: 70, rotation: i => (i % 2 ? 5 : -5), opacity: 0,
        duration: 1, ease: EASE, stagger: 0.12,
        scrollTrigger: { trigger: row, start: "top 78%", once: true }
      });
    });

    // The QR card is set down on the table.
    const qr = $(".k-qr img");
    if (qr) {
      gsap.from(qr, { y: 60, rotation: -8, opacity: 0, duration: 1.1, ease: EASE,
        scrollTrigger: { trigger: qr, start: "top 85%", once: true } });
    }
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

// ── 3. Crafts fading on scroll ──
(function () {
  const stage = document.querySelector(".k-crafts");
  if (!stage) return;
  const cards = Array.from(stage.querySelectorAll("li"));
  const n = cards.length;

  function apply(p) {
    cards.forEach((li, i) => {
      // Left-most never fades; right-most fades almost completely.
      const amount = (i / (n - 1)) * p;
      li.style.setProperty("--o", (1 - 0.9 * amount).toFixed(3));
      li.style.setProperty("--g", K_REDUCED ? 0 : amount.toFixed(3));
    });
  }

  if (K_REDUCED) { apply(1); return; }   // show the end state, no scroll-driven change

  let ticking = false;
  function update() {
    ticking = false;
    const r = stage.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the row's top reaches 90% of the viewport, 1 when it reaches 35%.
    const p = Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (vh * 0.55)));
    apply(p);
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

// ── 4. Shared cursor on a p5 overlay ──
let kPX = -100, kPY = -100, kInside = false;
let scrollDirection = "";          // read by cursor.js for the idle arrows
let kScrollTimer = null, kLastY = window.scrollY;

window.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  kPX = e.clientX; kPY = e.clientY; kInside = true;
}, { passive: true });
document.addEventListener("pointerleave", () => { kInside = false; });
window.addEventListener("blur", () => { kInside = false; });

window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (y !== kLastY) scrollDirection = y > kLastY ? "down" : "up";
  kLastY = y;
  clearTimeout(kScrollTimer);
  kScrollTimer = setTimeout(() => { scrollDirection = ""; }, 220);
}, { passive: true });

function setup() {
  initTheme();                     // theme.js: data-theme, toggle button, localStorage
  if (!K_FINE) { noCanvas(); noLoop(); return; }
  const c = createCanvas(windowWidth, windowHeight);
  c.parent("k-cursor-layer");
  document.documentElement.classList.add("k-cursor");
}

function windowResized() {
  if (K_FINE) resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  updateThemeBlend();
  clear();
  if (!kInside) return;
  const el = document.elementFromPoint(kPX, kPY);
  const hit = el && el.closest("[data-cursor]");
  let kind = hit ? hit.getAttribute("data-cursor") : "";
  if (kind === "grab" && hit.classList.contains("is-held")) kind = "grabbing";
  if (document.querySelector(".k-rain-card.is-held")) kind = "grabbing";   // keep the fist even if the pointer outruns the card
  drawPortfolioCursor(kind, kPX, kPY);
}
