let scrollOffset = 0;
let scrollSpeed = 1;
let totalWidth = 0;

// ─────────────────────────────────────────────────────────────────────────────
// THEME (light / dark) with a smooth cross-fade.
//
// `themeBlend` eases 0 (dark) → 1 (light) over ~0.4s on toggle. All theme-aware
// colors interpolate between the two palettes using this value, so the whole
// canvas cross-fades instead of snapping.
// ─────────────────────────────────────────────────────────────────────────────
const THEME = {
  dark:  { bg: [15, 15, 15],      text: [248, 244, 236], star: [255, 255, 255] },
  light: { bg: [244, 240, 231],   text: [28, 26, 22],    star: [120, 120, 150] }
};
let themeTarget = 0;   // 0 = dark, 1 = light  (dark is default)
let themeBlend = 0;    // eased current value

// ── Clouds (light-mode only; drift across the top hero area) ──
let cloudImgs = [];    // [cloud1, cloud2]
let clouds = [];       // active drifting cloud instances
const CLOUD_COUNT = 5;
// Clouds stay in the hero band, ABOVE the scrolling skill strip (y ≈ 920).
const CLOUD_BAND_TOP = 40;    // design-space y, up near the top of the sky
const CLOUD_BAND_BOTTOM = 560; // raised so clouds stay high, out of the wave/text zone

// Read a theme-aware color, blended between dark and light palettes.
// key = "bg" | "text" | "star"
function themeColor(key) {
  const d = THEME.dark[key], l = THEME.light[key];
  return [
    lerp(d[0], l[0], themeBlend),
    lerp(d[1], l[1], themeBlend),
    lerp(d[2], l[2], themeBlend)
  ];
}

// Pick a readable text color (near-black or cream) for text sitting on a solid
// pill of color `c`, based on perceived luminance.
function pillTextColor(c) {
  const lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  return lum > 0.6 ? [15, 15, 15] : [248, 244, 236];
}

// Initialize theme from <body data-theme> / localStorage / system preference.
// Called from setup(). Also wires the toggle button if present.
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  let mode = saved;
  if (!mode) {
    // No saved choice: dark is our default, but honor a light system preference.
    const prefersLight = window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches;
    mode = prefersLight ? "light" : "dark";
  }
  applyTheme(mode, /*instant=*/true);

  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.addEventListener("click", () => {
      const next = (themeTarget === 1) ? "dark" : "light";
      applyTheme(next, /*instant=*/false);
    });
  }
}

// Set the theme. instant=true snaps (first paint); false cross-fades.
function applyTheme(mode, instant) {
  themeTarget = (mode === "light") ? 1 : 0;
  if (instant) themeBlend = themeTarget;
  document.body.setAttribute("data-theme", mode);
  try { localStorage.setItem("theme", mode); } catch (e) {}
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.setAttribute("aria-pressed", mode === "light" ? "true" : "false");
    btn.setAttribute("aria-label",
      mode === "light" ? "Switch to dark mode" : "Switch to light mode");
  }
}

// Ease themeBlend toward its target each frame (call at top of draw()).
function updateThemeBlend() {
  // ~0.4s cross-fade at 60fps. 0.14 lerp factor ≈ that feel.
  themeBlend = lerp(themeBlend, themeTarget, 0.14);
  if (Math.abs(themeBlend - themeTarget) < 0.001) themeBlend = themeTarget;
}

// Build the drifting cloud instances. Half drift left→right, half right→left,
// at varied speeds / sizes / heights so they feel natural and lightly parallaxed.
function setupClouds() {
  clouds = [];
  for (let i = 0; i < CLOUD_COUNT; i++) {
    const dir = i % 2 === 0 ? 1 : -1;          // alternate direction
    const img = cloudImgs[i % cloudImgs.length]; // alternate cloud artwork
    const scale = random(0.42, 0.72);           // size variety (of 800px art)
    // Spread starting X across (and a bit beyond) the design width so they
    // don't all enter at once.
    const startX = random(-400, 1600 + 400);
    clouds.push({
      img,
      dir,
      scale,
      x: startX,
      y: random(CLOUD_BAND_TOP, CLOUD_BAND_BOTTOM),
      speed: random(0.15, 0.4),                 // slow ambient drift (design px/frame)
      alpha: random(0.55, 0.9)                  // per-cloud softness
    });
  }
}

// Draw clouds in design space (expects translate/scale already applied by caller
// via scaleFactor multiplication). Alpha is multiplied by `vis` (0..1) so clouds
// fade in only in light mode.
function drawClouds(vis) {
  if (vis <= 0.001 || cloudImgs.length === 0) return;
  push();
  imageMode(CORNER);
  for (const c of clouds) {
    if (!c.img || !c.img.width) continue;
    const w = c.img.width * c.scale * scaleFactor;
    const h = c.img.height * c.scale * scaleFactor;
    const x = c.x * scaleFactor;
    const y = c.y * scaleFactor;

    push();
    tint(255, 255 * c.alpha * vis);
    image(c.img, x, y, w, h);
    pop();

    // Drift and wrap. When fully off one edge, re-enter from the other.
    c.x += c.speed * c.dir;
    const wDesign = c.img.width * c.scale;
    if (c.dir > 0 && c.x > 1600 + 420) {
      c.x = -wDesign - random(0, 300);
      c.y = random(CLOUD_BAND_TOP, CLOUD_BAND_BOTTOM);
    } else if (c.dir < 0 && c.x < -wDesign - 420) {
      c.x = 1600 + random(0, 300);
      c.y = random(CLOUD_BAND_TOP, CLOUD_BAND_BOTTOM);
    }
  }
  pop();
}

// ── Birdy fly-by ────────────────────────────────────────────────────────────
// Called INSIDE the project-section translate block so the bird shares the
// bars' coordinate space (perches on dividers, scrolls with them). `vis` is the
// light-mode amount (same as clouds). Desktop + light mode + motion-on only.
function updateAndDrawBird(vis) {
  birdHitArea = null;
  const active = !isMobile && !PREFERS_REDUCED_MOTION && vis > 0.5;
  if (!active) { bird = null; return; }
  if (!birdFrameA || !birdFrameA.width) return;

  const now = millis();
  const sf = scaleFactor;

  // Spawn a new bird when it's time — on a divider that's CURRENTLY on screen,
  // so it's always visible wherever the user is looking in the project section.
  if (!bird) {
    if (now < birdNextAt) return;
    const n = projectList().length;
    const cnv = (typeof drawingContext !== "undefined") ? drawingContext.canvas : null;
    const canvasPageTop = cnv ? (cnv.getBoundingClientRect().top + (window.scrollY || 0)) : 0;
    const scrollY = window.scrollY || 0;
    const vh = window.innerHeight || height;
    const offsetY = (contentPush || 0) + 20 * scaleFactor;   // projectsBaseOffset
    // Which dividers (0..N) are inside the viewport right now?
    const onScreen = [];
    for (let i = 0; i <= n; i++) {
      const pageY = canvasPageTop + (BAR_TOP + BAR_H * i) * scaleFactor + offsetY;
      if (pageY > scrollY + 80 && pageY < scrollY + vh - 60) onScreen.push(i);
    }
    // If no divider is on screen (e.g. user is still at the hero), wait — don't
    // spawn a bird the user can't see. It'll appear once they reach the projects.
    if (onScreen.length === 0) return;
    const dividerIndex = onScreen[Math.floor(random(0, onScreen.length))];
    const perchYDesign = BAR_TOP + BAR_H * dividerIndex;    // divider design-y
    const dir = birdDir;                       // this appearance's direction
    birdDir = -birdDir;                         // alternate for next time
    // Enter off the appropriate edge; perch in a band on the entry side so the
    // fly-in is short and lands in view.
    const startX = dir > 0 ? -BIRD_SIZE : 1600;
    const perchXDesign = dir > 0 ? random(BAR_PADX + 120, 900)
                                 : random(700, 1600 - BAR_PADX - 120 - BIRD_SIZE);
    bird = {
      state: "incoming",
      dir,
      x: startX,
      y: perchYDesign,               // flies in roughly at the divider height
      perchX: perchXDesign,
      perchY: perchYDesign,
      bob: random(TWO_PI),
      flapT: now,
      frame: 0,
      perchStart: 0
    };
  }

  // Advance flap frame.
  if (now - bird.flapT > BIRD_FLAP_MS) { bird.frame ^= 1; bird.flapT = now; }

  // State machine (dir: +1 = flying rightward, -1 = flying leftward).
  const d = bird.dir;
  if (bird.state === "incoming") {
    bird.x += BIRD_FLY_SPEED * d;
    bird.bob += BIRD_BOB_SPEED;
    if ((d > 0 && bird.x >= bird.perchX) || (d < 0 && bird.x <= bird.perchX)) {
      bird.x = bird.perchX;
      bird.state = "perched";
      bird.perchStart = now;
    }
  } else if (bird.state === "perched") {
    bird.bob += BIRD_BOB_SPEED * 0.3;             // gentler bob while perched
    if (now - bird.perchStart > BIRD_PERCH_MS) bird.state = "leaving";
  } else if (bird.state === "leaving") {
    bird.x += BIRD_FLY_SPEED * d;
    bird.bob += BIRD_BOB_SPEED;
    if ((d > 0 && bird.x > 1600 + BIRD_SIZE) || (d < 0 && bird.x < -BIRD_SIZE)) {
      bird = null;
      birdNextAt = now + random(BIRD_GAP_MIN_MS, BIRD_GAP_MAX_MS);
      return;
    }
  }

  // Flapping frames for every state; perched just bobs gently and slows flapping.
  const perched = bird.state === "perched";
  const dx = bird.x * sf;
  const bob = Math.sin(bird.bob) * (perched ? BIRD_BOB_AMP * 0.25 : BIRD_BOB_AMP);
  const drawY = bird.perchY - BIRD_SIZE + BIRD_SIZE * BIRD_BOTTOM_PAD + bob;  // feet on line
  const dyScreen = drawY * sf;
  const dsz = BIRD_SIZE * sf;

  const frameImg = bird.frame === 0 ? birdFrameA : birdFrameB;
  push();
  imageMode(CORNER);
  tint(255, 255 * vis);
  if (bird.dir < 0) {
    // Flying leftward → mirror horizontally so the bird faces its travel.
    translate(dx + dsz, dyScreen);
    scale(-1, 1);
    image(frameImg, 0, 0, dsz, dsz);
  } else {
    image(frameImg, dx, dyScreen, dsz, dsz);
  }
  pop();

  // Perched: expose a hit area and show the "Birdy Game?" label on hover.
  if (perched) {
    const offsetY = contentPush + (20 * sf);        // projectsBaseOffset
    // Hit box hugs the bird's actual body (trim the transparent frame padding).
    const padL = 0.242 * dsz, padR = 0.275 * dsz, padT = 0.275 * dsz, padB = 0.367 * dsz;
    const bodyX = dx + padL;
    const bodyY = dyScreen + padT + offsetY;
    const bodyW = dsz - padL - padR;
    const bodyH = dsz - padT - padB;
    birdHitArea = { x: bodyX, y: bodyY, w: bodyW, h: bodyH };

    const hovering = mouseX >= bodyX && mouseX <= bodyX + bodyW &&
                     mouseY >= bodyY && mouseY <= bodyY + bodyH;
    if (hovering) {
      const label = "Birdy Game?";
      const lx = dx + dsz / 2;
      const ly = dyScreen + padT - 6 * sf;
      push();
      if (fontSuperDream) textFont(fontSuperDream);
      textSize(30 * sf);
      textAlign(CENTER, BOTTOM);
      // Cream haze behind the text so it stays readable over dark background art:
      // a soft cream pill, plus a cream glow on the text itself.
      const tw = textWidth(label);
      const padHx = 14 * sf, padHy = 8 * sf;
      const boxW = tw + padHx * 2, boxH = 30 * sf + padHy * 2;
      push();
      drawingContext.save();
      drawingContext.shadowColor = "rgba(244,240,231,0.95)";
      drawingContext.shadowBlur = 18 * sf;
      noStroke();
      fill(244, 240, 231, 210 * vis);
      rectMode(CENTER);
      rect(lx, ly - (30 * sf) / 2, boxW, boxH, boxH / 2);
      drawingContext.restore();
      pop();
      // Text (charcoal) on top.
      fill(28, 26, 22, 255 * vis);
      text(label, lx, ly);
      pop();
    }
  }
}

