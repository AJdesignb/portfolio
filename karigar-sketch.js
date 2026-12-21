// ─────────────────────────────────────────────────────────────────────────────
// KARIGAR — case-study page sketch (viewport-canvas layout, same system as the
// other project pages). A fixed p5 canvas sits behind the header/footer; an
// invisible spacer (injected below) gives the page its real scroll height.
// ─────────────────────────────────────────────────────────────────────────────

let font;
let fontB;

let stars = [];
// Clouds (light-mode only; drift across the TOP of the frame)
let cloudImgs = [];
let clouds = [];
const CLOUD_COUNT = 5;
const CLOUD_BAND_TOP = -40;
const CLOUD_BAND_BOTTOM = 160;
const STAR_COUNT = 600;

// Custom cursor scroll-direction tracking
let lastScrollY = 0;
let scrollDirection = "";
let scrollTimeout;

let scaleFactor = 1;
let canvasWidth = 1600;          // logical content width (design space)

// ── Layout constants (design space, 1600px wide) ─────────────────────────────
const SLIDE_W = 1600;            // full-width slides
const SLIDE_H = 900;             // 16:9 (slides are 1600×900)
const SLIDE_GAP = 40;            // vertical gap between slides
const CONTENT_TOP = 560;         // where the first slide starts (below title block)

// ── Mobile layout (phones < 768px): full-bleed, stacked, bigger. ─────────────
const MOBILE_BP = 768;
let isMobile = false;
const MW = 430;                  // mobile design-space width
const M_PADX = 22;               // hero side padding (slides are full-bleed)
const M_HERO_TOP = 150;          // hero text start (design px) — clears the fixed header
const M_SLIDE_GAP = 10;          // small gap between full-bleed slides
let mHeroH = 560;                // hero block height (computed in draw)

// The live game (separate GitHub repo).
const PLAY_URL = "https://ajdesignb.github.io/AJ-Github/Kaarigar/";
// The case-study / research paper (PDF in the project root; spaces URL-encoded).
const PAPER_URL = "MM%20682_Karigar%20Case%20Study.pdf";

// Slide filenames, in narrative order.
const SLIDE_FILES = [
  "karigar-slide-01-cover.png",
  "karigar-slide-02-hands.png",
  "karigar-slide-03-problem.png",
  "karigar-slide-04-unique.png",
  "karigar-slide-05-intro.png",
  "karigar-slide-06-market.png",
  "karigar-slide-07-pivot.png",
  "karigar-slide-08-evolution.png",
  "karigar-slide-09-d1.png",
  "karigar-slide-10-d2.png",
  "karigar-slide-11-d3.png",
  "karigar-slide-12-flow1.png",
  "karigar-slide-13-flow2.png",
  "karigar-slide-14-look.png",
  "karigar-slide-15-why.png",
  "karigar-slide-17-learned.png",
  "karigar-slide-18-play.png"
];
const NUM_SLIDES = SLIDE_FILES.length;

// Content height: title block + slides + gaps + bottom margin.
const CONTENT_HEIGHT =
  CONTENT_TOP + NUM_SLIDES * SLIDE_H + (NUM_SLIDES - 1) * SLIDE_GAP + 120;
let canvasHeight = CONTENT_HEIGHT;

let slides = [];

let emailB;
let LinkdIn;
let GitHb;
let Insta;

// Button hit-areas (screen space, recomputed each frame)
let playBtnArea = { x: 0, y: 0, w: 0, h: 0 };
let paperBtnArea = { x: 0, y: 0, w: 0, h: 0 };

function preload() {
  cloudImgs = [loadImage("cloud1.png", () => {}, () => {}),
               loadImage("cloud2.png", () => {}, () => {})];
  font = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");

  for (const f of SLIDE_FILES) {
    // Load from the compressed web folder. Silent fallback if a file is missing.
    slides.push(loadImage("karigar-img/" + f, () => {}, () => {}));
  }

  emailB = loadImage("emailB.png");
  LinkdIn = loadImage("Linkdin.png");
  GitHb = loadImage("GhubL.png");
  Insta = loadImage("Insta.png");
}

