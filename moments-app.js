let font;
let fontB;
let MAimg;
let MAimgA;
let MAimgB;
let MAimgC;
let MAimgD;
let MAimgE;
let MAimgF;
let MAimgG;
let MAimgI;
let MAimgJ;
let MAimgK;
let MAimgL;
let MAimgM;
let MAimgN;
let MAimgO;
let MAimgS;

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
// Last image (MAimgS) sits at y=11070 and is 450 tall → ends at ~11520. Add a
// small margin so the scroll (and the dark frame) ends just past it instead of
// trailing a big empty starry gap.
const CONTENT_HEIGHT = 11530;    // logical content height (design space)
let canvasHeight = 11530;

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

  MAimg  = loadImage("MAimg.png");
  MAimgA = loadImage("MAimgA.png");
  MAimgB = loadImage("MAimgB.png");
  MAimgC = loadImage("MAimgC.png");
  MAimgD = loadImage("MAimgD.png");
  MAimgE = loadImage("MAimgE.png");
  MAimgF = loadImage("MAimgF.png");
  MAimgG = loadImage("MAimgG.png");
  MAimgI = loadImage("MAimgI.png");
  MAimgJ = loadImage("MAimgJ.png");
  MAimgK = loadImage("MAimgK.png");
  MAimgL = loadImage("MAimgL.png");
  MAimgM = loadImage("MAimgM.png");
  MAimgN = loadImage("MAimgN.png");
  MAimgO = loadImage("MAimgO.png");
  MAimgS = loadImage("MAimgS.png");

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
  // instead of an 11650px surface, so repaints are cheap and the cursor is smooth.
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
  // (header height + gaps) so the last image stays fully reachable — just
  // enough, so the dark frame doesn't trail empty starry space at the bottom.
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
let mHeroH = 420;                // hero TEXT-block height (refined in draw)
// Main images A..O are 16:9; MAimgS is a wide banner (3.717).
const MA_AR = 2000 / 1125;       // 1.778
const MA_S_AR = 2000 / 538;      // 3.717
const MA_STACK_COUNT = 14;       // A,B,C,D,E,F,G,I,J,K,L,M,N,O (no H), then banner S

function calculateCanvasSize() {
  isMobile = windowWidth < MOBILE_BP;
  if (isMobile) {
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

function mobileHeight() {
  const imgH = MW / MA_AR;             // 16:9 images at full width
  const bannerH = MW / MA_S_AR;        // wide banner
  // text block + 15 stacked 16:9 images + 1 banner + gaps
  return mHeroH + MA_STACK_COUNT * (imgH + M_IMG_GAP) + bannerH + 4;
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
  text("Moments APP", padX * sf, ty * sf, colW * sf);
  ty += 64;

  // Subtitle
  textFont(fontB);
  textSize(20 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 220); }
  text("AI-Driven Preventive Wellness", padX * sf, ty * sf, colW * sf);
  ty += 36;

  // Tags + team
  textSize(13 * sf);
  textLeading(19 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Interaction Design · AI Research · Prompting\nHuman-Centered Social Intervention — Screen\nTEAM: Daniela Buendia Olmos, Aashi Jain, Subin Choi, Vivian Gölz",
       padX * sf, ty * sf, colW * sf, 120 * sf);
  ty += 74;

  // Body
  textFont(fontB);
  textSize(15 * sf);
  textLeading(22 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 230); }
  const body = "This project explores how AI and design can promote longer, healthier lives through prevention. Moments is an app concept that reframes digital distraction as a chance for mindfulness and emotional resilience.\n\nThe project was built using AI as the primary research and design engine. Our team strategically crafted prompts, guided direction, and critically evaluated outputs — showing how human intention plus AI can shape meaningful preventive-wellness solutions.";
  text(body, padX * sf, ty * sf, colW * sf, 600 * sf);
  const bodyLines = mWrapLines(body, colW * sf, 15 * sf, fontB);
  ty += bodyLines * 22 + 24;

  // Record text-block height for sizing (images counted separately).
  mHeroH = ty;

  // Stacked full-bleed images A..O (16:9), then the wide banner S.
  const imgH = MW / MA_AR;
  const imgs = [MAimgA, MAimgB, MAimgC, MAimgD, MAimgE, MAimgF, MAimgG, MAimgI, MAimgJ, MAimgK, MAimgL, MAimgM, MAimgN, MAimgO];
  for (const im of imgs) {
    drawCullM(im, ty * sf, width, imgH * sf, scrollY);
    ty += imgH + M_IMG_GAP;
  }
  const bannerH = MW / MA_S_AR;
  drawCullM(MAimgS, ty * sf, width, bannerH * sf, scrollY);
  ty += bannerH;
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
  text("Moments APP", 100 * scaleFactor, 100 * scaleFactor);

  // ── Subtitle ──────────────────────────────────────────────────────────────
  textFont(fontB);
  textSize(40 * scaleFactor);
  { const _c = themeColor("text"); fill(_c[0], _c[1], _c[2], 200); }
  text("AI-Driven Preventive Wellness", 100 * scaleFactor, 220 * scaleFactor);

  // ── Tags ──────────────────────────────────────────────────────────────────
  textSize(25 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Interaction Design | AI Research | Prompting", 100 * scaleFactor, 300 * scaleFactor);
  text("Human-Centered Social Intervention - Screen", 100 * scaleFactor, 330 * scaleFactor);
  text("TEAM: Daniela Buendia Olmos, Aashi Jain, Subin Choi, Vivian Gölz", 100 * scaleFactor, 380 * scaleFactor);

  // ── Body Text ───────────────────────────────────────────────────────────────
  textSize(25 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "This project explores how artificial intelligence and design can promote longer, healthier lives through prevention. Moments is an interactive app concept that reframes digital distraction as an opportunity for mindfulness and emotional resilience.\n\n The entire project was developed using AI as the primary research and design engine, from insight generation to concept structuring and behavioral pattern analysis. Our role as a team was to strategically craft prompts, guide direction, and critically evaluate outputs, demonstrating how human intention combined with AI capability can shape meaningful preventive wellness solutions.",
    100 * scaleFactor,
    430 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );

  // ── Stacked full-width images (only drawn when on-screen for performance) ──
  const W = 1600 * scaleFactor;
  const H = 900 * scaleFactor;
  drawCull(MAimgA, 700 * scaleFactor, W, H);
  drawCull(MAimgB, 1450 * scaleFactor, W, H);
  drawCull(MAimgC, 2000 * scaleFactor, W, H);
  drawCull(MAimgD, 2900 * scaleFactor, W, H);
  drawCull(MAimgE, 3615 * scaleFactor, W, H);
  drawCull(MAimgF, 4325 * scaleFactor, W, H);
  drawCull(MAimgG, 4850 * scaleFactor, W, H);
  drawCull(MAimgI, 5585 * scaleFactor, W, H);
  drawCull(MAimgJ, 6380 * scaleFactor, W, H);
  drawCull(MAimgK, 7000 * scaleFactor, W, H);
  drawCull(MAimgL, 7900 * scaleFactor, W, H);
  drawCull(MAimgM, 8800 * scaleFactor, W, H);
  drawCull(MAimgN, 9630 * scaleFactor, W, H);
  drawCull(MAimgO, 10330 * scaleFactor, W, H);
  drawCull(MAimgS, 11070 * scaleFactor, W, 450 * scaleFactor);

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