// Custom cursor scroll-direction tracking (same system as the illustrations page)
let lastScrollY = 0;
let scrollDirection = "";
let scrollTimeout;

// Live pointer position in viewport (client) coords, updated on pointermove.
// Used to keep the custom cursor under the physical pointer while scrolling,
// since p5's mouseX/mouseY don't refresh on wheel-scroll.
let ptrClientX = 0, ptrClientY = 0, ptrSeen = false;
// Map the live client position into the (in-flow) canvas's drawing space.
// The canvas scrolls with the page, so subtract its current rect origin. Falls
// back to p5's mouseX/mouseY before the first pointermove.
function liveCursor() {
  if (!ptrSeen) return { x: mouseX, y: mouseY };
  const cnv = (typeof drawingContext !== "undefined") ? drawingContext.canvas : null;
  if (!cnv) return { x: mouseX, y: mouseY };
  const r = cnv.getBoundingClientRect();
  const sx = width / r.width, sy = height / r.height;
  return { x: (ptrClientX - r.left) * sx, y: (ptrClientY - r.top) * sy };
}

let font;
let fontB;
let fontC;
let fontCB;
let HSimg;
let Hoshimg;
let DDimg;
let PPimg;
let MBimg;
let BCimg;
let MAimg;
let SAimg;
let TYimg;
let HWimg;
let KRimg;
let KRgameImg;    // Karigar game preview (shown in the expanded Karigar bar → links to the game)

let bgimg;
let wbTopRight;   // mobile hero wave — top-right
let wbBottom;     // mobile hero wave — full-width below the text
let Starimg;
let emailB;
let LinkdIn;
let GitHb;
let Insta;

let IllusR;

// Brand logos
let logoAmazon;
let logoABI;
let logoCorona;
let logoHoegaarden;

let skillWords = [];
let SKILL_TEXT_SIZE = 96;

const balancingLink = "balancingconnections.html";
const momentsLink = "momentsapp.html";
const soundaidLink  = "SoundAid.html";
const tyibLink      = "thisyearinbooks.html";
const projectLink = "hastashilp.html";
const hoshLink = "hoshruba.html";
const daredevilLink = "daredevil.html";
const printLink = "printproduction.html";
const haywardsLink = "haywards.html";
const karigarLink = "karigar.html";
const birdyGameLink = "https://ajdesignb.github.io/AJ-Github/TheBirdyProject/index.html";

// Respect the OS "reduce motion" setting for the playful birdy animation.
const PREFERS_REDUCED_MOTION = !!(window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches);

// ── Birdy fly-by (home, desktop, light mode only) ──
// A single bird occasionally flies in from the left, perches on a random
// project divider, offers "Birdy Game?" on hover, then flies off and returns.
let birdFrameA, birdFrameB;     // two flap frames (Birdy.png / BirdyThree.png)
let fontSuperDream;             // label font
let bird = null;                // active bird state (null when none on screen)
let birdNextAt = 0;             // ms timestamp when the next bird may appear
let birdDir = 1;                // alternates each appearance: 1 = L→R, -1 = R→L
let birdHitArea = null;         // screen-space {x,y,w,h} for hover/click, or null

// Tunables
const BIRD_SIZE        = 200;   // design px: flying frame width (square 1080²)
// Flying frames (Birdy/BirdyThree): art fills the middle of a 1080² image.
const BIRD_BOTTOM_PAD  = 0.367; // transparent fraction below the feet (flying)

const BIRD_FLAP_MS     = 180;   // ms per wing frame
const BIRD_FLY_SPEED   = 3.2;   // design px/frame horizontal while flying
const BIRD_BOB_AMP     = 10;    // design px vertical bob amplitude
const BIRD_BOB_SPEED   = 0.12;  // bob phase increment/frame
const BIRD_PERCH_MS    = 6000;  // how long it perches before flying off
const BIRD_GAP_MIN_MS  = 9000;  // min delay between appearances
const BIRD_GAP_MAX_MS  = 20000; // max delay between appearances

// Per-project keyword-pill state, keyed by project id.
// { reveal: 0..1 eased opacity/offset, open: latched bool }
let pillState = {};

// Brand-logo hover reveal amounts (eased 0..1), keyed by brand id
let brandHover = {};
// Project-card hover amounts (eased 0..1), keyed by card title
let cardHover = {};
// How far the content below the logos is pushed down while a card is open
let contentPush = 0;
let contentPushVel = 0; // velocity, for a springy bounce

// Typewriter animation for the brands label
let brandLabelChars = 0;      // how many chars revealed so far
let brandLabelStarted = false; // becomes true once section scrolls into view

let bcImgArea = {};
let bcTitleArea = {};
let momentsImgArea = {};
let momentsTitleArea = {};
let saImgArea   = {};
let saTitleArea = {};
let hsImgArea = {};
let hsTitleArea = {};
let hoshImgArea = {};
let hoshTitleArea = {};
let ddImgArea = {};
let ddTitleArea = {};
let hwImgArea = {};
let hwTitleArea = {};
let ppImgArea = {};
let ppTitleArea = {};
let MBimgArea = {};
let bbTitleArea = {};
let krImgArea = {};
let krTitleArea = {};
let krBarArea = {};        // full-width Karigar bar hit area (screen space)
let krBarHover = 0;        // eased 0..1 hover amount for the bar

let stars = [];
const STAR_COUNT = 600;

let scaleFactor = 1;
let canvasWidth = 1600;
let canvasHeight = 4500;

function preload() {
  font = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");
  fontC = loadFont("Courier New.ttf");
  fontCB = loadFont("Courier New Bold.ttf");
  BCimg = loadImage("BCimg.png");
  MAimg = loadImage("MAimg.png");
  SAimg = loadImage("SAimg.png");
  TYimg = loadImage("TYimg.png");
  HSimg = loadImage("HSimg.png");
  Hoshimg = loadImage("Hoshimg.png");
  DDimg = loadImage("DDimg.png");
  PPimg = loadImage("PPimgA.png");
  MBimg = loadImage("MBimg.png");
  bgimg = loadImage("WB.png");
  Starimg = loadImage("Star.png");
  cloudImgs = [loadImage("cloud1.png"), loadImage("cloud2.png")];
  emailB = loadImage("emailB.png");
  LinkdIn = loadImage("Linkdin.png");
  GitHb = loadImage("GhubL.png");
  Insta = loadImage("Insta.png");
  IllusR = loadImage("IllusR.png");

  logoAmazon      = loadImage("Amzn.png");
  logoABI         = loadImage("Abi Logo.png");
  logoCorona      = loadImage("Corona White Logo.png");
  logoHoegaarden  = loadImage("Hoegaarden Logo PMS.png");

  HWimg = loadImage("Haywards cover.png");

  // Karigar tile image (landscape card art)
  KRimg = loadImage("karigar-img/karigar-card.png", () => {}, () => {});
  KRgameImg = loadImage("Karigar Game preview.png", () => {}, () => {});

  // Mobile hero wave art (two pieces).
  wbTopRight = loadImage("wb-topright.png", () => {}, () => {});
  wbBottom   = loadImage("wb-bottom.png", () => {}, () => {});

  // Birdy fly-by assets.
  birdFrameA = loadImage("Birdy.png", () => {}, () => {});
  birdFrameB = loadImage("BirdyThree.png", () => {}, () => {});
  fontSuperDream = loadFont("Super Dream.ttf");
}

function setup() {
  calculateCanvasSize();

  // On mobile, cap pixel density at 2 (instead of the phone's native 3×): keeps
  // text crisp while roughly halving the pixel work vs. full retina.
  if (isMobile) pixelDensity(2);

  const cnv = createCanvas(canvasWidth, canvasHeight);
  const frame = document.querySelector(".canvas-frame");
  if (frame) cnv.parent(frame);
  syncCanvasTopMargin();

  initTheme();
  setupClouds();
  setupSkillWords();

  // Fewer stars on mobile to keep the frame rate smooth (600 → ~160).
  const starN = isMobile ? 160 : STAR_COUNT;
  for (let i = 0; i < starN; i++) {
    stars.push({
      x: random(width),
      y: random(height),
      size: random(1, 3),
      speed: random(0.05, 0.2)
    });
  }

  // Track the pointer in VIEWPORT (client) coords. p5's mouseX/mouseY only
  // update on mouse events, so during a pure wheel-scroll they go stale and the
  // custom cursor appears frozen. We keep the live client position here and map
  // it to canvas space each frame (see liveCursor()).
  window.addEventListener("pointermove", (e) => {
    ptrClientX = e.clientX;
    ptrClientY = e.clientY;
    ptrSeen = true;
  }, { passive: true });

  // Track scroll direction for the custom cursor's up/down arrow
  window.addEventListener("scroll", () => {
    let currentScrollY = window.scrollY;
    if (currentScrollY > lastScrollY) scrollDirection = "down";
    else if (currentScrollY < lastScrollY) scrollDirection = "up";
    lastScrollY = currentScrollY;
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => { scrollDirection = ""; }, 800);
  });

  if (!isMobile) noCursor(); // desktop draws a custom cursor; keep it on mobile

  // First birdy appears a few seconds after load (then random gaps thereafter).
  birdNextAt = millis() + 3500;

  // ── Mobile tap vs. scroll detection ──
  // A touch only counts as a tap (→ open project) if the finger barely moved
  // and the page didn't scroll between touchstart and touchend.
  let tStartX = 0, tStartY = 0, tStartScroll = 0, tMoved = false;
  window.addEventListener("touchstart", (e) => {
    if (!isMobile || !e.touches[0]) return;
    tStartX = e.touches[0].clientX;
    tStartY = e.touches[0].clientY;
    tStartScroll = window.scrollY || 0;
    tMoved = false;
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (!isMobile || !e.touches[0]) return;
    const dx = Math.abs(e.touches[0].clientX - tStartX);
    const dy = Math.abs(e.touches[0].clientY - tStartY);
    if (dx > 8 || dy > 8) tMoved = true;       // moved too much → it's a scroll/drag
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (!isMobile) return;
    if (onPageChrome(e.target)) return;        // tap on the header, not a card
    const scrolled = Math.abs((window.scrollY || 0) - tStartScroll) > 4;
    if (tMoved || scrolled) return;            // was a scroll, not a tap
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    const cnv = (typeof drawingContext !== "undefined") ? drawingContext.canvas : null;
    if (!cnv) return;
    const r = cnv.getBoundingClientRect();
    // Map the touch to p5 DRAWING space (width/height), NOT the retina pixel
    // buffer (cnv.width/height include pixelDensity, which would be 2-3× off).
    const scaleX = width / r.width;
    const scaleY = height / r.height;
    const cxp = (t.clientX - r.left) * scaleX;
    const cyp = (t.clientY - r.top) * scaleY;
    // Karigar game button first — opens the live game in a new tab.
    if (mobileGameArea &&
        cxp >= mobileGameArea.x && cxp <= mobileGameArea.x + mobileGameArea.w &&
        cyp >= mobileGameArea.y && cyp <= mobileGameArea.y + mobileGameArea.h) {
      window.open(mobileGameArea.url, "_blank", "noopener"); return;
    }
    for (const a of mobileCardAreas) {
      if (cxp >= a.x && cxp <= a.x + a.w && cyp >= a.y && cyp <= a.y + a.h) {
        window.location.href = a.link; return;
      }
    }
  }, { passive: true });
}

// Mobile layout kicks in below this viewport width (phones).
const MOBILE_BP = 768;
let isMobile = false;
// Mobile design-space width (logical px); the canvas scales this to the device.
const MOBILE_BASE_W = 430;
let mobileContentH = 0;   // computed in calculateCanvasSize() for mobile

