let font;
let fontB;

let DDimg;
let DDimgA;
let DDimgB;
let DDimgC;
let DDimgD;
let DDimgE;
let DDimgF;
let DDimgG;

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
let canvasWidth = 1600;         // logical content width (design space)
// Last image (DDimgG) sits at y=7430 and is 1150 tall → ends at ~8580. Add a
// small margin so the scroll (and dark frame) ends just past it.
const CONTENT_HEIGHT = 8620;    // logical content height (design space)
let canvasHeight = 8620;

let email;
let emailB;
let LinkdIn;
let GitHb;
let Insta;

function preload() {
  cloudImgs = [loadImage("cloud1.png", () => {}, () => {}),
               loadImage("cloud2.png", () => {}, () => {})];
  font = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");
  DDimg = loadImage("DDimg.png");
  DDimgA = loadImage("DDimgA.jpg");
  DDimgB = loadImage("DDimgB.jpg");
  DDimgC = loadImage("DDimgC.png");
  DDimgD = loadImage("DDimgD.jpg");
  DDimgE = loadImage("DDimgE.jpg");
  DDimgF = loadImage("DDimgF.jpg");
  DDimgG = loadImage("DDimgG.jpg");
  // Social icons
  email = loadImage("email.png");
  emailB = loadImage("emailB.png");
  LinkdIn = loadImage("Linkdin.png");
  GitHb = loadImage("GhubL.png");
  Insta = loadImage("Insta.png");
}

function setup() {
  // Don't let the browser restore an old scroll position onto our tall spacer,
  // which would translate all content off-screen on reload.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  calculateCanvasSize();

  // VIEWPORT-SIZED canvas (fixed to the screen). The page scrolls via a spacer
  // div; we draw content offset by scrollY. This keeps the canvas tiny (~1 screen)
  // instead of an 8700px surface, so repaints are cheap and the cursor is smooth.
  const cnv = createCanvas(windowWidth, windowHeight);

  initTheme();
  setupClouds();

  // p5 appends the canvas inside .canvas-section (.canvas-frame). We hide that
  // section (display:none), which would also hide the canvas (a display:none
  // ancestor renders the whole subtree at 0x0). So move the canvas to <body>.
  document.body.appendChild(cnv.elt);

  cnv.style("position", "fixed");
  cnv.style("top", "0");
  cnv.style("left", "0");
  cnv.style("display", "block");
  cnv.style("z-index", "0"); // behind header/footer (z-index:2), above page bg

  // Transparent page backgrounds so the fixed canvas shows through.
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
    const main = document.querySelector(".canvas-section");
    if (main) main.style.display = "none"; // hide the old in-flow canvas frame
    document.body.insertBefore(spacer, document.querySelector(".footer"));
  }
  // Small buffer accounts for the top padding we push the content down by
  // (header height + gaps) so the last image stays fully reachable.
  const topBuffer = isMobile ? 10 : 70;
  const contentH = isMobile ? mobileHeight() : CONTENT_HEIGHT;
  spacer.style.height = (contentH * scaleFactor + topBuffer) + "px";
}

// ── Mobile layout (phones < 768px): full-bleed, stacked. ─────────────────────
const MOBILE_BP = 768;
let isMobile = false;
const MW = 430;
const M_PADX = 22;
const M_IMG_GAP = 10;
let mHeroH = 400;
const DD_AR = 1.415;
const DD_COUNT = 7;   // cover C + A,B,D,E,F,G = 7 images

