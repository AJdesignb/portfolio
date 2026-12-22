// ─────────────────────────────────────────────────────────────────────────────
// Balancing Connections — the portfolio's sky behind the hero (TEST)
//
// Dark mode: the page opens on the same black, starry night as the rest of the
// portfolio, with the toran hanging over it. As you scroll past the hero the
// night fades into the Balancing navy (the header follows).
// Light mode: the paper white stays; only the drifting clouds float across the top,
// and they fade away the same way.
// One fixed canvas behind the page; it stops drawing once it has faded out.
// ─────────────────────────────────────────────────────────────────────────────
(function () {
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const body = document.body;
  const header = document.querySelector(".site-header");
  const hero = document.querySelector(".b-hero-block");

  const sky = document.createElement("div");
  sky.className = "b-sky";
  sky.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas");
  sky.appendChild(cv);
  body.insertBefore(sky, body.firstChild);
  const ctx = cv.getContext("2d");

  const NIGHT = [15, 15, 15], MAROON = [7, 17, 58];        // #0f0f0f → Balancing dark navy #07113A
  const dark = () => body.getAttribute("data-theme") !== "light";

  let W = 0, H = 0, DPR = 1, stars = [], clouds = [];
  const cloudImgs = ["cloud1.png", "cloud2.png"].map(src => { const i = new Image(); i.src = src; return i; });

  // Phones resize the viewport while scrolling (the address bar slides in and
  // out). The sky uses the largest viewport height and only rebuilds its stars
  // and clouds when the WIDTH changes, so nothing jumps mid-scroll.
  function size() {
    const nW = innerWidth, nH = sky.clientHeight || innerHeight;
    if (nW === W && nH === H) return;
    const rebuild = nW !== W;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = nW; H = nH;
    cv.width = W * DPR; cv.height = H * DPR;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!rebuild) return;
    const n = Math.round(Math.min(600, W * H / 2600));
    stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: .5 + Math.random() * 1.2, v: .05 + Math.random() * .15 }));
    const k = W < 700 ? 3 : 5;
    clouds = Array.from({ length: k }, (_, i) => ({
      img: cloudImgs[i % 2], dir: i % 2 ? -1 : 1,
      s: (W < 700 ? .28 : .42) + Math.random() * .3,
      x: Math.random() * W, y: Math.random() * H * (W < 700 ? .05 : .12),
      v: .15 + Math.random() * .25, a: .55 + Math.random() * .3
    }));
  }

  // 0 at the top of the page → 1 once the hero has mostly scrolled away
  function progress() {
    const end = hero ? hero.offsetTop + hero.offsetHeight * .75 : H;
    return Math.min(1, Math.max(0, scrollY / Math.max(1, end)));
  }

  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

  let fadeLast = -1, themeLast = null;
  function applyFade() {
    const p = progress(), d = dark();
    if (p === fadeLast && d === themeLast) return;
    fadeLast = p; themeLast = d;
    const ease = p * p * (3 - 2 * p);          // smoothstep
    sky.style.opacity = String(1 - ease);
    sky.classList.toggle("is-night", d);
    if (header) {
      if (d) {
        const c = mix(NIGHT, MAROON, ease);
        header.style.setProperty("--chrome-bg", `rgb(${c})`);
        header.style.setProperty("--chrome-glass", `rgba(${c},.6)`);
      } else {
        header.style.removeProperty("--chrome-bg");
        header.style.removeProperty("--chrome-glass");
      }
    }
  }

  function frame() {
    applyFade();
    const visible = parseFloat(sky.style.opacity || "1") > 0.002;
    if (visible) {
      ctx.clearRect(0, 0, W, H);
      if (dark()) {
        ctx.fillStyle = "#fff";
        for (const s of stars) {
          const tw = REDUCED ? 0 : (Math.random() - .5) * .6;
          const r = Math.max(.35, s.r + tw * .5);
          ctx.globalAlpha = .65 + tw * .5;
          ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
          if (!REDUCED) { s.y += s.v; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
        }
        ctx.globalAlpha = 1;
      } else {
        // Desktop: clouds hang in a band near the top of the screen.
        // Phones: the band starts under the (taller) header and scrolls away
        // with the hero, so clouds never sit on top of the text mid-scroll.
        const phone = W < 700;
        const toran = null;   // no toran on this page
        const top = phone ? (header ? header.offsetHeight : 0) - 60 - scrollY : H * .06;   // peek out from under the header, above the title
        for (const c of clouds) {
          if (!c.img.complete || !c.img.naturalWidth) continue;
          const w = c.img.naturalWidth * c.s, h = c.img.naturalHeight * c.s;
          ctx.globalAlpha = c.a;
          ctx.drawImage(c.img, c.x, top + c.y, w, h);
          if (!REDUCED) {
            c.x += c.v * c.dir;
            if (c.dir > 0 && c.x > W + 40) { c.x = -w - Math.random() * 200; c.y = Math.random() * H * (W < 700 ? .05 : .12); }
            if (c.dir < 0 && c.x < -w - 40) { c.x = W + Math.random() * 200; c.y = Math.random() * H * (W < 700 ? .05 : .12); }
          }
        }
        ctx.globalAlpha = 1;
      }
    }
    requestAnimationFrame(frame);
  }

  size();
  window.addEventListener("resize", size);
  new MutationObserver(() => { fadeLast = -1; }).observe(body, { attributes: true, attributeFilter: ["data-theme"] });
  requestAnimationFrame(frame);
})();
