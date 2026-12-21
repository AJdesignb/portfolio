let font;
let fontB;

// SoundAid project images — replace filenames with your actual image files
let SAimg;    // cover / hero image
let SAimgA;
let SAimgB;
let SAimgC;
let SAimgD;
let SAimgE;
let SAimgF;
let SAimgG;
let SAimgH;
let SAimgI;
let SAimgJ;

let stars = [];
const STAR_COUNT = 600;
// Clouds (light-mode only; drift across the TOP of the frame)
let cloudImgs = [];
let clouds = [];
const CLOUD_COUNT = 5;
const CLOUD_BAND_TOP = -40;
const CLOUD_BAND_BOTTOM = 160;

// Custom cursor scroll-direction tracking
let lastScrollY = 0;
let scrollDirection = "";
let scrollTimeout;

let scaleFactor = 1;
let canvasWidth = 1600;        // logical content width (design space)
const CONTENT_HEIGHT = 9800;   // logical content height (design space)
let canvasHeight = 9800;

let email;
let emailB;
let LinkdIn;
let GitHb;
let Insta;

function preload() {
  font  = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");

  // Swap these filenames for your actual SoundAid images
  cloudImgs = [loadImage("cloud1.png", () => {}, () => {}),
               loadImage("cloud2.png", () => {}, () => {})];
  SAimg  = loadImage("SAimg.png");
  SAimgA = loadImage("SAimgA.png");
  SAimgB = loadImage("SAimgB.png");
  SAimgC = loadImage("SAimgC.png");
  SAimgD = loadImage("SAimgD.png");
  SAimgE = loadImage("SAimgE.png");
  SAimgF = loadImage("SAimgF.png");
  SAimgG = loadImage("SAimgG.png");
  SAimgH = loadImage("SAimgH.png");
  SAimgI = loadImage("SAimgI.png");
  SAimgJ = loadImage("SAimgJ.png");

  // Social icons (same as every other page)
  email   = loadImage("email.png");
  emailB  = loadImage("emailB.png");
  LinkdIn = loadImage("Linkdin.png");
  GitHb   = loadImage("GhubL.png");
  Insta   = loadImage("Insta.png");
}

function setup() {
  // Don't let the browser restore an old scroll position onto our tall spacer,
  // which would translate all content off-screen on reload.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  calculateCanvasSize();

  // VIEWPORT-SIZED canvas (fixed to the screen). The page scrolls via a spacer
  // div; we draw content offset by scrollY. This keeps the canvas tiny (~1 screen)
  // instead of a 9800px surface, so repaints are cheap and the cursor is smooth.
  const cnv = createCanvas(windowWidth, windowHeight);

  initTheme();
  setupClouds();

  // p5 appends the canvas inside .canvas-section (.canvas-frame). We hide that
  // section (display:none), which would also hide the canvas (a display:none
  // ancestor renders the whole subtree at 0x0). So move the canvas to <body>
  // where nothing hides it.
  document.body.appendChild(cnv.elt);

  cnv.style("position", "fixed");
  cnv.style("top", "0");
  cnv.style("left", "0");
  cnv.style("display", "block");
  cnv.style("z-index", "0"); // behind header/footer (z-index:2), above page bg

  // Transparent page backgrounds so the fixed canvas (dark) shows through.
  // IMPORTANT: do NOT give <html> a solid background — at z-index:0 that would
  // occlude the canvas. Keep both transparent and switch body off flex.
  document.body.style.background = "transparent";
  document.documentElement.style.background = "transparent";
  document.body.style.display = "block";

  // Spacer gives the document its real scroll height (content height, scaled)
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

  // Track scroll direction for the custom cursor's up/down arrow
  window.addEventListener("scroll", () => {
    let currentScrollY = window.scrollY;
    if (currentScrollY > lastScrollY) scrollDirection = "down";
    else if (currentScrollY < lastScrollY) scrollDirection = "up";
    lastScrollY = currentScrollY;
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => { scrollDirection = ""; }, 800);
  });

  if (!isMobile) noCursor(); // custom cursor on desktop only
}