function calculateCanvasSize() {
  isMobile = windowWidth < MOBILE_BP;

  if (isMobile) {
    // ── MOBILE: design space ≈ phone width, content reflows & stacks. ──
    const baseWidth = MOBILE_BASE_W;
    // Fit the design width to the viewport (minus small side padding).
    const sidePad = 0;
    scaleFactor = (windowWidth - sidePad) / baseWidth;
    // Content height is computed from the stacked layout (set after we know it).
    mobileContentH = mobileLayoutHeight();   // in design px
    canvasWidth = baseWidth * scaleFactor;
    canvasHeight = mobileContentH * scaleFactor;
    SKILL_TEXT_SIZE = 30 * scaleFactor;
    return;
  }

  // ── DESKTOP / TABLET: original fixed-aspect scaling. ──
  const baseWidth = 1600;
  // Height follows the real content bottom (last project bar + bottom wave art)
  // so there's no dead band before the footer. IllusR sits at
  // projectBarsBottom()+60 and is 650 tall; add a small margin.
  const baseHeight = desktopContentBottom();

  if (windowWidth < 1024) {
    scaleFactor = 0.6;
    canvasWidth = baseWidth * scaleFactor;
    canvasHeight = baseHeight * scaleFactor;
  } else if (windowWidth < 1440) {
    scaleFactor = 0.8;
    canvasWidth = baseWidth * scaleFactor;
    canvasHeight = baseHeight * scaleFactor;
  } else {
    scaleFactor = 1;
    canvasWidth = baseWidth;
    canvasHeight = baseHeight;
  }

  SKILL_TEXT_SIZE = 64 * scaleFactor;
}

// Push the in-flow canvas below the fixed header. On mobile the header wraps to
// two rows (taller than the static 72px), so measure its real height and clear
// it — keeps the top-right wave art fully visible instead of under the header.
let lastCanvasTopMargin = -1;
function syncCanvasTopMargin() {
  const section = document.querySelector(".canvas-section");
  if (!section) return;
  if (isMobile) {
    const headerEl = document.querySelector(".site-header");
    const h = headerEl ? Math.ceil(headerEl.getBoundingClientRect().height) : 72;
    const target = h - 2;                        // tuck the wave just under the header
    if (target !== lastCanvasTopMargin) {        // only touch the DOM on change
      section.style.marginTop = target + "px";
      lastCanvasTopMargin = target;
    }
  } else if (lastCanvasTopMargin !== 0) {
    section.style.marginTop = "";                // fall back to the CSS 72px
    lastCanvasTopMargin = 0;
  }
}

function windowResized() {
  calculateCanvasSize();
  resizeCanvas(canvasWidth, canvasHeight);
  syncCanvasTopMargin();
  
  skillWords = [];
  setupSkillWords();
  
  stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: random(width),
      y: random(height),
      size: random(1, 3) * scaleFactor,
      speed: random(0.05, 0.2)
    });
  }
}

function setupSkillWords() {
  textFont(font);
  textSize(SKILL_TEXT_SIZE);
  textAlign(LEFT, TOP);

  const skillText = "Product Design · UX / UI · Interaction Design · Design Systems · Prototyping · Branding & Visual Identity · AI-Driven Design · Illustration · ";
  
  const tokens = skillText.split(" ");
  let x = 0;

  for (const token of tokens) {
    const drawText = token + " ";
    const w = textWidth(drawText);
    const isInteractive = !["·", ""].includes(token);

    skillWords.push({
      label: drawText,
      text: token,
      x: x,
      y: 0,
      w: w,
      h: SKILL_TEXT_SIZE * 1.1,
      interactive: isInteractive,
      link: null
    });

    x += w;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MOBILE LAYOUT (phones < 768px). Everything reflows into a single column:
// hero → skill strip → "Selected Works" → stacked project cards (image on top,
// title + by-line + pills below). No hover needed; tapping a card opens it.
// ─────────────────────────────────────────────────────────────────────────────
let mobileCardAreas = [];   // screen-space tap targets {link, x, y, w, h}
let mobileGameArea = null;  // Karigar game button tap target (opens game in new tab)
let mStripOffset = 0;       // mobile skill-strip scroll position

function drawMobile() {
  syncCanvasTopMargin();                    // keep canvas clear of the wrapped header
  const sf = scaleFactor;
  const W = MOBILE_BASE_W;                 // design width
  const padX = M_PADX;
  const fg = themeColor("text");
  const lineCol = themeColor("star");

  // Stars behind the hero (fade out in light mode, like desktop).
  drawGalaxy();
  drawClouds(themeBlend);

  // ── Hero ──
  // (1) Top-right wave art, flush to the TOP edge (touching the header) and
  //     the right edge. Bigger.
  if (wbTopRight && wbTopRight.width) {
    const trW = 390 * sf;
    const trH = trW * (wbTopRight.height / wbTopRight.width);
    image(wbTopRight, width - trW, 0, trW, trH);
  }

  // (2) Title + intro.
  push();
  textFont(font);
  fill(fg[0], fg[1], fg[2]);
  textAlign(LEFT, TOP);
  textSize(46 * sf);
  text("ARTIST &", padX * sf, M_HERO_TOP * sf);
  text("DESIGNER", padX * sf, (M_HERO_TOP + 48) * sf);
  text("STORYTELLER", padX * sf, (M_HERO_TOP + 96) * sf);

  textFont(fontB);
  textSize(17 * sf);
  textLeading(23 * sf);
  fill(fg[0], fg[1], fg[2], 230);
  const introY = (M_HERO_TOP + 160) * sf;
  text("I craft experiences that are", padX * sf, introY);
  text("intuitive to use and easy to love.", padX * sf, introY + 23 * sf);
  pop();

  // (3) Full-width wave art below the text, above the strip.
  if (wbBottom && wbBottom.width) {
    const bW = width;                          // full width, edge to edge
    const bH = bW * (wbBottom.height / wbBottom.width);
    const bY = (M_HERO_TOP + M_HERO_H - 10) * sf - bH;  // sits just above the strip
    image(wbBottom, 0, bY, bW, bH);
  }

  // ── Skill strip (self-contained, measured at the actual mobile text size
  //    so it scrolls smoothly and wraps seamlessly) ──
  const stripY = (M_HERO_TOP + M_HERO_H - 10) * sf;
  const stripH = M_STRIP_H * sf;
  push();
  fill(255);
  stroke(15);
  strokeWeight(1.5 * sf);
  rect(0, stripY, width, stripH);
  noStroke();

  const mStripSize = 26 * sf;
  textFont(font);
  textSize(mStripSize);
  textAlign(LEFT, CENTER);
  // Build the repeating phrase + measure once per frame at current size.
  const phrase = "DESIGN \u00B7 UX / UI \u00B7 INTERACTION DESIGN \u00B7 DESIGN SYSTEMS \u00B7 PROTOTYPING \u00B7 BRANDING \u00B7 ILLUSTRATION \u00B7 ";
  const phraseW = textWidth(phrase);
  mStripOffset -= 1.1;                          // clean px/frame (not scale-tied)
  if (mStripOffset <= -phraseW) mStripOffset += phraseW;
  fill(15);
  const cy2 = Math.round(stripY + stripH / 2);  // whole-pixel baseline
  // Draw enough copies to cover the width; round x to avoid sub-pixel shimmer.
  let sx = mStripOffset;
  while (sx < width) {
    text(phrase, Math.round(sx), cy2);
    sx += phraseW;
  }
  pop();

  // ── "Selected Works" label + divider line ──
  push();
  textFont(fontB);
  textAlign(LEFT, BASELINE);
  textSize(20 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend), 200);
  const labelY = (mobileCardsTop() - 28) * sf;
  text("Selected Works", padX * sf, labelY);
  // Divider line under the label (full-width content inset).
  const lc = themeColor("star");
  stroke(lc[0], lc[1], lc[2], 150);
  strokeWeight(1.2 * sf);
  line(padX * sf, (mobileCardsTop() - 12) * sf, width - padX * sf, (mobileCardsTop() - 12) * sf);
  pop();

  // ── Project cards (image on top, text below) ──
  mobileCardAreas = [];
  mobileGameArea = null;
  const projects = projectList();
  let cardTop = mobileCardsTop();
  for (const p of projects) {
    drawMobileCard(p, cardTop);
    cardTop += M_CARD_H + cardExtraH(p) + M_CARD_GAP;
  }

  // Custom cursor is pointless on touch; draw nothing here.
}

// Count how many lines a string wraps to within maxW, mirroring p5's word-wrap.
// Must be called with the intended font/size already set (uses textWidth).
function wrappedLineCount(str, maxW) {
  const words = String(str).split(" ");
  let lines = 1, cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textWidth(test) > maxW && cur) { lines++; cur = w; }
    else { cur = test; }
  }
  return lines;
}

function drawMobileCard(p, topDesign) {
  const sf = scaleFactor;
  const W = MOBILE_BASE_W;
  const padX = M_PADX;
  const x0 = padX * sf;
  const cardW = (W - padX * 2) * sf;
  const topY = topDesign * sf;
  const fg = themeColor("text");
  const lineCol = themeColor("star");
  const tint = p.tint || [234, 255, 151];

  // Tap target = whole card.
  mobileCardAreas.push({ link: p.link, x: 0, y: topY, w: width, h: (M_CARD_H + cardExtraH(p)) * sf });

  // Image. Two modes per project:
  //   mCover = true  → EDGE-TO-EDGE (fill full width, crop top/bottom, clipped).
  //   otherwise      → CONTAIN (whole image shown, never cropped, may overlap
  //                    the lines). mScale/mOffY tune size & vertical nudge.
  const imgH = M_CARD_IMG_H * sf;
  if (p.img && p.img.width) {
    const iAspect = p.img.width / p.img.height;
    const mScale = p.mScale || 1;
    const mOffY = (p.mOffY || 0) * sf;

    if (p.mCover) {
      // Cover: fill full canvas width × band height, crop overflow, clip to band.
      // mTopInset (design px) starts the band below the top line so the image
      // sits under it instead of overlapping.
      const topInset = (p.mTopInset || 0) * sf;
      const bandTop = topY + topInset;
      const bandH = imgH - topInset;
      let iw = width, ih = iw / iAspect;
      if (ih < bandH) { ih = bandH; iw = ih * iAspect; }
      const ix = (width - iw) / 2;
      const iy = bandTop + (bandH - ih) / 2 + mOffY;
      push();
      drawingContext.save();
      drawingContext.beginPath();
      drawingContext.rect(0, bandTop, width, bandH);  // clip starts below the line
      drawingContext.clip();
      imageMode(CORNER);
      image(p.img, ix, iy, iw, ih);
      drawingContext.restore();
      pop();
    } else {
      // Contain: whole image, sized to band height × mScale, never cropped.
      let ih = imgH * mScale;
      let iw = ih * iAspect;
      if (iw > width) { iw = width * mScale; ih = iw / iAspect; }
      const ix = (width - iw) / 2;
      const iy = topY + (imgH - ih) / 2 + mOffY;
      push();
      imageMode(CORNER);
      image(p.img, ix, iy, iw, ih);
      pop();
    }
  }

  // ── Text block below the image. Title TOP-aligned; gaps are constant across
  //    all projects regardless of title/by-line line counts. ──
  const TITLE_SIZE = 38 * sf;
  const TITLE_LEAD = 40 * sf;
  const GAP_TITLE_BYLINE = 6 * sf;    // #1: tighter gap title → by-line
  const BYLINE_SIZE = 17 * sf;
  const BYLINE_LEAD = 22 * sf;
  const GAP_BYLINE_PILLS = 18 * sf;   // #2: constant gap by-line → pills

  let ty = topY + imgH + 24 * sf;
  // Title (may wrap to 2 lines for long names)
  push();
  textFont(font);
  textAlign(LEFT, TOP);
  textSize(TITLE_SIZE);
  textLeading(TITLE_LEAD);
  fill(fg[0], fg[1], fg[2]);
  text(p.title, x0, ty, cardW);
  const titleLines = wrappedLineCount(p.title, cardW);
  pop();

  // By-line — a tight constant gap below the title's last line.
  ty += titleLines * TITLE_LEAD + GAP_TITLE_BYLINE;
  push();
  textFont(fontB);
  textAlign(LEFT, TOP);
  textSize(BYLINE_SIZE);
  textLeading(BYLINE_LEAD);
  fill(fg[0], fg[1], fg[2], 210);
  text(p.byline, x0, ty, cardW, 120 * sf);
  // Count the ACTUAL wrapped line count (word-wrap, same as p5) so the pills
  // sit a constant gap below the real last line.
  const bylineLines = wrappedLineCount(p.byline, cardW);
  pop();

  // Pills — a constant gap below the by-line's actual last line.
  ty += bylineLines * BYLINE_LEAD + GAP_BYLINE_PILLS;
  push();
  textFont(fontCB);                  // #4: bold pill text (Courier New Bold)
  const pTextSize = 12 * sf;
  textSize(pTextSize);
  const padXp = 9 * sf, padYp = 5 * sf;
  const pH = pTextSize + padYp * 2;
  const pGap = 7 * sf;
  const pc = tint, ptxt = pillTextColor(pc);
  let px = x0, py = ty;
  for (const kw of p.keywords) {
    const pw = textWidth(kw) + padXp * 2;
    if (px + pw > x0 + cardW) { px = x0; py += pH + pGap; }
    noStroke();
    fill(pc[0], pc[1], pc[2]);
    rect(px, py, pw, pH, pH / 2);
    fill(ptxt[0], ptxt[1], ptxt[2]);   // #4: full opacity text
    textAlign(LEFT, CENTER);
    text(kw, px + padXp, py + pH / 2);
    px += pw + pGap;
  }
  const pillsBottom = py + pH;
  pop();

  // ── Karigar only: "Play the game" button under the pills (same format as the
  //    Karigar project page, but the play icon is the game-preview image). ──
  // All screen-space px below. `contentBottom` tracks where the divider goes.
  let contentBottom = pillsBottom;
  if (p.id === "karigar") {
    const bx = x0;                       // card left (already screen px)
    const bh = 60 * sf;                  // row height (no background block)
    const bTop = pillsBottom + 16 * sf;
    // Game preview image on the left (a bit bigger than the old icon).
    let iconW = 0;
    if (KRgameImg && KRgameImg.width) {
      const iconH = bh;                  // fill the row height
      iconW = iconH * (KRgameImg.width / KRgameImg.height);
      push();
      imageMode(CORNER);
      image(KRgameImg, bx, bTop, iconW, iconH);
      pop();
    }
    // "Play the game" text to the right of the icon.
    push();
    textFont(fontB); textSize(20 * sf); textAlign(LEFT, CENTER);
    fill(fg[0], fg[1], fg[2]);
    const labelX = bx + iconW + 14 * sf;
    text("Play the game here", labelX, bTop + bh / 2 - 2 * sf);
    const labelW = textWidth("Play the game here");
    pop();
    // Tap target spans the icon + label, checked before the card link.
    mobileGameArea = { x: bx, y: bTop, w: (iconW + 14 * sf + labelW), h: bh, url: KARIGAR_GAME_URL };
    contentBottom = bTop + bh;
  }

  // Divider line — a consistent gap below the pills/button (not tied to card
  // height), so the spacing is the same for every project.
  push();
  stroke(lineCol[0], lineCol[1], lineCol[2], 120);
  strokeWeight(1 * sf);
  const divY = contentBottom + 26 * sf;
  line(x0, divY, x0 + cardW, divY);
  pop();
}

