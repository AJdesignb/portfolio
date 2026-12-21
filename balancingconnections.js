let font;
let fontB;
let BCimg;
let BCimgA;
let BCimgB;
let BCimgC;
let BCimgD;
let BCimgE;
let BCimgF;
let BCimgG;
let BCimgH;
let BCimgI;
let BCimgJ;
let BCimgK;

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
// Last image (BCimgK) sits at y=11420 and is 1000 tall → ends at ~12420. Add a
// small margin so the scroll (and the dark frame) ends just past it.
const CONTENT_HEIGHT = 12425;    // logical content height (design space)
let canvasHeight = 12425;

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

  BCimg  = loadImage("BCimg.png");
  BCimgA = loadImage("BCimgA.png");
  BCimgB = loadImage("BCimgB.png");
  BCimgC = loadImage("BCimgC.png");
  BCimgD = loadImage("BCimgD.png");
  BCimgE = loadImage("BCimgE.png");
  BCimgF = loadImage("BCimgF.png");
  BCimgG = loadImage("BCimgG.png");
  BCimgH = loadImage("BCimgH.png");
  BCimgI = loadImage("BCimgI.png");
  BCimgJ = loadImage("BCimgJ.png");
  BCimgK = loadImage("BCimgK.png");

  // Social icons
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
  // instead of a 12500px surface, so repaints are cheap and the cursor is smooth.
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
  const topBuffer = isMobile ? 10 : 120;
  const contentH = isMobile ? mobileHeight() : CONTENT_HEIGHT;
  spacer.style.height = (contentH * scaleFactor + topBuffer) + "px";
}

// ── Mobile layout (phones < 768px): full-bleed, stacked, bigger. ─────────────
const MOBILE_BP = 768;
let isMobile = false;
const MW = 430;                  // mobile design-space width
const M_PADX = 22;               // hero side padding (images are full-bleed)
const M_IMG_GAP = 10;            // small gap between full-bleed images
let mHeroH = 360;                // hero TEXT-block height (refined in draw)
const BC_IMGS_M = [];            // filled in setup with the 11 stacked images

function calculateCanvasSize() {
  isMobile = windowWidth < MOBILE_BP;
  if (isMobile) {
    scaleFactor = windowWidth / MW;      // full-bleed: design width = phone width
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

// Number of stacked body images (BCimgA..K) = 11.
const BC_STACK_COUNT = 11;
function mobileHeight() {
  const imgH = MW * (900 / 1440);      // images are 1.6 aspect
  // text block + 12 full-bleed images (cover + 11). The last image has no gap
  // after it, so subtract one M_IMG_GAP; tiny bottom margin only.
  return mHeroH + (BC_STACK_COUNT + 1) * imgH + BC_STACK_COUNT * M_IMG_GAP + 4;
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
function drawMobile() {
  const sf = scaleFactor;
  const padX = M_PADX;
  const fg = themeColor("text");
  const scrollY = window.scrollY || 0;
  const colW = MW - padX * 2;

  // Start hero below the fixed header (measure its real height).
  const headerEl = document.querySelector(".site-header");
  const headerPx = headerEl ? headerEl.getBoundingClientRect().height : 90;
  const heroTop = (headerPx / sf) + 24;

  // Galaxy + clouds behind the hero top.
  push();
  translate(0, -scrollY);
  drawGalaxy(width, mHeroH * sf);
  drawClouds(themeBlend);
  pop();

  push();
  translate(0, -scrollY);
  textAlign(LEFT, TOP);
  let ty = heroTop;

  // Title (wraps to 2 lines on mobile)
  textFont(font);
  textSize(46 * sf);
  textLeading(48 * sf);
  fill(fg[0], fg[1], fg[2]);
  text("BALANCING CONNECTIONS", padX * sf, ty * sf, colW * sf);
  ty += 108;

  // Subtitle
  textFont(fontB);
  textSize(20 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 220); }
  text("Designing Playful Interactions", padX * sf, ty * sf, colW * sf);
  ty += 36;

  // Tag lines
  textSize(14 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Interaction Design · Research · User Testing", padX * sf, ty * sf, colW * sf);
  ty += 20;
  text("Human-Centered Social Intervention", padX * sf, ty * sf, colW * sf);
  ty += 40;

  // Body paragraph
  textFont(fontB);
  textSize(15 * sf);
  textLeading(22 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 230); }
  const body = "This project applies human-centered design to social isolation among international students in campus quads. Research uncovered a disconnect between shared space and shared experience. The intervention uses spatial systems and interaction cues to foster low-pressure, organic peer connection.";
  text(body, padX * sf, ty * sf, colW * sf, 400 * sf);
  // advance past the wrapped body (measure line count)
  const bodyLines = Math.max(1, mWrapLines(body, colW * sf, 15 * sf, fontB));
  ty += bodyLines * 22 + 24;

  // Record the TEXT-block height (before any images) — used by mobileHeight()
  // which separately counts all 12 images, so nothing is double-counted.
  mHeroH = ty;

  // Cover image — full-bleed
  const imgH = MW * (900 / 1440);
  drawCullM(BCimg, ty * sf, width, imgH * sf, scrollY);
  ty += imgH + M_IMG_GAP;

  // 11 stacked body images — full-bleed
  const imgs = [BCimgA, BCimgB, BCimgC, BCimgD, BCimgE, BCimgF, BCimgG, BCimgH, BCimgI, BCimgJ, BCimgK];
  for (const im of imgs) {
    drawCullM(im, ty * sf, width, imgH * sf, scrollY);
    ty += imgH + M_IMG_GAP;
  }
  pop();
}

// Mobile cull-draw (full-bleed): y already in screen-design px, offset by scroll.
function drawCullM(img, y, w, h, scrollY) {
  if (!img) return;
  const vh = window.innerHeight || height;
  const top = y - scrollY;
  if (top + h < -300 || top > vh + 300) return;
  image(img, 0, y, w, h);
}

// Estimate wrapped line count for a string at a given width/size/font.
function mWrapLines(str, maxW, size, fnt) {
  push(); textFont(fnt); textSize(size);
  const words = String(str).split(" ");
  let lines = 1, cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textWidth(test) > maxW && cur) { lines++; cur = w; } else cur = test;
  }
  pop();
  return lines;
}