// Create/size an invisible spacer so the page scrolls the full content height.
function setSpacerHeight() {
  let spacer = document.getElementById("scroll-spacer");
  if (!spacer) {
    spacer = document.createElement("div");
    spacer.id = "scroll-spacer";
    spacer.style.position = "relative";
    spacer.style.width = "1px";
    spacer.style.pointerEvents = "none";
    // insert right after the header so the footer still flows below it
    const main = document.querySelector(".canvas-section");
    if (main) main.style.display = "none"; // hide the old in-flow canvas frame
    document.body.insertBefore(spacer, document.querySelector(".footer"));
  }
  // Add a buffer for the top padding we apply to the content (header height +
  // gaps) so the last image stays reachable at the bottom of the scroll.
  const topBuffer = isMobile ? 10 : 200;
  const contentH = isMobile ? mobileHeight() : CONTENT_HEIGHT;
  spacer.style.height = (contentH * scaleFactor + topBuffer) + "px";
}

// ── Mobile layout (phones < 768px): full-bleed, stacked, bigger. ─────────────
const MOBILE_BP = 768;
let isMobile = false;
const MW = 430;                  // mobile design-space width
const M_PADX = 22;               // hero side padding (images are full-bleed)
const M_IMG_GAP = 10;            // small gap between full-bleed images
let mHeroH = 420;                // hero TEXT-block height (refined in draw)
const SA_AR = 1980 / 1114;       // image aspect (16:9-ish)
const SA_COUNT = 10;             // SAimgA..J

function calculateCanvasSize() {
  isMobile = windowWidth < MOBILE_BP;
  if (isMobile) {
    scaleFactor = windowWidth / MW;
    canvasWidth = windowWidth;
    canvasHeight = mobileHeight() * scaleFactor;
    return;
  }
  const baseWidth = 1600; // the content's design width
  const sidePadding = 48;
  scaleFactor = Math.min(1, (windowWidth - sidePadding * 2) / baseWidth);
  canvasWidth = baseWidth * scaleFactor;
  canvasHeight = CONTENT_HEIGHT * scaleFactor;
}

function mobileHeight() {
  const imgH = MW / SA_AR;
  return mHeroH + SA_COUNT * (imgH + M_IMG_GAP) + 4;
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

// ─── DRAW ────────────────────────────────────────────────────────────────────

// ─── MOBILE DRAW ─────────────────────────────────────────────────────────────
function drawMobile() {
  const sf = scaleFactor;
  const padX = M_PADX;
  const fg = themeColor("text");
  const scrollY = window.scrollY || 0;
  const colW = MW - padX * 2;

  const headerEl = document.querySelector(".site-header");
  const headerPx = headerEl ? headerEl.getBoundingClientRect().height : 90;
  const heroTop = (headerPx / sf) + 24;

  push();
  translate(0, -scrollY);
  drawGalaxy(width, mHeroH * sf);
  drawClouds(themeBlend);
  pop();

  push();
  translate(0, -scrollY);
  textAlign(LEFT, TOP);
  let ty = heroTop;

  // Title
  textFont(font);
  textSize(50 * sf);
  fill(fg[0], fg[1], fg[2]);
  text("SOUND AID", padX * sf, ty * sf, colW * sf);
  ty += 64;

  // Subtitle
  textFont(fontB);
  textSize(20 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 220); }
  text("Designing for Accessibility through SOUND", padX * sf, ty * sf, colW * sf);
  ty += 56;

  // Tags
  textSize(14 * sf);
  textLeading(20 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("UX Design · Accessibility · Research · Prototyping\nHuman-Centered Design Intervention", padX * sf, ty * sf, colW * sf, 60 * sf);
  ty += 54;

  // Body
  textFont(fontB);
  textSize(15 * sf);
  textLeading(22 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 230); }
  const body = "SoundAid explores how sound-based interactions can support people with visual impairments or cognitive load in navigating complex environments. Through research, prototyping, and user testing, it investigates auditory feedback design and inclusive UX.\n\nThe outcome is a design framework and interactive prototype showing how intentional sonic cues reduce cognitive friction, build spatial awareness, and foster independence for users who rely on non-visual interfaces.";
  text(body, padX * sf, ty * sf, colW * sf, 600 * sf);
  const bodyLines = mWrapLines(body, colW * sf, 15 * sf, fontB);
  ty += bodyLines * 22 + 24;

  mHeroH = ty;

  // Stacked full-bleed images A..J
  const imgH = MW / SA_AR;
  const imgs = [SAimgA, SAimgB, SAimgC, SAimgD, SAimgE, SAimgF, SAimgG, SAimgH, SAimgI, SAimgJ];
  for (const im of imgs) {
    drawCullM(im, ty * sf, width, imgH * sf, scrollY);
    ty += imgH + M_IMG_GAP;
  }
  pop();
}