function draw() {
  updateThemeBlend();
  background(...themeColor("bg"));

  if (isMobile) { drawMobile(); return; }

  drawGalaxy();

  // Clouds sit BEHIND everything in the hero (text, waves, girl). Drawn right
  // after the background so the hero art (WB.png, transparent sky) layers over
  // them. Fade in with light mode.
  drawClouds(themeBlend);

  textFont(font);
  textSize(160 * scaleFactor);
  fill(...themeColor("text"));
  text("ARTIST & DESIGNER", 20 * scaleFactor, 75 * scaleFactor);
  text("Storyteller", 130 * scaleFactor, 200 * scaleFactor);
  
  textFont(fontB);
  textSize(56 * scaleFactor);
  text("I craft experiences that are intuitive to use", 135 * scaleFactor, 280 * scaleFactor);
  text("and easy to love.", 285 * scaleFactor, 338 * scaleFactor);

  image(bgimg, 0, 0, width, 890 * scaleFactor);
  image(Starimg, 10 * scaleFactor, 135 * scaleFactor, 130 * scaleFactor, 130 * scaleFactor);
  image(Starimg, 910 * scaleFactor, 135 * scaleFactor, 130 * scaleFactor, 130 * scaleFactor);
  // Outline the two sparkle stars so they read against the light background.
  drawStarOutline(10 * scaleFactor, 135 * scaleFactor, 130 * scaleFactor);
  drawStarOutline(910 * scaleFactor, 135 * scaleFactor, 130 * scaleFactor);

  drawSkillWords();
  // (The "Brands I've worked with" section was removed.)

  contentPush = 0; // no brand-hover spring anymore

  // Fixed downward offset for the whole project section
  const projectsBaseOffset = 20 * scaleFactor;
  push();
  translate(0, contentPush + projectsBaseOffset);

  // Section label above the project bars (SIC-style), in Coolvetica.
  // Same color as the project by-lines: theme text at alpha 200.
  push();
  textFont(fontB);
  textAlign(LEFT, BASELINE);
  textSize(22 * scaleFactor);
  noStroke();
  // Dark mode: lime accent. Light mode: theme text (charcoal). Alpha stays 200.
  const swR = lerp(234, 28, themeBlend);
  const swG = lerp(255, 26, themeBlend);
  const swB = lerp(151, 22, themeBlend);
  fill(swR, swG, swB, 200);
  text("Selected Works", BAR_PADX * scaleFactor, (BAR_TOP - 18) * scaleFactor);
  pop();

  drawProjectBars(contentPush + projectsBaseOffset); // all projects as editorial bars
  updateAndDrawBird(themeBlend);                     // birdy fly-by (light mode: themeBlend→1)
  pop();

  let isHovering = false;
  let cursorLabel = "";   // overrides the default "SEE" for special targets

  // Karigar game preview → "PLAY" (checked first; it sits over the Karigar bar).
  if (gamePreviewArea &&
      mouseX >= gamePreviewArea.x && mouseX <= gamePreviewArea.x + gamePreviewArea.w &&
      mouseY >= gamePreviewArea.y && mouseY <= gamePreviewArea.y + gamePreviewArea.h) {
    isHovering = true;
    cursorLabel = "play";
  }

  // Perched birdy → play (triangle) cursor, since it opens the Birdy Game.
  if (birdHitArea &&
      mouseX >= birdHitArea.x && mouseX <= birdHitArea.x + birdHitArea.w &&
      mouseY >= birdHitArea.y && mouseY <= birdHitArea.y + birdHitArea.h) {
    isHovering = true;
    cursorLabel = "play";
  }

  if (false && window.brandAreas) {
    for (const a of window.brandAreas) {
      if (a && mouseX >= a.x && mouseX <= a.x + a.w &&
          mouseY >= a.y && mouseY <= a.y + a.h) {
        isHovering = true;
        break;
      }
    }
  }

  // Project bars: hovering any bar shows the pointer cursor.
  for (const a of barAreas) {
    if (mouseX >= a.x && mouseX <= a.x + a.w &&
        mouseY >= a.y && mouseY <= a.y + a.h) {
      isHovering = true;
      break;
    }
  }

  if (mouseX >= 1200 * scaleFactor && mouseX <= 1200 * scaleFactor + 60 * scaleFactor &&
      mouseY >= 1045 * scaleFactor && mouseY <= 1045 * scaleFactor + 60 * scaleFactor) {
    isHovering = true;
  }
  
  if (mouseX >= 1340 * scaleFactor && mouseX <= 1340 * scaleFactor + 65 * scaleFactor &&
      mouseY >= 1044 * scaleFactor && mouseY <= 1044 * scaleFactor + 65 * scaleFactor) {
    isHovering = true;
  }

  push();
  translate(0, contentPush + projectsBaseOffset);
  image(
    IllusR,
    0 * scaleFactor,
    (projectBarsBottom() + DESKTOP_ILLUS_OFFSET) * scaleFactor,  // sits just below the last bar
    1600 * scaleFactor, 
    DESKTOP_ILLUS_H * scaleFactor
  );
  pop();

  // Shared cursor: play-triangle over games (Karigar preview, perched bird),
  // eye over other clickable areas. Home passes the live-pointer position so the
  // cursor tracks during wheel-scroll (in-flow canvas).
  // Over the header: only its own links/buttons count, not the bars beneath it.
  if (pointerOnChrome) { isHovering = pointerOnControl; cursorLabel = ""; }
  { const lc = liveCursor(); drawPortfolioCursor(cursorLabel || (isHovering ? "eye" : ""), lc.x, lc.y); }
}

// (Custom cursor now lives in the shared cursor.js: drawPortfolioCursor.)

// 4-point sparkle (✦): outer points at r, concave inner points at innerR.
// Still used by drawStarOutline() for the decorative hero stars.
function drawSparkle(cx, cy, r, innerR) {
  push();
  translate(cx, cy);
  beginShape();
  for (let i = 0; i < 8; i++) {
    const ang = (PI / 4) * i - PI / 2;      // 8 vertices alternating out/in
    const rad = i % 2 === 0 ? r : innerR;
    vertex(cos(ang) * rad, sin(ang) * rad);
  }
  endShape(CLOSE);
  pop();
}

// Draw a stroked outline tracing a sparkle star image placed at (imgX, imgY)
// with the given box `size`. The outline strengthens in light mode (where the
// lime star is hard to see on cream) and fades out in dark mode.
function drawStarOutline(imgX, imgY, size) {
  const cx = imgX + size / 2;
  const cy = imgY + size / 2;
  const outer = size * 0.5;      // tips reach the image edges
  const inner = outer * 0.30;    // concave waist, matching the PNG shape
  const vis = themeBlend;        // only needed in light mode
  if (vis <= 0.001) return;
  push();
  noFill();
  stroke(40, 38, 32, 230 * vis);         // soft dark outline
  strokeWeight(2.2 * scaleFactor);
  strokeJoin(ROUND);
  drawSparkle(cx, cy, outer, inner);
  pop();
}

// ─────────────────────────────────────────────────────────────────────────────
// PROJECT DRAW FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

// Returns eased 0..1 reveal amount for a block at the given canvas-Y.
// Ramps from 0 to 1 as the block rises from the bottom of the viewport
// into the lower-middle of the screen.
function revealAmount(canvasY) {
  const screenY = canvasY - (window.scrollY || 0);
  const vh = window.innerHeight || height;
  const start = vh * 0.95; // begins revealing when block is near bottom
  const end = vh * 0.55;   // fully revealed by mid screen
  const t = constrain(map(screenY, start, end, 0, 1), 0, 1);
  // easeOutCubic for a smooth settle
  return 1 - pow(1 - t, 3);
}

// Draws a frosted-glass pill with a bold label centered inside.
// alpha 0..1 controls opacity as it emerges; angle tilts the whole pill.
function drawFrostedPill(cx, cy, label, alpha, angle) {
  if (alpha <= 0.01) return;
  push();
  translate(cx, cy);
  rotate(angle || 0);

  textFont(fontCB);
  textSize(22 * scaleFactor);
  textAlign(CENTER, CENTER);

  const padX = 26 * scaleFactor;
  const w = textWidth(label) + padX * 2;
  const h = 44 * scaleFactor;
  const a = 255 * alpha;

  // Soft drop shadow for lift
  noStroke();
  fill(0, 0, 0, 60 * alpha);
  rect(-w / 2, -h / 2 + 4 * scaleFactor, w, h, h / 2);

  // Frosted glass body: translucent white with a very subtle border
  fill(255, 255, 255, 42 * alpha);
  stroke(255, 255, 255, 55 * alpha);
  strokeWeight(0.8 * scaleFactor);
  rect(-w / 2, -h / 2, w, h, h / 2);

  // Subtle top highlight for the glassy sheen
  noStroke();
  fill(255, 255, 255, 30 * alpha);
  rect(-w / 2 + 2 * scaleFactor, -h / 2 + 2 * scaleFactor, w - 4 * scaleFactor, h * 0.42, h / 2);

  // Label
  noStroke();
  fill(234, 255, 151, a);
  text(label, 0, 0);
  pop();
}

// Generic keyword-pill system for any project.
//   id      : unique string key for latch state
//   imgArea : { x, y, w, h } of the project graphic (canvas coords)
//   pills   : [{ label, dx, dy, rot }]  (dx/dy are offsets in *base* px)
//   opts    : { originFracX, originFracY } fraction of imgArea for the hidden origin
// Pills are drawn BEFORE the image so they appear to emerge from behind it.
// They latch open on hover and reset when the section scrolls off-screen.
function drawKeywordPills(id, imgArea, pills, opts) {
  opts = opts || {};
  if (!pillState[id]) pillState[id] = { reveal: 0, open: false };
  const st = pillState[id];

  const hover =
    mouseX >= imgArea.x && mouseX <= imgArea.x + imgArea.w &&
    mouseY >= imgArea.y && mouseY <= imgArea.y + imgArea.h;
  if (hover) st.open = true;

  // Reset latch when the section scrolls out of the viewport
  const screenY = imgArea.y - (window.scrollY || 0);
  const vh = window.innerHeight || height;
  const onScreen = screenY > -imgArea.h && screenY < vh;
  if (!onScreen) st.open = false;

  st.reveal = lerp(st.reveal, st.open ? 1 : 0, 0.15);

  const originX = imgArea.x + imgArea.w * (opts.originFracX ?? 0.42);
  const originY = imgArea.y + imgArea.h * (opts.originFracY ?? 0.45);

  for (let i = 0; i < pills.length; i++) {
    const t = constrain(map(st.reveal, i * 0.10, 0.55 + i * 0.10, 0, 1), 0, 1);
    const ease = 1 - pow(1 - t, 3); // easeOutCubic
    const px = originX + ease * pills[i].dx * scaleFactor;
    const py = originY + ease * pills[i].dy * scaleFactor;
    drawFrostedPill(px, py, pills[i].label, ease, (pills[i].rot || 0) * ease);
  }
}