function setup() {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  calculateCanvasSize();

  const cnv = createCanvas(windowWidth, windowHeight);

  initTheme();
  setupClouds();
  document.body.appendChild(cnv.elt);

  cnv.style("position", "fixed");
  cnv.style("top", "0");
  cnv.style("left", "0");
  cnv.style("display", "block");
  cnv.style("z-index", "0");

  document.body.style.background = "transparent";
  document.documentElement.style.background = "transparent";
  document.body.style.display = "block";

  setSpacerHeight();

  frameRate(60);

  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: random(width),
      y: random(height),
      size: random(1, 3),
      speed: random(0.05, 0.2)
    });
  }

  window.addEventListener("scroll", () => {
    let currentScrollY = window.scrollY;
    if (currentScrollY > lastScrollY) scrollDirection = "down";
    else if (currentScrollY < lastScrollY) scrollDirection = "up";
    lastScrollY = currentScrollY;
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => { scrollDirection = ""; }, 800);
  });

  if (!isMobile) noCursor();

  // Mobile tap-vs-scroll: only open a button if the finger barely moved.
  let tX = 0, tY = 0, tScroll = 0, tMoved = false;
  window.addEventListener("touchstart", (e) => {
    if (!isMobile || !e.touches[0]) return;
    tX = e.touches[0].clientX; tY = e.touches[0].clientY;
    tScroll = window.scrollY || 0; tMoved = false;
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (!isMobile || !e.touches[0]) return;
    if (Math.abs(e.touches[0].clientX - tX) > 8 || Math.abs(e.touches[0].clientY - tY) > 8) tMoved = true;
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (!isMobile) return;
    if (tMoved || Math.abs((window.scrollY || 0) - tScroll) > 4) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    const cnv = (typeof drawingContext !== "undefined") ? drawingContext.canvas : null;
    if (!cnv) return;
    const r = cnv.getBoundingClientRect();
    const px = (t.clientX - r.left) * (width / r.width);
    const py = (t.clientY - r.top) * (height / r.height);
    if (px >= mPlayArea.x && px <= mPlayArea.x + mPlayArea.w &&
        py >= mPlayArea.y && py <= mPlayArea.y + mPlayArea.h) { window.open(PLAY_URL, "_blank", "noopener"); return; }
    if (px >= mPaperArea.x && px <= mPaperArea.x + mPaperArea.w &&
        py >= mPaperArea.y && py <= mPaperArea.y + mPaperArea.h) { window.open(PAPER_URL, "_blank", "noopener"); return; }
  }, { passive: true });
}

function setSpacerHeight() {
  let spacer = document.getElementById("scroll-spacer");
  if (!spacer) {
    spacer = document.createElement("div");
    spacer.id = "scroll-spacer";
    spacer.style.position = "relative";
    spacer.style.width = "1px";
    spacer.style.pointerEvents = "none";
    const main = document.querySelector(".canvas-section");
    if (main) main.style.display = "none";
    document.body.insertBefore(spacer, document.querySelector(".footer"));
  }
  const topBuffer = isMobile ? 10 : 70;
  const contentH = isMobile ? mobileHeight() : CONTENT_HEIGHT;
  spacer.style.height = (contentH * scaleFactor + topBuffer) + "px";
}

function calculateCanvasSize() {
  isMobile = windowWidth < MOBILE_BP;
  if (isMobile) {
    // Full-bleed: design width = phone width, no side padding.
    scaleFactor = windowWidth / MW;
    canvasWidth = windowWidth;
    canvasHeight = mobileHeight() * scaleFactor;
    return;
  }
  const baseWidth = 1600;
  const sidePadding = 48;
  scaleFactor = Math.min(1, (windowWidth - sidePadding * 2) / baseWidth);
  canvasWidth = baseWidth * scaleFactor;
  canvasHeight = CONTENT_HEIGHT * scaleFactor;
}

// Total mobile content height (design px): hero + slides (full-bleed 16:9) + gaps.
function mobileHeight() {
  const slideH = MW * (SLIDE_H / SLIDE_W);   // 16:9 at full width
  return mHeroH + NUM_SLIDES * slideH + (NUM_SLIDES - 1) * M_SLIDE_GAP + 4;
}