function drawCullM(img, y, w, h, scrollY) {
  if (!img) return;
  const vh = window.innerHeight || height;
  const top = y - scrollY;
  if (top + h < -300 || top > vh + 300) return;
  image(img, 0, y, w, h);
}

function mWrapLines(str, maxW, size, fnt) {
  push(); textFont(fnt); textSize(size);
  let total = 0;
  for (const para of String(str).split("\n")) {
    if (para === "") { total += 1; continue; }
    const words = para.split(" ");
    let lines = 1, cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (textWidth(t) > maxW && cur) { lines++; cur = w; } else cur = t;
    }
    total += lines;
  }
  pop();
  return total;
}

function draw() {
  updateThemeBlend();
  background(...themeColor("bg"));

  if (isMobile) { drawMobile(); return; }

  // The centered content frame: 1600px-wide design column. Inset it from the
  // top and bottom so a cream gap shows there and all four rounded corners are
  // visible (not tucked under the fixed header / footer).
  const contentW = 1600 * scaleFactor;
  const offsetX = Math.max(0, (width - contentW) / 2);
  const radius = 20 * scaleFactor;

  // The header and footer are in normal flow (they scroll with the page), while
  // the canvas is fixed to the viewport. Measure where each sits in the viewport
  // RIGHT NOW so the frame starts just below the header's visible bottom edge and
  // ends just above the footer's visible top edge — keeping all four corners clear.
  const headerEl = document.querySelector(".site-header");
  const footerEl = document.querySelector(".footer");
  const headerRect = headerEl ? headerEl.getBoundingClientRect() : null;
  const footerRect = footerEl ? footerEl.getBoundingClientRect() : null;

  const gap = 24; // breathing room between the frame and the bars / screen edges
  // header's visible bottom within the viewport (0 once scrolled past it)
  const headerBottom = headerRect ? Math.max(0, headerRect.bottom) : 0;
  // footer's visible top within the viewport (height until it scrolls up)
  const footerTop = footerRect ? Math.min(height, footerRect.top) : height;

  const frameTop = headerBottom + gap;
  const frameH = Math.max(0, footerTop - gap - frameTop);

  // Dark rounded frame behind the content (the "canvas" look), with the same
  // soft drop shadow the old CSS canvas had (0 20px 40px rgba(0,0,0,0.6)).
  push();
  drawingContext.save();
  drawingContext.shadowColor = "rgba(0,0,0,0.6)";
  drawingContext.shadowBlur = 40 * scaleFactor;
  drawingContext.shadowOffsetX = 0;
  drawingContext.shadowOffsetY = 20 * scaleFactor;
  noStroke();
  // Frame flips with the theme: dark in dark mode, cream in light mode.
  fill(lerp(15, 244, themeBlend), lerp(15, 240, themeBlend), lerp(15, 231, themeBlend));
  rect(offsetX, frameTop, contentW, frameH, radius);
  drawingContext.restore();
  pop();

  // Galaxy stars, clipped to the dark frame so they don't spill onto the cream.
  push();
  drawingContext.save();
  drawingContext.beginPath();
  roundedRectPath(drawingContext, offsetX, frameTop, contentW, frameH, radius);
  drawingContext.clip();
  translate(offsetX, frameTop);
  drawGalaxy(contentW, frameH); // stars confined to the frame (dark mode)
  drawClouds(themeBlend);       // clouds at the top (light mode)
  drawingContext.restore();
  pop();

  // ── Everything below scrolls: shift the whole content block up by scrollY ──
  // Center the 1600px-wide column horizontally, and push it down so it starts
  // inside the frame with breathing room below the top edge (so the title isn't
  // jammed against the frame's top).
  const contentPadTop = frameTop + 20 * scaleFactor;
  push();
  translate(offsetX, contentPadTop - (window.scrollY || 0));

  // ── Hero heading ──────────────────────────────────────────────────────────
  textFont(font);
  textSize(120 * scaleFactor);
  fill(...themeColor("text"));
  textAlign(LEFT, TOP);
  text("SOUND AID", 100 * scaleFactor, 100 * scaleFactor);

  // ── Subtitle ──────────────────────────────────────────────────────────────
  textFont(fontB);
  textSize(40 * scaleFactor);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 200); }
  text("Designing for Accessibility through SOUND", 100 * scaleFactor, 220 * scaleFactor);

  // ── Tags ── lime in dark → near-black in light ──
  textSize(25 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("UX Design | Accessibility | Research | Prototyping", 100 * scaleFactor, 300 * scaleFactor);
  text("Human-Centered Design Intervention", 100 * scaleFactor, 330 * scaleFactor);

  // ── Project overview text ─────────────────────────────────────────────────
  textFont(fontB);
  textSize(25 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "SoundAid explores how sound-based interactions can support individuals with visual impairments or cognitive load challenges in navigating complex environments. " +
    "Through iterative research, prototyping, and user testing, the project investigates the intersection of auditory feedback design and inclusive UX.\n\n" +
    "The outcome is a design framework and interactive prototype that demonstrates how intentional sonic cues can reduce cognitive friction, " +
    "build spatial awareness, and foster greater independence for users who rely on non-visual interfaces.",
    100  * scaleFactor,
    400 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );

  // ── Stacked full-width images (only drawn when on-screen for performance) ──
  const H = 890 * scaleFactor;
  drawCull(SAimgA, 650 * scaleFactor, H);
  drawCull(SAimgB, 1550 * scaleFactor, H);
  drawCull(SAimgC, 2450 * scaleFactor, H);
  drawCull(SAimgD, 3350 * scaleFactor, H);
  drawCull(SAimgE, 4250 * scaleFactor, H);
  drawCull(SAimgF, 5150 * scaleFactor, H);
  drawCull(SAimgG, 6050 * scaleFactor, H);
  drawCull(SAimgH, 6950 * scaleFactor, H);
  drawCull(SAimgI, 7850 * scaleFactor, H);
  drawCull(SAimgJ, 8750 * scaleFactor, H);

  pop(); // end scrolled content block

  // Cursor is drawn in SCREEN space (not scrolled) so it tracks the mouse.
  drawPortfolioCursor("", mouseX, mouseY);
}