// ── Brands I've worked with ─────────────────────────────────────────────────
// A row of 4 logos on frosted plates. On hover a plate lifts/brightens and a
// frosted card with bullet pointers fades in below it.
function drawBrandLogos() {
  const brands = [
    {
      id: "amazon", img: logoAmazon, fit: 1.0,
      role: "Graphic & UX Designer",
      bullets: ["UX for 5+ global marketplaces",
                "Journey maps, flows, prototypes",
                "Streamlined UPI payment flows"]
    },
    {
      id: "abi", img: logoABI, fit: 1.0, cardW: 470,
      role: "Sr. Graphic Designer",
      bullets: ["Brand systems, typography & packaging",
                "Campaign toolkits",
                "Retail + digital campaigns"]
    },
    {
      id: "corona", img: logoCorona, fit: 1.25,
      role: "Sr. Graphic Designer",
      bullets: ["50+ festival visuals & spaces",
                "Immersive brand experiences",
                "Social media marketing"]
    },
    {
      id: "hoegaarden", img: logoHoegaarden, fit: 1.2,
      role: "Sr. Graphic Designer",
      bullets: ["Visual & experiential design",
                "Brand partnership storyboarding",
                "Social media marketing"]
    }
  ];

  // Section label with a one-time typewriter animation
  const labelFull = "//Brands I've worked with";
  const labelY = 1030 * scaleFactor;

  // Start typing once the label scrolls into view
  const labelScreenY = labelY - (window.scrollY || 0);
  const vh = window.innerHeight || height;
  if (!brandLabelStarted && labelScreenY < vh * 0.9 && labelScreenY > 0) {
    brandLabelStarted = true;
  }

  if (brandLabelStarted && brandLabelChars < labelFull.length) {
    brandLabelChars += 0.12; // typing speed (chars per frame)
  }

  const shownCount = Math.min(Math.floor(brandLabelChars), labelFull.length);
  let shown = labelFull.substring(0, shownCount);
  // blinking cursor while typing, and briefly after
  const typing = brandLabelChars < labelFull.length;
  const blink = floor(frameCount / 45) % 2 === 0;
  if (brandLabelStarted && (typing || blink)) shown += "_";

  const labelX = 90 * scaleFactor;
  const labelTextY = labelY + 24 * scaleFactor;  // text nudged down (logos stay on labelY)
  push();
  textFont(fontC);
  textSize(26 * scaleFactor);
  textAlign(LEFT, TOP);
  fill(234, 255, 151);
  text(shown, labelX, labelTextY);
  pop();

  // Measure the full label width (so logos start right after the sentence)
  push();
  textFont(fontC);
  textSize(26 * scaleFactor);
  const labelW = textWidth(labelFull);
  pop();

  // Layout: logos continue on the SAME line, right after the label text
  const plateW = 210 * scaleFactor;
  const plateH = 95 * scaleFactor;
  const gap = 16 * scaleFactor;                 // tight — reads as one line
  let startX = labelX + labelW + 50 * scaleFactor;
  // vertically center the logo row on the label's text line, nudged down a bit
  const plateY = labelY + 13 * scaleFactor - plateH / 2 + 28 * scaleFactor;

  for (let i = 0; i < brands.length; i++) {
    const b = brands[i];
    const px = startX + i * (plateW + gap);

    const hover =
      mouseX >= px && mouseX <= px + plateW &&
      mouseY >= plateY && mouseY <= plateY + plateH;

    // ease hover amount
    if (brandHover[b.id] === undefined) brandHover[b.id] = 0;
    brandHover[b.id] = lerp(brandHover[b.id], hover ? 1 : 0, 0.15);
    const h = brandHover[b.id];

    // store hit area for cursor logic
    b._area = { x: px, y: plateY, w: plateW, h: plateH };

    const lift = h * -8 * scaleFactor;

    // (No plate/box — just the logo. It still lifts & brightens slightly on hover.)

    // logo, contained within the plate area with padding, preserving aspect ratio
    if (b.img) {
      const pad = 22 * scaleFactor;
      const maxW = (plateW - pad * 2) * (b.fit || 1);
      const maxH = (plateH - pad * 2) * (b.fit || 1);
      const iw = b.img.width, ih = b.img.height;
      const scale = Math.min(maxW / iw, maxH / ih);
      const dw = iw * scale, dh = ih * scale;
      const dx = px + (plateW - dw) / 2;
      const dy = plateY + lift + (plateH - dh) / 2;
      push();
      tint(255, 255); // full opacity
      image(b.img, dx, dy, dw, dh);
      pop();
    }

    // hover card with role + bullet pointers
    if (h > 0.02) {
      // generous fixed width so the bullet text never gets cut off
      const cardW = (b.cardW || 380) * scaleFactor;
      // centered under the plate, but clamped to stay within the canvas
      let cardX = px + plateW / 2 - cardW / 2;
      cardX = constrain(cardX, 20 * scaleFactor, width - cardW - 20 * scaleFactor);
      const cardY = plateY + plateH + 14 * scaleFactor + lift;
      const cardH = 160 * scaleFactor;
      const a = h;

      push();
      noStroke();
      // soft shadow
      fill(0, 0, 0, 70 * a);
      rect(cardX, cardY + 4 * scaleFactor, cardW, cardH, 14 * scaleFactor);
      // lime-green card body for contrast
      fill(234, 255, 151, 255 * a);
      noStroke();
      rect(cardX, cardY, cardW, cardH, 14 * scaleFactor);

      const padX = 20 * scaleFactor;
      let ty = cardY + 14 * scaleFactor;

      // role subheading — black, bold
      noStroke();
      textFont(fontCB);
      textAlign(LEFT, TOP);
      textSize(15 * scaleFactor);
      fill(0, 0, 0, 220 * a);
      text(b.role, cardX + padX, ty);
      ty += 26 * scaleFactor;

      // bullets — black, readable (single line each)
      textFont(fontC);
      textSize(16 * scaleFactor);
      fill(0, 0, 0, 255 * a);
      for (const line of b.bullets) {
        text("• " + line, cardX + padX, ty);
        ty += 29 * scaleFactor;
      }
      pop();
    }
  }

  window.brandAreas = brands.map(b => b._area).filter(Boolean);
}