function mobileHeight() {
  const imgH = MW / DD_AR;
  return mHeroH + DD_COUNT * (imgH + M_IMG_GAP) + 4;
}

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

  push();
  translate(0, -scrollY);
  drawGalaxy(width, mHeroH * sf);
  drawClouds(themeBlend);
  pop();

  push();
  translate(0, -scrollY);
  textAlign(LEFT, TOP);
  let ty = (headerPx / sf) + 24;

  textFont(font);
  textSize(40 * sf); textLeading(44 * sf);
  fill(fg[0], fg[1], fg[2]);
  text("DAREDEVIL BREWING CO.", padX * sf, ty * sf, colW * sf);
  ty += mWrapLines("DAREDEVIL BREWING CO.", colW * sf, 40 * sf, font) * 44 + 14;

  textFont(fontB); textSize(20 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 220); }
  text("Branding Exploration", padX * sf, ty * sf, colW * sf);
  ty += 36;

  textSize(14 * sf); textLeading(20 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Logo Design · Branding · Concept Design\n1 Week · Bangalore, India", padX * sf, ty * sf, colW * sf, 60 * sf);
  ty += 52;

  textFont(fontB); textSize(15 * sf); textLeading(22 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 230); }
  const body = "A creative exploration of beer branding through bold visual identity and packaging design. This project reimagines the Daredevil brand with a focus on striking aesthetics and a memorable consumer experience.";
  text(body, padX * sf, ty * sf, colW * sf, 400 * sf);
  ty += mWrapLines(body, colW * sf, 15 * sf, fontB) * 22 + 24;

  mHeroH = ty;

  // Stacked full-bleed images: cover C first, then A, B, D, E, F, G.
  const imgs = [DDimgC, DDimgA, DDimgB, DDimgD, DDimgE, DDimgF, DDimgG];
  const imgH = MW / DD_AR;
  for (const im of imgs) {
    if (im) {
      const top = ty * sf - scrollY, vh = window.innerHeight || height;
      if (!(top + imgH * sf < -300 || top > vh + 300)) image(im, 0, ty * sf, width, imgH * sf);
    }
    ty += imgH + M_IMG_GAP;
  }
  pop();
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

  // The centered content frame: 1600px-wide design column.
  const contentW = 1600 * scaleFactor;
  const offsetX = Math.max(0, (width - contentW) / 2);
  const radius = 20 * scaleFactor;

  // Measure header/footer so the frame starts below the header and ends above
  // the footer — keeping all four rounded corners clear of those bars.
  const headerEl = document.querySelector(".site-header");
  const footerEl = document.querySelector(".footer");
  const headerRect = headerEl ? headerEl.getBoundingClientRect() : null;
  const footerRect = footerEl ? footerEl.getBoundingClientRect() : null;

  const gap = 24;
  const headerBottom = headerRect ? Math.max(0, headerRect.bottom) : 0;
  const footerTop = footerRect ? Math.min(height, footerRect.top) : height;

  const frameTop = headerBottom + gap;
  const frameH = Math.max(0, footerTop - gap - frameTop);

  // Dark rounded frame behind the content, with a soft drop shadow.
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

  // Galaxy stars, clipped to the dark frame.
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

  // ── Scrolled, centered content column ──
  const contentPadTop = frameTop + 20 * scaleFactor;
  push();
  translate(offsetX, contentPadTop - (window.scrollY || 0));

  // ── Main Heading ────────────────────────────────────────────────────────────
  textFont(font);
  textSize(120 * scaleFactor);
  fill(...themeColor("text"));
  textAlign(LEFT, TOP);
  text("DAREDEVIL BREWING CO.", 50 * scaleFactor, 100 * scaleFactor);

  // ── Subtitle ──────────────────────────────────────────────────────────────
  textFont(fontB);
  textSize(40 * scaleFactor);
  { const _c = themeColor("text"); fill(_c[0], _c[1], _c[2], 200); }
  text("Branding Exploration", 50 * scaleFactor, 240 * scaleFactor);

  textSize(25 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Logo Design | Branding | Concept Design", 50 * scaleFactor, 320 * scaleFactor);
  text("1 week | Bangalore, India", 50 * scaleFactor, 350 * scaleFactor);

  // ── Body Text ───────────────────────────────────────────────────────────────
  textSize(25 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "A creative exploration of beer branding through bold visual identity and packaging design. This project reimagines the Daredevil brand with a focus on striking aesthetics and memorable consumer experience..",
    50 * scaleFactor,
    420 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );

  // Draw order preserved from the original (cover DDimgC overlaps DDimgA).
  // Img 2
  drawCull(DDimgA, 0 * scaleFactor, 1550 * scaleFactor, 1600 * scaleFactor, 1200 * scaleFactor);
  // cover image
  drawCull(DDimgC, 0 * scaleFactor, 540 * scaleFactor, 1600 * scaleFactor, 1170 * scaleFactor);
  // Img 3
  drawCull(DDimgB, 0 * scaleFactor, 2730 * scaleFactor, 1600 * scaleFactor, 1200 * scaleFactor);
  // Img 4
  drawCull(DDimgD, 0 * scaleFactor, 3930 * scaleFactor, 1600 * scaleFactor, 1200 * scaleFactor);
  // Img 5
  drawCull(DDimgE, 0 * scaleFactor, 5130 * scaleFactor, 1600 * scaleFactor, 1150 * scaleFactor);
  // Img 6
  drawCull(DDimgF, 0 * scaleFactor, 6280 * scaleFactor, 1600 * scaleFactor, 1150 * scaleFactor);
  // Img 7
  drawCull(DDimgG, 0 * scaleFactor, 7430 * scaleFactor, 1600 * scaleFactor, 1150 * scaleFactor);

  pop(); // end scrolled content block

  // Cursor is drawn in SCREEN space (not scrolled) so it tracks the mouse.
  drawPortfolioCursor("", mouseX, mouseY);
}

// Draw an image at content-space (x, y) with size (w, h), but ONLY if it's
// within the viewport — big perf win, skips images scrolled off-screen.
function drawCull(img, x, y, w, h) {
  if (!img) return;
  const scrollY = window.scrollY || 0;
  const vh = window.innerHeight || height;
  const margin = 300; // small buffer so images are ready just before they enter
  const screenTop = y - scrollY;
  if (screenTop + h < -margin || screenTop > vh + margin) return; // off-screen
  image(img, x, y, w, h);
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