// Draw a full-width image at content-Y `y` (inside the translated/scrolled
// space), but ONLY if it's within the viewport — big perf win, skips the
// ~90% of images scrolled off-screen.
function drawCull(img, y, h) {
  if (!img) return;
  const scrollY = window.scrollY || 0;
  const vh = window.innerHeight || height;
  const margin = 300; // small buffer so images are ready just before they enter
  const screenTop = y - scrollY; // y is content-space; subtract scroll to test visibility
  if (screenTop + h < -margin || screenTop > vh + margin) return; // off-screen
  image(img, 0, y, 1600 * scaleFactor, h);
}

// Helper — draws one full-width image at the given base-Y (pre-scale)
function drawImg(img, baseY) {
  if (img) {
    image(img, 0, baseY * scaleFactor, 1600 * scaleFactor, 1000 * scaleFactor);
  }
}

// ─── GALAXY ──────────────────────────────────────────────────────────────────

// Trace a rounded-rectangle path on the raw 2D context (used for clipping the
// galaxy to the dark content frame).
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

// Draw clouds in frame-local design space (caller has translated to the frame
// top-left and clipped). vis = fade-in (light mode).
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
  // frameW/frameH = size of the dark content frame the stars are confined to.
  // The caller has already translated to the frame's top-left, so we draw stars
  // in the range 0..frameW horizontally and 0..frameH vertically.
  const w = frameW || width;
  const h = frameH || height;
  const vis = 1 - themeBlend;        // galaxy only in dark mode
  if (vis <= 0.001) return;
  noStroke();
  fill(255, 255, 255, 255 * vis);

  for (let s of stars) {
    // keep each star inside the frame
    const sx = s.x % w;
    const sy = s.y % h;
    const twinkle  = random(-0.3, 0.3);
    const starSize = max(0.5, s.size + twinkle);
    circle(sx, sy, starSize);
    s.y += s.speed;
    if (s.y > h) {
      s.y = 0;
      s.x = random(w);
    }
  }
}

// ─── MENU ────────────────────────────────────────────────────────────────────

// ─── MOUSE ───────────────────────────────────────────────────────────────────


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