// Reusable glass project card.
// cfg = { x, y, w, h, img, keywords[], title, desc }
// Returns the hit-area {x,y,w,h} for click/hover routing.
function drawProjectCard(cfg) {
  const cardX = cfg.x, cardY = cfg.y, cardW = cfg.w, cardH = cfg.h;
  const r = 26 * scaleFactor;
  const textH = cardH - cardH * 0.74;

  const isOver =
    mouseX >= cardX && mouseX <= cardX + cardW &&
    mouseY >= cardY && mouseY <= cardY + cardH;

  // Eased hover state per card, so the zoom flows in/out instead of popping.
  const key = cfg.title || (cfg.x + "," + cfg.y);
  if (!cardHover[key]) cardHover[key] = 0;
  cardHover[key] = lerp(cardHover[key], isOver ? 1 : 0, 0.12);
  const t = cardHover[key];               // 0..1 eased hover amount
  const hover = t > 0.5;                   // for discrete color/label choices

  // smooth lift + zoom driven by the eased value
  const scaleAmt = 1 + 0.06 * t;
  const cw = cardW * scaleAmt;
  const ch = cardH * scaleAmt;
  const cx = cardX - (cw - cardW) / 2;
  const cy = cardY - (ch - cardH) / 2 - 12 * scaleFactor * t;

  push();

  // optional theme tint color (e.g. Interaction Design = yellow)
  const tint = cfg.tint;  // [r, g, b] or undefined

  // soft drop shadow (eased)
  noStroke();
  fill(0, 0, 0, lerp(80, 110, t));
  rect(cx, cy + 12 * scaleFactor, cw, ch, r);

  // hover glow around the card edges (themed color), fades in with t
  if (tint && t > 0.02) {
    push();
    drawingContext.shadowBlur = 34 * scaleFactor * t;
    drawingContext.shadowColor = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${0.9 * t})`;
    noFill();
    stroke(tint[0], tint[1], tint[2], 220 * t);
    strokeWeight(2 * scaleFactor);
    rect(cx, cy, cw, ch, r);
    drawingContext.shadowBlur = 0;   // reset so it doesn't bleed into later draws
    pop();
  }

  // body — frosted/translucent at rest, fills to SOLID tint color on hover (eased)
  if (tint) {
    fill(tint[0], tint[1], tint[2], lerp(40, 255, t));   // solid on hover
    stroke(tint[0], tint[1], tint[2], lerp(110, 255, t));
  } else {
    fill(255, 255, 255, lerp(48, 60, t));
    stroke(255, 255, 255, lerp(80, 110, t));
  }
  strokeWeight(1.1 * scaleFactor);
  rect(cx, cy, cw, ch, r);

  // top sheen (eased)
  noStroke();
  fill(255, 255, 255, lerp(55, 70, t));
  rect(cx + 4 * scaleFactor, cy + 4 * scaleFactor,
       cw - 8 * scaleFactor, ch * 0.10, r);
  fill(255, 255, 255, lerp(120, 150, t));
  rect(cx + r, cy + 3 * scaleFactor, cw - r * 2, 2.5 * scaleFactor, 2 * scaleFactor);

  const kwSize = 15 * scaleFactor;
  const kwPadX = 12 * scaleFactor;
  const kwPadY = 6 * scaleFactor;
  const kwGap = 8 * scaleFactor;
  const kwRowH = kwSize + kwPadY * 2;
  const kwRowGap = 8 * scaleFactor;
  const imgScale = cfg.imgScale || 1;
  const imgAr = cfg.img.width / cfg.img.height;

  // Helper: draw centered keyword-pill rows within [colX, colX+colW], starting at startY.
  // Returns the Y at the bottom of the last row.
  function drawPills(colX, colW, startY) {
    const cX = colX + colW / 2;
    const maxW = colW - 40 * scaleFactor;
    textFont(fontC); textSize(kwSize); textAlign(LEFT, CENTER);
    const rows = [];
    let row = [], rowW = 0;
    for (const kw of cfg.keywords) {
      const pillW = textWidth(kw) + kwPadX * 2;
      const addW = (row.length ? kwGap : 0) + pillW;
      if (row.length && rowW + addW > maxW) { rows.push({ items: row, w: rowW }); row = []; rowW = 0; }
      row.push({ kw, pillW });
      rowW += (row.length > 1 ? kwGap : 0) + pillW;
    }
    if (row.length) rows.push({ items: row, w: rowW });
    let yy = startY;
    for (const rw of rows) {
      let xx = cX - rw.w / 2;
      for (const it of rw.items) {
        push();
        // pill: no fill, bright lime border + text at rest → black on the solid tint on hover
        noFill();
        stroke(lerp(234, 0, t), lerp(255, 0, t), lerp(151, 0, t), 255);
        strokeWeight(0.8 * scaleFactor);
        rect(xx, yy, it.pillW, kwRowH, kwRowH / 2);
        noStroke();
        // pill text: bright lime → black on hover
        fill(lerp(234, 0, t), lerp(255, 0, t), lerp(151, 0, t), 255);
        text(it.kw, xx + kwPadX, yy + kwRowH / 2);
        pop();
        xx += it.pillW + kwGap;
      }
      yy += kwRowH + kwRowGap;
    }
    return yy - kwRowGap;
  }

  if (cfg.layout === "side") {
    // ── SIDE-BY-SIDE: a fully-visible tilted image on the left, a normal
    //    straight left-aligned content column on the right. ──
    const tilt = cfg.imgTilt !== undefined ? cfg.imgTilt : -0.1;
    const leftFrac = 0.44;                         // width share for the image side
    // fit the image (fully visible) into the left region, then scale
    const regionW = cw * leftFrac - 20 * scaleFactor;
    const regionH = ch - 60 * scaleFactor;
    let bw = regionW, bh = bw / imgAr;
    if (bh > regionH) { bh = regionH; bw = bh * imgAr; }
    bw *= imgScale; bh *= imgScale;
    const imgCx = cx + cw * leftFrac * 0.5 + (cfg.imgOffsetX || 0) * scaleFactor;
    const imgCy = cy + ch / 2 + (cfg.imgOffsetY || 0) * scaleFactor;
    push();
    translate(imgCx, imgCy);
    rotate(tilt);
    image(cfg.img, -bw / 2, -bh / 2, bw, bh);
    pop();

    // content column on the right — normal straight left-aligned block
    const colX = cx + cw * leftFrac + 14 * scaleFactor;
    const colRight = cx + cw - 24 * scaleFactor;
    const colW = colRight - colX;
    let yy = cy + 55 * scaleFactor;

    // keyword pills — left-aligned, wrap within the column
    // bright lime border + text at rest → black on the solid tint on hover
    textFont(fontC); textSize(kwSize); textAlign(LEFT, CENTER);
    let kx = colX;
    for (const kw of cfg.keywords) {
      const pillW = textWidth(kw) + kwPadX * 2;
      if (kx + pillW > colRight && kx > colX) { kx = colX; yy += kwRowH + kwRowGap; }
      push();
      noFill();
      stroke(lerp(234, 0, t), lerp(255, 0, t), lerp(151, 0, t), 255);
      strokeWeight(0.8 * scaleFactor);
      rect(kx, yy, pillW, kwRowH, kwRowH / 2);
      noStroke();
      fill(lerp(234, 0, t), lerp(255, 0, t), lerp(151, 0, t), 255);
      text(kw, kx + kwPadX, yy + kwRowH / 2);
      pop();
      kx += pillW + kwGap;
    }

    // divider under the pills
    let ty = yy + kwRowH + 18 * scaleFactor;
    stroke(255, 255, 255, 45);
    strokeWeight(0.8 * scaleFactor);
    line(colX, ty, colRight, ty);

    // title — left-aligned (cream → black on hover)
    ty += 18 * scaleFactor;
    noStroke();
    textFont(font); textSize(34 * scaleFactor); textAlign(LEFT, TOP);
    fill(lerp(248, 0, t), lerp(244, 0, t), lerp(236, 0, t));
    text(cfg.title, colX, ty, colW);
    const titleLines = textWidth(cfg.title) > colW ? 2 : 1;

    // description — left-aligned (cream → black on hover)
    ty += 40 * scaleFactor * titleLines + 16 * scaleFactor;
    textFont(fontB); textSize(20 * scaleFactor); textAlign(LEFT, TOP);
    fill(lerp(248, 0, t), lerp(244, 0, t), lerp(236, 0, t), lerp(220, 255, t));
    text(cfg.desc, colX, ty, colW, ch);

  } else if (cfg.imgBleed) {
    // ── STACKED, EDGE-TO-EDGE: image fills the full card width and bleeds to
    //    the top/side edges, clipped to the card's rounded top corners. ──
    const fw = cw * imgScale;
    const fh = fw / imgAr;
    const fx = cx + (cw - fw) / 2;
    const fy = cy + (cfg.imgOffsetY || 0) * scaleFactor;
    const imgBottom = fy + fh;
    push();
    // Clip to the card rectangle (rounded corners) so the image can't spill out.
    drawingContext.save();
    drawingContext.beginPath();
    if (typeof drawingContext.roundRect === "function") {
      drawingContext.roundRect(cx, cy, cw, ch, r);
    } else {
      drawingContext.rect(cx, cy, cw, ch); // fallback: square clip
    }
    drawingContext.clip();
    image(cfg.img, fx, fy, fw, fh);
    drawingContext.restore();
    pop();

    // divider
    stroke(255, 255, 255, 45);
    strokeWeight(0.8 * scaleFactor);
    line(cx + 20 * scaleFactor, imgBottom + 16 * scaleFactor,
         cx + cw - 20 * scaleFactor, imgBottom + 16 * scaleFactor);

    // keyword pills (centered rows)
    noStroke();
    let ky = drawPills(cx, cw, imgBottom + 30 * scaleFactor);

    // title
    let ty = ky + 16 * scaleFactor;
    const titleLead = 40 * scaleFactor;
    textFont(font); textSize(43 * scaleFactor); textAlign(CENTER, TOP);
    textLeading(titleLead);
    fill(lerp(248, 0, t), lerp(244, 0, t), lerp(236, 0, t));
    text(cfg.title, cx + cw / 2, ty);

    // description
    const titleLines = String(cfg.title).split("\n").length;
    ty += 46 * scaleFactor + (titleLines - 1) * titleLead;
    textFont(fontB); textSize(23 * scaleFactor); textAlign(CENTER, TOP);
    textLeading(28 * scaleFactor);
    fill(lerp(248, 0, t), lerp(244, 0, t), lerp(236, 0, t), lerp(220, 255, t));
    text(cfg.desc, cx + 30 * scaleFactor, ty, cw - 60 * scaleFactor, textH);

  } else {
    // ── STACKED (default): image top, content bottom ──
    const inset = 1 * scaleFactor;
    const topInset = 8 * scaleFactor;
    const fw = (cw - inset * 2) * imgScale;
    const fh = fw / imgAr;
    const fx = cx + (cw - fw) / 2;
    const fy = cy + topInset + (cfg.imgOffsetY || 0) * scaleFactor;
    const imgBottom = fy + fh;
    push();
    image(cfg.img, fx, fy, fw, fh);
    pop();

    // divider
    stroke(255, 255, 255, 45);
    strokeWeight(0.8 * scaleFactor);
    line(cx + 20 * scaleFactor, imgBottom + 16 * scaleFactor,
         cx + cw - 20 * scaleFactor, imgBottom + 16 * scaleFactor);

    // keyword pills (centered rows)
    noStroke();
    const centerX = cx + cw / 2;
    let ky = drawPills(cx, cw, imgBottom + 30 * scaleFactor);

    // title
    let ty = ky + 16 * scaleFactor;
    const titleLead = 40 * scaleFactor;   // tighter line spacing for 2-line titles
    textFont(font); textSize(43 * scaleFactor); textAlign(CENTER, TOP);
    textLeading(titleLead);
    // title: cream at rest → black on hover (readable on the solid tint)
    fill(lerp(248, 0, t), lerp(244, 0, t), lerp(236, 0, t));
    text(cfg.title, centerX, ty);

    // description — advance past however many title lines there are
    const titleLines = String(cfg.title).split("\n").length;
    ty += 46 * scaleFactor + (titleLines - 1) * titleLead;
    textFont(fontB); textSize(23 * scaleFactor); textAlign(CENTER, TOP);
    textLeading(28 * scaleFactor);   // normal spacing for the wrapped description
    // description: cream at rest → black on hover
    fill(lerp(248, 0, t), lerp(244, 0, t), lerp(236, 0, t), lerp(220, 255, t));
    text(cfg.desc, cx + 30 * scaleFactor, ty, cw - 60 * scaleFactor, textH);
  }

  pop();

  return { x: cardX, y: cardY, w: cardW, h: cardH };
}

// ─────────────────────────────────────────────────────────────────────────────
// PROJECT BARS — full-width editorial rows (SIC-style). Each project is a bar:
//   left  = big title + by-line
//   right = keyword pills + ↗ arrow AT REST; preview image ON HOVER
//           (pills also slide in from the left under the by-line on hover)
// Bars stack vertically with divider lines. Click → the project's page.
// ─────────────────────────────────────────────────────────────────────────────
const BAR_TOP = 1110;           // design-space y: first divider (under "Selected Works")
const BAR_H = 250;              // each bar's height (design space)
const BAR_PADX = 40;            // left/right inset

// ── MOBILE layout metrics (design px in the 430-wide mobile space) ──
const M_PADX = 22;              // side padding
const M_HERO_TOP = 70;          // hero text start
const M_HERO_H = 440;           // hero: title + intro + top-right art + bottom art
const M_STRIP_H = 54;           // skill strip height
const M_SECTION_LABEL_H = 70;   // "Selected Works" label block
const M_CARD_IMG_H = 240;       // project image height
const M_CARD_TEXT_H = 190;      // title + byline + pills area per card
const M_CARD_GAP = 28;          // gap between cards
const M_CARD_H = M_CARD_IMG_H + M_CARD_TEXT_H;  // full card height
const M_FOOT_PAD = 60;          // bottom breathing room
// Karigar's card is taller: it carries a "Play the game" button under the pills.
const M_KARIGAR_EXTRA_H = 76;   // 16 gap + 60 play-row (design px)
function cardExtraH(p) { return p && p.id === "karigar" ? M_KARIGAR_EXTRA_H : 0; }

// Total mobile content height (design px) for the canvas/spacer.
function mobileLayoutHeight() {
  const projects = projectList();
  const n = projects.length;
  const cardsTop = M_HERO_TOP + M_HERO_H + M_STRIP_H + M_SECTION_LABEL_H;
  const extra = projects.reduce((a, p) => a + cardExtraH(p), 0);
  return cardsTop + n * M_CARD_H + extra + (n - 1) * M_CARD_GAP + M_FOOT_PAD;
}
// Design-space y where the first mobile project card starts.
function mobileCardsTop() {
  return M_HERO_TOP + M_HERO_H + M_STRIP_H + M_SECTION_LABEL_H;
}
let barHover = {};              // eased 0..1 hover per project id
let barAreas = [];              // screen-space hit areas {id, link, x, y, w, h}
// The Karigar expanded bar shows a game-preview image that links to the live
// game (opens in a new tab). Screen-space rect set during draw; null when hidden.
const KARIGAR_GAME_URL = "https://ajdesignb.github.io/AJ-Github/Kaarigar/";
let gamePreviewArea = null;
let focusedProject = null;      // project id highlighted via keyboard focus

// Called from index.html when a project link gains/loses keyboard focus.
// Highlights that project (hover state) and scrolls its bar into view.
window.focusProject = function (id) {
  focusedProject = id;
  if (!id) return;
  // Compute the bar's design-space top, convert to page pixels, and scroll so
  // it sits comfortably in view.
  const projects = projectList();
  const idx = projects.findIndex((p) => p.id === id);
  if (idx < 0) return;
  const sf = (typeof scaleFactor !== "undefined") ? scaleFactor : 1;
  const barTopDesign = BAR_TOP + BAR_H * idx;
  const projectsBaseOffset = 20 * sf;
  // Canvas is in-flow; find its top in the document, then add the bar offset.
  const cnv = (typeof drawingContext !== "undefined") ? drawingContext.canvas : null;
  const canvasPageTop = cnv ? (cnv.getBoundingClientRect().top + window.scrollY) : 0;
  const barPageY = canvasPageTop + barTopDesign * sf + projectsBaseOffset;
  // Center the bar in the viewport.
  const target = barPageY - (window.innerHeight / 2) + (BAR_H * sf) / 2;
  window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
};

// The project list, in display order. imgKey references a loaded image global.
function projectList() {
  return [
    { id: "karigar",  link: karigarLink,  img: KRimg, tint: [128, 30, 43], mCover: true,
      title: "KAARIGAR", titleSize: 92,
      byline: "A pass-and-play card game that puts India's fading crafts in your hands",
      keywords: ["Game Design", "Interactive Art", "Storytelling", "Vibe Coding"] },
    { id: "balancing", link: balancingLink, img: BCimg, imgScale: 1.1,
      imgOffsetX: 15, imgOffsetY: -10, tint: [245, 201, 78],
      title: "BALANCING CONNECTIONS", titleSize: 92,
      byline: "Playful spatial interventions that turn campus quads into low-pressure spaces where students connect.",
      keywords: ["Human-Centered Design", "Spatial Systems", "Research", "UX"] },
    { id: "hosh", link: hoshLink, img: Hoshimg,
      imgScale: 1.6, imgOffsetX: 0, imgOffsetY: -35, imgBleed: true, tint: [217, 59, 48],
      mScale: 1.45, mOffY: -34,                // #8 mobile: bigger, nudged up more
      title: "ANGRY GOD'S DILEMMA", titleSize: 92,
      byline: "A reimagining of Tilism-e-Hoshruba that sparks reflection on identity, gender, and self-acceptance today.",
      keywords: ["Visual Storytelling", "Narrative Design", "Illustration", "Poetry"] },
    { id: "hastashilp", link: projectLink, img: HSimg,
      imgScale: 1.12, imgOffsetX: 0, imgOffsetY: 0, imgBleed: true, tint: [122, 216, 238],
      mScale: 1.08, mOffY: -2,                 // #7 mobile: smaller, slight top overlap
      title: "HASTASHILP", titleSize: 92,
      byline: "A card game that reconnects young adults with India's 500+ traditional crafts through learning-through-play.",
      keywords: ["Game Design", "Cultural Heritage", "Systems Design", "Illustration"] },
    { id: "soundaid", link: soundaidLink, img: SAimg,
      imgScale: 1.25, imgOffsetX: 120, imgOffsetY: 0, tint: [245, 201, 78],
      mScale: 1.15,                            // #6 mobile: bigger
      title: "SOUND AID", titleSize: 92,
      byline: "Sound-based interactions that help people with visual impairments navigate complex spaces with confidence.",
      keywords: ["Accessibility", "Auditory UX", "Prototyping", "User Testing"] },
    { id: "tyib", link: tyibLink, img: TYimg,
      imgScale: 0.9, imgOffsetX: 0, imgOffsetY: 4, imgBleed: true, tint: [243, 168, 71],
      mScale: 0.94, mOffY: 16,                 // mobile: wide art, keep side margins, sit lower
      title: "THIS YEAR IN BOOKS", titleSize: 92,
      byline: "Amazon India's year-end books storefront, designed as a newspaper.",
      keywords: ["Product Design", "Art Direction", "Motion", "E-commerce"] },
    { id: "haywards", link: haywardsLink, img: HWimg, tint: [244, 148, 193], mCover: true, mTopInset: 28,
      title: "HAYWARDS", titleSize: 92,
      byline: "A modern-retro rebrand of Haywards 5000 packaging — bringing back the old with a fresh twist, a la The Archies.",
      keywords: ["Branding", "Packaging", "Typography"] },
    { id: "daredevil", link: daredevilLink, img: DDimg,
      imgScale: 1.3, imgOffsetX: 120, imgOffsetY: 0, imgBleed: true, tint: [244, 148, 193],
      mScale: 1.12,                            // mobile: slightly bigger
      title: "DAREDEVIL BREWING CO.", titleSize: 92,
      byline: "A bold visual identity and packaging system that gives the Daredevil beer brand a striking shelf presence.",
      keywords: ["Branding", "Packaging Design", "Visual Identity", "Logo"] },
    { id: "moments", link: momentsLink, img: MAimg,
      imgScale: 1.25, imgOffsetX: 0, imgOffsetY: -30, imgBleed: true, tint: [245, 201, 78],
      mScale: 1.0, mOffY: -18,                 // #5 mobile: overlap top, no crop
      title: "MOMENTS APP", titleSize: 92,
      byline: "An AI-first wellness app that reframes idle screen time into moments of mindfulness and resilience.",
      keywords: ["AI-Native", "Product Design", "Preventive Wellness"] },
    { id: "print", link: printLink, img: PPimg,
      imgScale: 1.32, imgOffsetX: 0, imgOffsetY: 0, imgBleed: true, tint: [224, 102, 59],
      mScale: 1.0,                             // #9 mobile: contain-fit (no crop)
      title: "PRINT PRODUCTION", titleSize: 92,
      byline: "A research-led book documenting Bangalore's dense print-workshop ecosystem, with real print samples.",
      keywords: ["Print Design", "Research", "Editorial", "Field Study"] },
    { id: "mercedes", link: "mercedesbens.html", img: MBimg,
      imgScale: 1.35, imgOffsetX: 0, imgOffsetY: 0, imgBleed: true, tint: [245, 201, 78],
      title: "MERCEDES BENZ R&D", titleSize: 92,
      byline: "A reimagined Mercedes-AMG Track Pace app that turns racing data into shareable, emotional stories.",
      keywords: ["Product Design", "Interaction Design", "Automotive", "Concept"] }
  ];
}

let bleedQueue = [];  // bleed images deferred to draw on top of all divider lines

// Draw all project bars stacked; offsetY is the content push (for hit areas).
function drawProjectBars(offsetY) {
  barAreas = [];
  bleedQueue = [];
  gamePreviewArea = null;
  const projects = projectList();
  let topY = BAR_TOP;
  for (const p of projects) {
    drawProjectBar(p, topY, offsetY);
    topY += BAR_H;
  }
  // A closing divider under the last bar.
  const x0 = BAR_PADX * scaleFactor;
  const x1 = (1600 - BAR_PADX) * scaleFactor;
  const lineCol = themeColor("star");
  push();
  stroke(lineCol[0], lineCol[1], lineCol[2], 150);
  strokeWeight(1.2 * scaleFactor);
  line(x0, topY * scaleFactor, x1, topY * scaleFactor);
  pop();

  // Second pass: bleed images, drawn ON TOP of every divider line.
  for (const b of bleedQueue) {
    push();
    imageMode(CORNER);
    tint(255, 255 * b.h);
    image(b.img, b.x, b.y, b.w, b.hgt);
    pop();
  }
}

// The bottom-most design-space y of the stacked bars (for canvas sizing etc.)
function projectBarsBottom() {
  return BAR_TOP + BAR_H * projectList().length;
}

// Design-space y where desktop content ends: the bottom wave art (IllusR) sits
// at projectBarsBottom()+60 and is 650 tall. Small margin so the footer starts
// right after it with no empty gap.
const DESKTOP_ILLUS_OFFSET = 60;   // IllusR top, below the last bar (matches draw)
const DESKTOP_ILLUS_H = 650;       // IllusR height (matches draw)
const DESKTOP_BOTTOM_MARGIN = 10;
function desktopContentBottom() {
  return projectBarsBottom() + DESKTOP_ILLUS_OFFSET + DESKTOP_ILLUS_H + DESKTOP_BOTTOM_MARGIN;
}

function drawProjectBar(p, topYDesign, offsetY) {
  const x0 = BAR_PADX * scaleFactor;
  const x1 = (1600 - BAR_PADX) * scaleFactor;
  const barTopY = topYDesign * scaleFactor;
  const barH = BAR_H * scaleFactor;

  // Hover detection over the whole bar.
  const screenTop = barTopY + offsetY;
  // Active if hovered by mouse OR focused via the keyboard nav.
  const isOver =
    (!pointerOnChrome &&
     mouseX >= x0 && mouseX <= x1 &&
     mouseY >= screenTop && mouseY <= screenTop + barH) ||
    (focusedProject === p.id);
  if (barHover[p.id] === undefined) barHover[p.id] = 0;
  barHover[p.id] = lerp(barHover[p.id], isOver ? 1 : 0, 0.12);
  const h = barHover[p.id];
  barAreas.push({ id: p.id, link: p.link, x: x0, y: screenTop, w: x1 - x0, h: barH });

  const fg = themeColor("text");
  const lineCol = themeColor("star");
  // Keyboard-focus glow amount (0 unless this project is focused).
  const focusGlow = (focusedProject === p.id) ? h : 0;
  const glowTint = p.tint || [234, 255, 151];

  // Top divider line.
  push();
  stroke(lineCol[0], lineCol[1], lineCol[2], 150);
  strokeWeight(1.2 * scaleFactor);
  line(x0, barTopY, x1, barTopY);
  pop();
  // Top line glows in the project color when keyboard-focused.
  if (focusGlow > 0.01) drawGlowLine(x0, x1, barTopY, glowTint, focusGlow);
  // Bottom line glow (the normal bottom line is drawn by the next bar's top
  // line / the closing divider; we overlay the glow here).
  if (focusGlow > 0.01) drawGlowLine(x0, x1, barTopY + barH, glowTint, focusGlow);

  // ── Title + by-line (left, always) ──
  push();
  const cy = barTopY + barH * 0.46;
  textFont(font);
  textAlign(LEFT, BASELINE);
  textSize((p.titleSize || 110) * scaleFactor);
  // On hover/focus the title shifts toward lime — dark mode ONLY (the amount is
  // scaled by (1 - themeBlend) so it has no effect in light mode).
  const titleLime = h * (1 - themeBlend);
  fill(
    lerp(fg[0], 234, titleLime),
    lerp(fg[1], 255, titleLime),
    lerp(fg[2], 151, titleLime)
  );
  text(p.title, x0, cy);
  textFont(fontB);
  textSize(26 * scaleFactor);
  fill(fg[0], fg[1], fg[2], 200);
  const bylineY = cy + 38 * scaleFactor;
  text(p.byline, x0, bylineY);
  pop();

  // ── Hover: pills slide in from the left, under the by-line ──
  if (h > 0.01) {
    push();
    textFont(fontC);
    const pTextSize = 18 * scaleFactor;
    textSize(pTextSize);
    const pPadX = 12 * scaleFactor;
    const pPadY = 6 * scaleFactor;
    const pH = pTextSize + pPadY * 2;
    const pGap = 10 * scaleFactor;
    const slide = (1 - h) * -60 * scaleFactor;
    let px = x0 + slide;
    const py = bylineY + 22 * scaleFactor;
    const pc = p.tint || [234, 255, 151];       // pill fill = project color
    const ptxt = pillTextColor(pc);             // readable text color on that fill
    for (const kw of p.keywords) {
      const pw = textWidth(kw) + pPadX * 2;
      noStroke();
      fill(pc[0], pc[1], pc[2], 230 * h);
      rect(px, py, pw, pH, pH / 2);
      fill(ptxt[0], ptxt[1], ptxt[2], 255 * h);
      textAlign(LEFT, CENTER);
      text(kw, px + pPadX, py + pH / 2);
      px += pw + pGap;
    }
    pop();
  }

  // ── Right side: pills + arrow AT REST (fade out on hover) ──
  const restVis = 1 - h;
  if (restVis > 0.01) {
    push();
    textFont(fontC);
    const pillTextSize = 19 * scaleFactor;
    textSize(pillTextSize);
    const padX = 12 * scaleFactor;
    const padY = 7 * scaleFactor;
    const pillH = pillTextSize + padY * 2;
    const pillGap = 10 * scaleFactor;
    // Split keywords into two balanced rows, right-aligned.
    const kw = p.keywords;
    const mid = Math.ceil(kw.length / 2);
    const rows = [kw.slice(0, mid), kw.slice(mid)];
    let py = barTopY + 40 * scaleFactor;
    for (const row of rows) {
      if (row.length === 0) continue;
      let widths = row.map(k => textWidth(k) + padX * 2);
      let rowW = widths.reduce((a, b) => a + b, 0) + pillGap * (row.length - 1);
      let px = x1 - rowW;
      const pc = p.tint || [234, 255, 151];     // pill fill = project color
      const ptxt = pillTextColor(pc);
      for (let i = 0; i < row.length; i++) {
        const pw = widths[i];
        noStroke();
        fill(pc[0], pc[1], pc[2], 230 * restVis);
        rect(px, py, pw, pillH, pillH / 2);
        fill(ptxt[0], ptxt[1], ptxt[2], 255 * restVis);
        textAlign(LEFT, CENTER);
        text(row[i], px + padX, py + pillH / 2);
        px += pw + pillGap;
      }
      py += pillH + pillGap;
    }
    // Arrow (drawn, not a glyph) under the pills, right-aligned.
    const aLen = 32 * scaleFactor;
    const ax2 = x1;
    const ay2 = py + 8 * scaleFactor;
    const ax1 = ax2 - aLen;
    const ay1 = ay2 + aLen;
    const head = 10 * scaleFactor;
    push();
    stroke(fg[0], fg[1], fg[2], 255 * restVis);
    strokeWeight(2.4 * scaleFactor);
    strokeCap(ROUND);
    line(ax1, ay1, ax2, ay2);
    line(ax2, ay2, ax2 - head, ay2);
    line(ax2, ay2, ax2, ay2 + head);
    pop();   // close the arrow push
    pop();   // close the outer pills push (this was missing → transform leak)
  }

  // ── Karigar only: game-preview image in the MIDDLE of the bar (nudged toward
  //    the right preview), fades/slides in on hover. Links to the live game. ──
  if (p.id === "karigar" && h > 0.01 && KRgameImg && KRgameImg.width) {
    const inset = 18 * scaleFactor;
    const gH = (barH - inset * 2);                       // fit the bar height
    const gW = gH * (KRgameImg.width / KRgameImg.height);
    // Center of the bar, then shift right so it sits closer to the right preview.
    const barMidX = (x0 + x1) / 2;
    const shiftRight = (x1 - x0) * 0.18;                 // nudge toward the right image
    const gX = barMidX - gW / 2 + shiftRight + (1 - h) * 40 * scaleFactor;
    const gY = barTopY + (barH - gH) / 2;
    push();
    // soft drop shadow so it reads as a distinct, tappable tile
    drawingContext.save();
    drawingContext.shadowColor = `rgba(0,0,0,${0.45 * h})`;
    drawingContext.shadowBlur = 18 * scaleFactor;
    drawingContext.shadowOffsetY = 6 * scaleFactor;
    imageMode(CORNER);
    tint(255, 255 * h);
    image(KRgameImg, gX, gY, gW, gH);
    drawingContext.restore();
    pop();
    // Screen-space hit area: the image is drawn in content space (offset by
    // offsetY via the caller's translate), so add offsetY to get screen y.
    gamePreviewArea = { x: gX, y: gY + offsetY, w: gW, h: gH, url: KARIGAR_GAME_URL };
  }

  // ── Preview image on the far right (fade + slide in on hover) ──
  if (h > 0.01 && p.img && p.img.width) {
    const inset = 6;                           // small gap to the top/bottom lines
    // Scale up a touch so the artwork fills the bar height (closes the top gap
    // that some source images have from built-in whitespace).
    const imgScale = p.imgScale || 1;
    const imgH = (BAR_H - inset * 2) * imgScale * scaleFactor;
    const imgW = imgH * (p.img.width / p.img.height);
    // Center the (possibly oversized) image vertically within the bar, then
    // apply optional per-project nudges (imgOffsetX/imgOffsetY, design px;
    // +X = right, +Y = down).
    const offX = (p.imgOffsetX || 0) * scaleFactor;
    const offY = (p.imgOffsetY || 0) * scaleFactor;
    const imgY = barTopY + (barH - imgH) / 2 + offY;
    const rightX = x1 - imgW + (1 - h) * 40 * scaleFactor + offX;
    if (p.imgBleed) {
      // Defer to the second pass so it draws on top of all divider lines.
      bleedQueue.push({ img: p.img, x: rightX, y: imgY, w: imgW, hgt: imgH, h });
    } else {
      push();
      // Clip to the bar so an oversized image can't bleed into the next project.
      drawingContext.save();
      drawingContext.beginPath();
      drawingContext.rect(x0, barTopY, x1 - x0, barH);
      drawingContext.clip();
      imageMode(CORNER);
      tint(255, 255 * h);
      image(p.img, rightX, imgY, imgW, imgH);
      drawingContext.restore();
      pop();
    }
  }
}

// Draw a glowing horizontal line (top/bottom divider of a focused project).
function drawGlowLine(x0, x1, y, tint, amt) {
  push();
  drawingContext.save();
  drawingContext.shadowBlur = 16 * scaleFactor * amt;
  drawingContext.shadowColor = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${0.95 * amt})`;
  stroke(tint[0], tint[1], tint[2], 255 * amt);
  strokeWeight(2.5 * scaleFactor);
  line(x0, y, x1, y);
  drawingContext.shadowBlur = 0;
  drawingContext.restore();
  pop();
}