function windowResized() {
  calculateCanvasSize();
  resizeCanvas(windowWidth, windowHeight);
  setSpacerHeight();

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

// ─── MOBILE DRAW ─────────────────────────────────────────────────────────────
let mPlayArea = { x: 0, y: 0, w: 0, h: 0 };
let mPaperArea = { x: 0, y: 0, w: 0, h: 0 };

function drawMobile() {
  const sf = scaleFactor;
  const padX = M_PADX;
  const fg = themeColor("text");
  const scrollY = window.scrollY || 0;

  // Start the hero below the fixed header (measure its real height so it works
  // even when the header wraps on narrow phones). In design-space px.
  const headerEl = document.querySelector(".site-header");
  const headerPx = headerEl ? headerEl.getBoundingClientRect().height : 90;
  const heroTop = (headerPx / sf) + 24;   // header height (design px) + gap

  // Galaxy + clouds behind the hero (scroll with the page so they sit up top).
  push();
  translate(0, -scrollY);
  drawGalaxy(width, mHeroH * sf);
  drawClouds(themeBlend);
  pop();

  // ── Hero (scrolled) ──
  push();
  translate(0, -scrollY);

  let ty = heroTop;
  textAlign(LEFT, TOP);

  // Title
  textFont(font);
  textSize(58 * sf);
  fill(fg[0], fg[1], fg[2]);
  text("KARIGAR", padX * sf, ty * sf);
  ty += 70;

  // Subtitle
  textFont(fontB);
  textSize(20 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 220); }
  text("A pass-and-play card game about the Crafts of India", padX * sf, ty * sf, (MW - padX * 2) * sf);
  ty += 56;

  // Keyword + thesis lines (lime in dark → near-black in light)
  textSize(14 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Game Design · Interactive Art · Cultural Heritage · Prototyping", padX * sf, ty * sf, (MW - padX * 2) * sf);
  ty += 22;
  text("MA Thesis — Interaction Design & Interactive Art, Cal State East Bay", padX * sf, ty * sf, (MW - padX * 2) * sf);
  ty += 40;

  // Tagline
  textFont(fontB);
  textSize(17 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 230); }
  text("\u201CWhat the hands remember, the world must not forget.\u201D", padX * sf, ty * sf, (MW - padX * 2) * sf);
  ty += 54;

  // ── Buttons: full-width, stacked, big tap targets ──
  const bx = padX;
  const bw = MW - padX * 2;
  const bh = 52;
  // Play button (maroon)
  const playTop = ty;
  push();
  noStroke();
  fill(128, 30, 43);
  rect(bx * sf, playTop * sf, bw * sf, bh * sf, 12 * sf);
  // triangle
  fill(248, 244, 236);
  const tcx = (bx + 26) * sf, tcy = (playTop + bh / 2) * sf, tr = 9 * sf;
  triangle(tcx - tr * 0.7, tcy - tr, tcx - tr * 0.7, tcy + tr, tcx + tr, tcy);
  textFont(fontB); textSize(19 * sf); textAlign(LEFT, CENTER);
  fill(248, 244, 236);
  text("Play the game", (bx + 48) * sf, tcy - 3 * sf);
  pop();
  ty += bh + 12;

  // Read-paper button (outlined)
  const paperTop = ty;
  push();
  noFill();
  stroke(fg[0], fg[1], fg[2], 220);
  strokeWeight(1.5 * sf);
  rect(bx * sf, paperTop * sf, bw * sf, bh * sf, 12 * sf);
  // magnifier
  const mcx = (bx + 26) * sf, mcy = (paperTop + bh / 2) * sf, lr = 8 * sf;
  circle(mcx, mcy, lr * 2);
  line(mcx + lr * 0.7, mcy + lr * 0.7, mcx + lr * 0.7 + 7 * sf, mcy + lr * 0.7 + 7 * sf);
  noStroke();
  fill(fg[0], fg[1], fg[2], 230);
  textFont(fontB); textSize(17 * sf); textAlign(LEFT, CENTER);
  text("Read my research paper", (bx + 48) * sf, mcy - 3 * sf);
  pop();
  ty += bh;

  // Screen-space hit areas for taps.
  mPlayArea  = { x: bx * sf, y: playTop * sf - scrollY, w: bw * sf, h: bh * sf };
  mPaperArea = { x: bx * sf, y: paperTop * sf - scrollY, w: bw * sf, h: bh * sf };

  pop(); // end hero

  // Recompute hero height so the slides start just below it.
  mHeroH = ty + 24;

  // ── Slides: FULL-BLEED, stacked, small gap ──
  const slideH = MW * (SLIDE_H / SLIDE_W);
  push();
  translate(0, -scrollY);
  let sy = mHeroH;
  for (let i = 0; i < slides.length; i++) {
    drawCull(slides[i], 0, sy * sf, width, slideH * sf);
    sy += slideH + M_SLIDE_GAP;
  }
  pop();
}