// ─── DRAW ────────────────────────────────────────────────────────────────────

function draw() {
  updateThemeBlend();
  background(...themeColor("bg"));

  if (isMobile) { drawMobile(); return; }

  // The centered content frame: 1600px-wide design column.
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
  const headerBottom = headerRect ? Math.max(0, headerRect.bottom) : 0;
  const footerTop = footerRect ? Math.min(height, footerRect.top) : height;

  const frameTop = headerBottom + gap;
  const frameH = Math.max(0, footerTop - gap - frameTop);

  // Dark rounded frame behind the content, with a soft drop shadow (same as the
  // old CSS canvas: 0 20px 40px rgba(0,0,0,0.6)).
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

  // Galaxy stars, clipped to the dark frame so they don't spill onto the cream.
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

  // ── Everything below scrolls: shift the whole content block up by scrollY ──
  // Center the 1600px-wide column horizontally, and push it down so it starts
  // inside the frame with breathing room below the top edge.
  const contentPadTop = frameTop + 20 * scaleFactor;
  push();
  translate(offsetX, contentPadTop - (window.scrollY || 0));

  // ── Main Heading ────────────────────────────────────────────────────────────
  textFont(font);
  textSize(120 * scaleFactor);
  fill(...themeColor("text"));
  textAlign(LEFT, TOP);
  text("BALANCING CONNECTIONS", 100 * scaleFactor, 100 * scaleFactor);

  // ── Subtitle ──────────────────────────────────────────────────────────────
  textFont(fontB);
  textSize(40 * scaleFactor);
  { const _c = themeColor("text"); fill(_c[0], _c[1], _c[2], 200); }
  text("Designing Playful Interactions", 100 * scaleFactor, 220 * scaleFactor);

  // ── Tags ──────────────────────────────────────────────────────────────────
  textSize(25 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Interaction Design | Research | User Testing", 100 * scaleFactor, 300 * scaleFactor);
  text("Human-Centered Social Intervention", 100 * scaleFactor, 330 * scaleFactor);

  // ── Cover image ─────────────────────────────────────────────────────────────
  drawCull(BCimg, 250 * scaleFactor, 1600 * scaleFactor, 1100 * scaleFactor);

  // ── Body Text ───────────────────────────────────────────────────────────────
  textSize(25 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "This project applies human-centered design principles to address social isolation among international students in campus quads. Research uncovered a disconnect between shared space and shared experience, where newcomers lacked accessible entry points into existing social ecosystems.Discover the design process behind an intervention that integrates spatial systems and intentional interaction cues to foster low-pressure engagement and organic peer connection.",
    60 * scaleFactor,
    1350 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );

  // ── Stacked full-width images (only drawn when on-screen for performance) ──
  const W = 1600 * scaleFactor;
  const H = 1000 * scaleFactor;
  drawCull(BCimgA, 1530 * scaleFactor, W, H);
  drawCull(BCimgB, 2530 * scaleFactor, W, H);
  drawCull(BCimgC, 3420 * scaleFactor, W, H);
  drawCull(BCimgD, 4420 * scaleFactor, W, H);
  drawCull(BCimgE, 5420 * scaleFactor, W, H);
  drawCull(BCimgF, 6420 * scaleFactor, W, H);
  drawCull(BCimgG, 7420 * scaleFactor, W, H);
  drawCull(BCimgH, 8420 * scaleFactor, W, H);
  drawCull(BCimgI, 9420 * scaleFactor, W, H);
  drawCull(BCimgJ, 10420 * scaleFactor, W, H);
  drawCull(BCimgK, 11420 * scaleFactor, W, H);

  pop(); // end scrolled content block

  // Cursor is drawn in SCREEN space (not scrolled) so it tracks the mouse.
  drawPortfolioCursor("", mouseX, mouseY);
}

// Draw a full-width image at content-Y `y` (inside the translated/scrolled
// space), but ONLY if it's within the viewport — big perf win, skips the
// images scrolled off-screen.
function drawCull(img, y, w, h) {
  if (!img) return;
  const scrollY = window.scrollY || 0;
  const vh = window.innerHeight || height;
  const margin = 300; // small buffer so images are ready just before they enter
  const screenTop = y - scrollY;
  if (screenTop + h < -margin || screenTop > vh + margin) return; // off-screen
  image(img, 0, y, w, h);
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
