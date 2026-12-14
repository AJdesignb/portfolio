// ─────────────────────────────────────────────────────────────────────────────
// KARIGAR — case-study page sketch (viewport-canvas layout, same system as the
// other project pages). A fixed p5 canvas sits behind the header/footer; an
// invisible spacer (injected below) gives the page its real scroll height.
// ─────────────────────────────────────────────────────────────────────────────

let font;
let fontB;

let stars = [];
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

  noCursor();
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
  const topBuffer = 70;
  spacer.style.height = (CONTENT_HEIGHT * scaleFactor + topBuffer) + "px";
}

function calculateCanvasSize() {
  const baseWidth = 1600;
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

function draw() {
  background(248, 244, 236);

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
  fill(15);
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
  drawingContext.restore();
  pop();

  // ── Scrolled content block ──
  const contentPadTop = frameTop + 20 * scaleFactor;
  push();
  translate(offsetX, contentPadTop - (window.scrollY || 0));

  // Title
  textFont(font);
  textSize(120 * scaleFactor);
  fill(248, 244, 236);
  textAlign(LEFT, TOP);
  text("KARIGAR", 50 * scaleFactor, 100 * scaleFactor);

  // Subtitle
  textFont(fontB);
  textSize(40 * scaleFactor);
  fill(248, 244, 236, 200);
  text("A pass-and-play card game about the Crafts of India", 50 * scaleFactor, 200 * scaleFactor);

  textSize(25 * scaleFactor);
  fill(234, 255, 151);
  text("Game Design | Interactive Art | Cultural Heritage | Prototyping", 50 * scaleFactor, 280 * scaleFactor);
  text("MA Thesis — Interaction Design & Interactive Art | Cal State East Bay", 50 * scaleFactor, 315 * scaleFactor);

  // "What the hands remember, the world must not forget."
  textFont(fontB);
  textSize(28 * scaleFactor);
  fill(248, 244, 236, 230);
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
  fill(248, 244, 236);
  triangle(
    triCx - triR * 0.7, triCy - triR,
    triCx - triR * 0.7, triCy + triR,
    triCx + triR,       triCy
  );
  textFont(fontB);
  textSize(28 * scaleFactor);
  textAlign(LEFT, CENTER);
  fill(248, 244, 236);
  text("Play the game", playX + 104 * scaleFactor, triCy);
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
    stroke(248, 244, 236, 220);
    strokeWeight(1.5 * scaleFactor);
    rect(paperX, btnY, paperW, btnH, 12 * scaleFactor);
  }

  const fg = paperHover ? [248, 244, 236] : [248, 244, 236];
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
  text("Read my research paper \u2192", paperX + 66 * scaleFactor, mgCy);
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
  drawCustomCursor(playHover ? "PLAY" : (paperHover ? "READ" : null));
}

function mousePressed() {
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

function drawGalaxy(frameW, frameH) {
  const w = frameW || width;
  const h = frameH || height;
  noStroke();
  fill(255);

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