// ─────────────────────────────────────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

function drawGalaxy() {
  noStroke();
  // Stars belong to dark mode: fade them out as we blend to light.
  const starVis = 1 - themeBlend;
  if (starVis <= 0.001) return;
  const sc = themeColor("star");
  fill(sc[0], sc[1], sc[2], 255 * starVis);

  for (let s of stars) {
    // Cheaper twinkle on mobile (no per-star random() every frame).
    const twinkle = isMobile ? 0 : random(-0.3, 0.3);
    const starSize = max(0.5, s.size + twinkle);
    circle(s.x, s.y, starSize);
    s.y += s.speed;
    if (s.y > height) {
      s.y = 0;
      s.x = isMobile ? s.x : random(width);
    }
  }

  // Occasional subtle shooting star (dark mode only, honors reduce-motion).
  updateAndDrawShootingStars(starVis);
}

// ── Shooting stars ────────────────────────────────────────────────────────────
// A bright head with a short fading trail streaks across the galaxy. Rare: one
// appears a few seconds after load, then at long random gaps.
let shootingStars = [];
let shootStarNextAt = 0;
let shootStarSeeded = false;

function updateAndDrawShootingStars(starVis) {
  if (PREFERS_REDUCED_MOTION) return;          // respect reduced motion
  if (starVis <= 0.5) {                         // not in dark mode → reset timer
    shootStarSeeded = false;
    shootingStars.length = 0;
    return;
  }
  const now = millis();
  if (!shootStarSeeded) {                        // first one soon after load
    shootStarNextAt = now + random(1200, 2500);
    shootStarSeeded = true;
  }
  // Spawn when due and none currently active (keeps it to one at a time).
  if (now >= shootStarNextAt && shootingStars.length === 0) {
    // Spawn within the VISIBLE hero band (what's on screen now), near the top,
    // so the streak reads in the galaxy area above the waves.
    const scrollY = window.scrollY || 0;
    const vh = window.innerHeight || height;
    const bandTop = scrollY + vh * 0.05;
    const bandBot = scrollY + vh * 0.38;        // tighter to the upper hero
    const fromLeft = random() < 0.5;
    const startX = fromLeft ? random(0, width * 0.4) : random(width * 0.6, width);
    const startY = random(bandTop, bandBot);
    const speed = random(12, 18) * (isMobile ? 1.7 : 1); // faster on phones
    const ang = (fromLeft ? 1 : -1) * random(0.3, 0.5); // shallow downward diagonal
    shootingStars.push({
      x: startX, y: startY,
      vx: Math.cos(ang) * speed * (fromLeft ? 1 : -1),
      vy: Math.sin(ang) * speed,
      life: 1
    });
    // A little more frequent (still occasional, one at a time).
    shootStarNextAt = now + random(2200, 4500);
  }

  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const ss = shootingStars[i];
    ss.x += ss.vx;
    ss.y += ss.vy;
    ss.life -= 0.016;
    const a = Math.max(0, ss.life) * starVis;
    if (ss.life <= 0 || ss.x < -80 || ss.x > width + 80 || ss.y > height + 80) {
      shootingStars.splice(i, 1);
      continue;
    }
    // Size scale: phones a bit smaller than desktop.
    const szf = isMobile ? 0.65 : scaleFactor;
    // Trail: a short gradient line behind the head, fading to transparent.
    const tlen = velLen(ss.vx, ss.vy) * 6;
    const tx = ss.x - (ss.vx / velLen(ss.vx, ss.vy)) * tlen;
    const ty = ss.y - (ss.vy / velLen(ss.vx, ss.vy)) * tlen;
    push();
    const g = drawingContext.createLinearGradient(ss.x, ss.y, tx, ty);
    g.addColorStop(0, `rgba(255,255,255,${Math.min(1, 1.0 * a)})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    drawingContext.strokeStyle = g;
    drawingContext.lineWidth = 2.6 * szf;
    drawingContext.lineCap = "round";
    drawingContext.beginPath();
    drawingContext.moveTo(ss.x, ss.y);
    drawingContext.lineTo(tx, ty);
    drawingContext.stroke();
    // Bright head with a real glow (shadowBlur) + wide halo + hot core.
    noStroke();
    drawingContext.shadowColor = `rgba(255,255,255,${0.95 * a})`;
    drawingContext.shadowBlur = 16 * szf;
    fill(255, 255, 255, 180 * a);
    circle(ss.x, ss.y, 9 * szf);
    fill(255, 255, 255, 255 * a);
    circle(ss.x, ss.y, 4.2 * szf);
    drawingContext.shadowBlur = 0;
    pop();
  }
}

function velLen(x, y) { return Math.max(0.0001, Math.hypot(x, y)); }

function drawSkillWords() {
  if (totalWidth === 0) {
    textFont(font);
    textSize(SKILL_TEXT_SIZE);
    for (const word of skillWords) {
      totalWidth += word.w;
    }
  }

  let stripY = 920 * scaleFactor;
  let stripHeight = SKILL_TEXT_SIZE * 1;
  push();
  fill(255);
  stroke(15);                       // black outline on the white strip
  strokeWeight(2 * scaleFactor);
  rect(0, stripY, width, stripHeight);
  pop();

  scrollOffset -= scrollSpeed;
  if (scrollOffset <= -totalWidth) {
    scrollOffset = 0;
  }

  textFont(font);
  textAlign(LEFT, CENTER); 
  textSize(SKILL_TEXT_SIZE);

  let currentX = scrollOffset;

  for (let repeat = 0; repeat < 2; repeat++) {
    for (const word of skillWords) {
      const wordX = currentX + word.x + (repeat * totalWidth);
      const wordY = stripY + stripHeight / 2;
      
      if (wordX + word.w > 0 && wordX < width) {
        fill(15);
        text(word.label, wordX, wordY);
        word.displayX = wordX;
        word.displayY = wordY;
      }
    }
  } 
}

// ─────────────────────────────────────────────────────────────────────────────
// MOUSE
// ─────────────────────────────────────────────────────────────────────────────

// True when the pointer is on the site header (or any real link/button laid
// over the canvas). The header is see-through glass, so the canvas keeps
// drawing under it, but clicks and hovers there must not reach the projects.
function onPageChrome(el) {
  return !!(el && el.closest && el.closest(".site-header, a, button, input, select, textarea, label"));
}
let pointerOnChrome = false, pointerOnControl = false;
window.addEventListener("pointermove", (e) => {
  pointerOnChrome = onPageChrome(e.target);
  pointerOnControl = !!(e.target && e.target.closest && e.target.closest("a, button"));
}, { passive: true });
window.addEventListener("pointerleave", () => { pointerOnChrome = false; });

function mousePressed(e) {
  // Mobile taps are handled by the touchstart/touchend listeners (which can tell
  // a real tap from a scroll), so skip all canvas hit-testing here on mobile.
  if (isMobile) return;
  // A click on the frosted header (theme toggle, nav, clock…) belongs to the
  // header only — never to the project drawn underneath it.
  if (onPageChrome(e && e.target)) return;

  // Perched birdy — opens the Birdy Game in a new tab (checked before bars).
  if (birdHitArea &&
      mouseX >= birdHitArea.x && mouseX <= birdHitArea.x + birdHitArea.w &&
      mouseY >= birdHitArea.y && mouseY <= birdHitArea.y + birdHitArea.h) {
    window.open(birdyGameLink, "_blank", "noopener,noreferrer"); return;
  }

  // Karigar game preview — takes priority over the bar's page link; opens the
  // live game in a new tab.
  if (gamePreviewArea &&
      mouseX >= gamePreviewArea.x && mouseX <= gamePreviewArea.x + gamePreviewArea.w &&
      mouseY >= gamePreviewArea.y && mouseY <= gamePreviewArea.y + gamePreviewArea.h) {
    window.open(gamePreviewArea.url, "_blank", "noopener"); return;
  }

  // Project bars — click anywhere on a bar → its page.
  for (const a of barAreas) {
    if (mouseX >= a.x && mouseX <= a.x + a.w &&
        mouseY >= a.y && mouseY <= a.y + a.h) {
      window.location.href = a.link; return;
    }
  }

  // Skill words
  for (const word of skillWords) {
    if (word.link && word.displayX !== undefined &&
        mouseX >= word.displayX && mouseX <= word.displayX + word.w &&
        mouseY >= word.displayY && mouseY <= word.displayY + word.h) {
      window.location.href = word.link; return;
    }
  }

  // LinkedIn icon
  if (mouseX >= 1200 * scaleFactor && mouseX <= 1200 * scaleFactor + 60 * scaleFactor &&
      mouseY >= 1045 * scaleFactor && mouseY <= 1045 * scaleFactor + 60 * scaleFactor) {
    window.open('https://www.linkedin.com/in/aashi-jain29/', '_blank'); return;
  }

  // Instagram icon
  if (mouseX >= 1340 * scaleFactor && mouseX <= 1340 * scaleFactor + 65 * scaleFactor &&
      mouseY >= 1044 * scaleFactor && mouseY <= 1044 * scaleFactor + 65 * scaleFactor) {
    window.open('https://www.instagram.com/aashij__', '_blank'); return;
  }

}