// ─── DRAW ────────────────────────────────────────────────────────────────────

function draw() {
  updateThemeBlend();
  background(...themeColor("bg"));

  if (isMobile) { drawMobile(); return; }

  const contentW = 1600 * scaleFactor;
  const offsetX = Math.max(0, (width - contentW) / 2);
  const radius = 20 * scaleFactor;

  const headerEl = document.querySelector(".site-header");
  const footerEl = document.querySelector(".footer");
  const headerRect = headerEl ? headerEl.getBoundingClientRect() : null;
  const footerRect = footerEl ? footerEl.getBoundingClientRect() : null;

  const gap = 24;
  const headerBottom = headerRect ? Math.max(0, headerRect.bottom) : 0;
  const footerTop = footerRect ? Math.min(height, footerRect.top) : height;

  const frameTop = headerBottom + gap;
  const frameH = Math.max(0, footerTop - gap - frameTop);

  // Dark rounded frame behind the content.
  push();
  drawingContext.save();
  drawingContext.shadowColor = "rgba(0,0,0,0.6)";
  drawingContext.shadowBlur = 40 * scaleFactor;
  drawingContext.shadowOffsetX = 0;
  drawingContext.shadowOffsetY = 20 * scaleFactor;
  noStroke();
  fill(lerp(15, 244, themeBlend), lerp(15, 240, themeBlend), lerp(15, 231, themeBlend));
  rect(offsetX, frameTop, contentW, frameH, radius);
  drawingContext.restore();
  pop();

  // Galaxy, clipped to the frame.
  push();
  drawingContext.save();
  drawingContext.beginPath();
  roundedRectPath(drawingContext, offsetX, frameTop, contentW, frameH, radius);
  drawingContext.clip();
  translate(offsetX, frameTop);
  drawGalaxy(contentW, frameH);
  drawClouds(themeBlend);
  drawingContext.restore();
  pop();

  // ── Scrolled content block ──
  const contentPadTop = frameTop + 20 * scaleFactor;
  push();
  translate(offsetX, contentPadTop - (window.scrollY || 0));

  // Title
  textFont(font);
  textSize(120 * scaleFactor);
  fill(...themeColor("text"));
  textAlign(LEFT, TOP);
  text("KARIGAR", 50 * scaleFactor, 100 * scaleFactor);

  // Subtitle
  textFont(fontB);
  textSize(40 * scaleFactor);
  { const _c = themeColor("text"); fill(_c[0], _c[1], _c[2], 200); }
  text("A pass-and-play card game about the Crafts of India", 50 * scaleFactor, 200 * scaleFactor);

  textSize(25 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Game Design | Interactive Art | Cultural Heritage | Prototyping", 50 * scaleFactor, 280 * scaleFactor);
  text("MA Thesis — Interaction Design & Interactive Art | Cal State East Bay", 50 * scaleFactor, 315 * scaleFactor);

  // "What the hands remember, the world must not forget."
  textFont(fontB);
  textSize(28 * scaleFactor);
  { const _c = themeColor("text"); fill(_c[0], _c[1], _c[2], 230); }
  text("\u201CWhat the hands remember, the world must not forget.\u201D", 50 * scaleFactor, 375 * scaleFactor);

  // ── CTAs (drawn in content space, hit-tested in screen space) ──
  const btnY = 440 * scaleFactor;
  const btnH = 72 * scaleFactor;
  const btnGap = 24 * scaleFactor;

  // Play button
  const playX = 50 * scaleFactor;
  const playW = 320 * scaleFactor;
  // Read-paper button, sits to the right of Play
  const paperX = playX + playW + btnGap;
  const paperW = 400 * scaleFactor;

  const toScreen = (localX) => ({
    x: offsetX + localX,
    y: contentPadTop - (window.scrollY || 0) + btnY
  });

  const playScreen = toScreen(playX);
  playBtnArea = { x: playScreen.x, y: playScreen.y, w: playW, h: btnH };
  const playHover =
    mouseX >= playScreen.x && mouseX <= playScreen.x + playW &&
    mouseY >= playScreen.y && mouseY <= playScreen.y + btnH;

  const paperScreen = toScreen(paperX);
  paperBtnArea = { x: paperScreen.x, y: paperScreen.y, w: paperW, h: btnH };
  const paperHover =
    mouseX >= paperScreen.x && mouseX <= paperScreen.x + paperW &&
    mouseY >= paperScreen.y && mouseY <= paperScreen.y + btnH;

  // Play button — solid maroon, brightens on hover, with a real ▶ triangle.
  push();
  noStroke();
  fill(playHover ? 150 : 128, playHover ? 40 : 30, playHover ? 55 : 43);
  rect(playX, btnY, playW, btnH, 12 * scaleFactor);

  // Play triangle (drawn, not a font glyph).
  const triCx = playX + 78 * scaleFactor;
  const triCy = btnY + btnH / 2;
  const triR = 13 * scaleFactor;
  fill(248, 244, 236);                 // always cream on the maroon button
  triangle(
    triCx - triR * 0.7, triCy - triR,
    triCx - triR * 0.7, triCy + triR,
    triCx + triR,       triCy
  );
  textFont(fontB);
  textSize(28 * scaleFactor);
  textAlign(LEFT, CENTER);
  fill(248, 244, 236);                 // always cream on the maroon button
  text("Play the game", playX + 104 * scaleFactor, triCy - 5 * scaleFactor);
  pop();

  // Read-paper button — outlined, fills maroon on hover.
  push();
  // Button background / border
  if (paperHover) {
    noStroke();
    fill(128, 30, 43);
    rect(paperX, btnY, paperW, btnH, 12 * scaleFactor);
  } else {
    noFill();
    { const _c = themeColor("text"); stroke(_c[0], _c[1], _c[2], 220); }
    strokeWeight(1.5 * scaleFactor);
    rect(paperX, btnY, paperW, btnH, 12 * scaleFactor);
  }

  // On hover the button fills maroon → cream text. At rest it follows the theme
  // (cream on the dark frame, dark on the cream frame).
  const fg = paperHover ? [248, 244, 236] : themeColor("text");
  const mgCy = btnY + btnH / 2;
  const mgCx = paperX + 40 * scaleFactor;  // lens centre
  const lensR = 11 * scaleFactor;

  // Magnifying glass (drawn, not a font glyph): a ring + a handle.
  push();
  noFill();
  stroke(fg[0], fg[1], fg[2]);
  strokeWeight(3 * scaleFactor);
  circle(mgCx, mgCy - 2 * scaleFactor, lensR * 2);         // lens
  const hx = mgCx + lensR * 0.72;
  const hy = (mgCy - 2 * scaleFactor) + lensR * 0.72;
  line(hx, hy, hx + 9 * scaleFactor, hy + 9 * scaleFactor); // handle
  pop();

  // Label, left-aligned after the icon
  noStroke();
  fill(fg[0], fg[1], fg[2], paperHover ? 255 : 230);
  textFont(fontB);
  textSize(26 * scaleFactor);
  textAlign(LEFT, CENTER);
  text("Read my research paper", paperX + 66 * scaleFactor, mgCy - 5 * scaleFactor);
  pop();

  // ── Slides ──
  let y = CONTENT_TOP;
  for (let i = 0; i < slides.length; i++) {
    drawCull(slides[i], 0 * scaleFactor, y * scaleFactor,
             SLIDE_W * scaleFactor, SLIDE_H * scaleFactor);
    y += SLIDE_H + SLIDE_GAP;
  }

  pop(); // end scrolled content block

  // Cursor in screen space. Label it when hovering a button.
  drawPortfolioCursor(playHover ? "play" : (paperHover ? "read" : ""), mouseX, mouseY);
}

function mousePressed() {
  if (isMobile) return; // mobile taps handled by touchend listener
  if (mouseX >= playBtnArea.x && mouseX <= playBtnArea.x + playBtnArea.w &&
      mouseY >= playBtnArea.y && mouseY <= playBtnArea.y + playBtnArea.h) {
    window.open(PLAY_URL, "_blank", "noopener");
    return;
  }
  if (mouseX >= paperBtnArea.x && mouseX <= paperBtnArea.x + paperBtnArea.w &&
      mouseY >= paperBtnArea.y && mouseY <= paperBtnArea.y + paperBtnArea.h) {
    window.open(PAPER_URL, "_blank", "noopener");
    return;
  }
}

// Draw an image at content-space (x, y) with size (w, h), only if on-screen.
function drawCull(img, x, y, w, h) {
  if (!img) return;
  const scrollY = window.scrollY || 0;
  const vh = window.innerHeight || height;
  const margin = 300;
  const screenTop = y - scrollY;
  if (screenTop + h < -margin || screenTop > vh + margin) return;
  image(img, x, y, w, h);
}

// ─── GALAXY ──────────────────────────────────────────────────────────────────

function roundedRectPath(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

// Build drifting clouds confined to the top band of the frame.
function setupClouds() {
  clouds = [];
  for (let i = 0; i < CLOUD_COUNT; i++) {
    clouds.push({
      img: cloudImgs[i % Math.max(1, cloudImgs.length)],
      dir: i % 2 === 0 ? 1 : -1,
      scale: random(0.42, 0.72),
      x: random(-400, 1600 + 400),
      y: random(CLOUD_BAND_TOP, CLOUD_BAND_BOTTOM),
      speed: random(0.15, 0.4),
      alpha: random(0.5, 0.85)
    });
  }
}

function drawClouds(vis) {
  if (vis <= 0.001 || cloudImgs.length === 0) return;
  push();
  imageMode(CORNER);
  for (const c of clouds) {
    if (!c.img || !c.img.width) continue;
    const w = c.img.width * c.scale * scaleFactor;
    const h = c.img.height * c.scale * scaleFactor;
    push();
    tint(255, 255 * c.alpha * vis);
    image(c.img, c.x * scaleFactor, c.y * scaleFactor, w, h);
    pop();
    c.x += c.speed * c.dir;
    const wDesign = c.img.width * c.scale;
    if (c.dir > 0 && c.x > 1600 + 420) { c.x = -wDesign - random(0, 300); c.y = random(CLOUD_BAND_TOP, CLOUD_BAND_BOTTOM); }
    else if (c.dir < 0 && c.x < -wDesign - 420) { c.x = 1600 + random(0, 300); c.y = random(CLOUD_BAND_TOP, CLOUD_BAND_BOTTOM); }
  }
  pop();
}

function drawGalaxy(frameW, frameH) {
  const w = frameW || width;
  const h = frameH || height;
  noStroke();
  const _vis = 1 - themeBlend; if (_vis <= 0.001) return;
  fill(255, 255, 255, 255 * _vis);

  for (let s of stars) {
    const sx = s.x % w;
    const sy = s.y % h;
    const twinkle = random(-0.3, 0.3);
    const starSize = max(0.5, s.size + twinkle);
    circle(sx, sy, starSize);
    s.y += s.speed;
    if (s.y > h) {
      s.y = 0;
      s.x = random(w);
    }
  }
}

// ── Custom cursor ────────────────────────────────────────────────────────────
function drawCustomCursor(label) {
  push();
  const cs = (typeof scaleFactor !== "undefined") ? scaleFactor : 1;
  const cursorSize = label ? 70 * cs : 60 * cs;

  stroke(248, 244, 236);
  strokeWeight(2);
  fill(0);
  circle(mouseX, mouseY, cursorSize);

  if (label) {
    noStroke();
    if (typeof fontB !== "undefined" && fontB) textFont(fontB);
    textSize(18 * cs);
    textAlign(CENTER, CENTER);
    fill(248, 244, 236);
    text(label, mouseX, mouseY);
  } else if (scrollDirection === "down") {
    stroke(248, 244, 236);
    strokeWeight(2 * cs);
    const a = 7 * cs;
    line(mouseX, mouseY - a, mouseX, mouseY + a);
    line(mouseX, mouseY + a, mouseX - a, mouseY);
    line(mouseX, mouseY + a, mouseX + a, mouseY);
  } else if (scrollDirection === "up") {
    stroke(248, 244, 236);
    strokeWeight(2 * cs);
    const a = 7 * cs;
    line(mouseX, mouseY + a, mouseX, mouseY - a);
    line(mouseX, mouseY - a, mouseX - a, mouseY);
    line(mouseX, mouseY - a, mouseX + a, mouseY);
  } else {
    noStroke();
    fill(234, 255, 151);
    drawSparkle(mouseX, mouseY, 11 * cs, 3.6 * cs);
  }
  pop();
}

// 4-point sparkle (✦)
function drawSparkle(cx, cy, r, innerR) {
  push();
  translate(cx, cy);
  beginShape();
  for (let i = 0; i < 8; i++) {
    const ang = (PI / 4) * i - PI / 2;
    const rad = i % 2 === 0 ? r : innerR;
    vertex(cos(ang) * rad, sin(ang) * rad);
  }
  endShape(CLOSE);
  pop();
}
