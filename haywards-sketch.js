// ─────────────────────────────────────────────────────────────────────────────
// HAYWARDS BRAND EXPLORATIONS — viewport-canvas version
// (fixed viewport-sized canvas + scroll-offset content + custom cursor)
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
let canvasWidth = 1600; // logical content width (design space)

let coverImg;
let tmrImgs = [];   // Haywards _TMR 2..12, stacked full-width in order

// Dynamic content height — computed from the stacked image heights once loaded.
let contentBottom = 13300;   // sensible default until images report their sizes
let lastSpacerH = -1;

function preload() {
  cloudImgs = [loadImage("cloud1.png", () => {}, () => {}),
               loadImage("cloud2.png", () => {}, () => {})];
  font  = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");
  coverImg = loadImage("Haywards cover.png");
  for (let i = 2; i <= 12; i++) {
    tmrImgs.push(loadImage("Haywards _TMR " + i + ".png"));
  }
}

function setup() {
  // Don't let the browser restore an old scroll position onto our tall spacer,
  // which would translate all content off-screen on reload.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  calculateCanvasSize();

  // VIEWPORT-SIZED canvas (fixed to the screen). The page scrolls via a spacer
  // div; we draw content offset by scrollY. Keeps the canvas tiny (~1 screen)
  // instead of a 13300px surface, so repaints are cheap and the cursor is smooth.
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

  // Spacer (sized once images report dimensions, kept updated in draw()).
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
  // Mobile: size from the design-space content height × scale, tight footer.
  // Desktop: content bottom (screen px) + a buffer for the top padding.
  let h;
  if (isMobile) {
    const topBuffer = 10;
    h = Math.round(mobileHeight() * scaleFactor + topBuffer);
  } else {
    const topBuffer = 70;
    h = Math.round(contentBottom + topBuffer);
  }
  if (h !== lastSpacerH) {           // only touch the DOM when it changes
    spacer.style.height = h + "px";
    lastSpacerH = h;
  }
}

// ── Mobile layout (phones < 768px): full-bleed, stacked. ─────────────────────
const MOBILE_BP = 768;
let isMobile = false;
const MW = 430;                 // mobile design width
const M_PADX = 22;
const M_IMG_GAP = 10;
let mHeroH = 480;               // hero block height (design units), set in drawMobile
const HW_AR = 1.415;            // all 11 TMR images share this aspect ratio
const HW_COVER_AR = 1.0;        // cover is square
const HW_TMR_COUNT = 11;        // TMR 2..12

// Total mobile content height (design units). Cover is drawn full-bleed at the
// top of the image stack, then 11 TMR slides. Matches drawMobile() exactly so
// the spacer leaves no gap before the footer.
function mobileHeight() {
  const coverH = MW / HW_COVER_AR;
  const imgH = MW / HW_AR;
  return mHeroH
    + coverH + M_IMG_GAP
    + HW_TMR_COUNT * (imgH + M_IMG_GAP);
}

function calculateCanvasSize() {
  isMobile = windowWidth < MOBILE_BP;
  if (isMobile) {
    scaleFactor = windowWidth / MW;
    canvasWidth = windowWidth;
    return;
  }
  const baseWidth = 1600; // the content's design width

  // Scale the 1600px design space to fit the viewport width, but never scale
  // UP past 1:1 — content caps at 1600px wide and sits centered with margins.
  const sidePadding = 48;
  scaleFactor = Math.min(1, (windowWidth - sidePadding * 2) / baseWidth);

  canvasWidth = baseWidth * scaleFactor;
}

function windowResized() {
  calculateCanvasSize();
  resizeCanvas(windowWidth, windowHeight);
  lastSpacerH = -1;   // force spacer recompute at the new scale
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
  updateThemeBlend();
  // Cream page background on the sides (matches the rest of the site).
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

  // ── Left column: title + copy ──
  const leftX = 50 * scaleFactor;
  const leftW = 760 * scaleFactor;

  textFont(font);
  textSize(110 * scaleFactor);
  fill(...themeColor("text"));
  textAlign(LEFT, TOP);
  text("HAYWARDS BRAND", leftX, 100 * scaleFactor);
  text("EXPLORATIONS", leftX, 210 * scaleFactor);

  textFont(fontB);
  textSize(40 * scaleFactor);
  { const _c = themeColor("text"); fill(_c[0], _c[1], _c[2], 200); }
  text("Brand Exploration", leftX, 350 * scaleFactor);

  textSize(25 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Branding | Packaging | Typography", leftX, 425 * scaleFactor);

  textSize(26 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "A creative exploration of a Modern Retro theme for the Haywards brand — " +
    "bringing back the old with a flavour of the new (à la The Archies) to " +
    "rebrand the packaging for Haywards 5000.",
    leftX,
    510 * scaleFactor,
    leftW,
    600 * scaleFactor
  );

  // ── Right side: cover image, beside the title & copy ──
  let coverBottom = 0;
  if (coverImg && coverImg.width) {
    const imgAr = coverImg.width / coverImg.height;
    const iw = 800 * scaleFactor;
    const ih = iw / imgAr;
    const ix = contentW - iw; // touching the right edge of the content column
    const iy = 0;
    cullImage(coverImg, ix, iy, iw, ih);
    coverBottom = iy + ih;
  }

  // ── Full-width stacked images below the intro (natural aspect ratio) ──
  // Compute each image's Y as we go, cull off-screen ones, and track the bottom.
  // tmrImgs[0] = TMR 2, [1] = TMR 3, [2] = TMR 4, ... so TMR 4 is index 2.
  let y = Math.max(720 * scaleFactor, coverBottom + 20 * scaleFactor);
  for (let i = 0; i < tmrImgs.length; i++) {
    const img = tmrImgs[i];
    if (!img || !img.width) continue;
    const tw = contentW;
    const th = tw * (img.height / img.width);
    // TMR 4 (index 2) shows a 1px gap on the left — nudge it 1px left.
    const x = (i === 2) ? -1 : 0;
    cullImage(img, x, y, tw, th);
    y += th;
  }

  pop(); // end scrolled content block

  // Keep the scroll spacer in sync with the real content bottom.
  contentBottom = y + 20 * scaleFactor; // small margin past the last image
  setSpacerHeight();

  // Cursor in SCREEN space (not scrolled).
  drawPortfolioCursor("", mouseX, mouseY);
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

  // Galaxy + clouds band behind the hero.
  push();
  translate(0, -scrollY);
  drawGalaxy(width, mHeroH * sf);
  drawClouds(themeBlend);
  pop();

  push();
  translate(0, -scrollY);
  textAlign(LEFT, TOP);
  let ty = (headerPx / sf) + 24;

  // Title
  textFont(font);
  textSize(40 * sf); textLeading(44 * sf);
  fill(fg[0], fg[1], fg[2]);
  const title = "HAYWARDS BRAND EXPLORATIONS";
  text(title, padX * sf, ty * sf, colW * sf);
  ty += mWrapLines(title, colW * sf, 40 * sf, font) * 44 + 14;

  // Subtitle
  textFont(fontB); textSize(20 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 220); }
  text("Brand Exploration", padX * sf, ty * sf, colW * sf);
  ty += 36;

  // Tags
  textSize(14 * sf); textLeading(20 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Branding · Packaging · Typography", padX * sf, ty * sf, colW * sf, 60 * sf);
  ty += 30;

  // Body copy
  textFont(fontB); textSize(15 * sf); textLeading(22 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 230); }
  const body = "A creative exploration of a Modern Retro theme for the Haywards brand — bringing back the old with a flavour of the new (à la The Archies) to rebrand the packaging for Haywards 5000.";
  text(body, padX * sf, ty * sf, colW * sf, 400 * sf);
  ty += mWrapLines(body, colW * sf, 15 * sf, fontB) * 22 + 24;

  mHeroH = ty;

  // ── Stacked full-bleed images: square cover first, then TMR 2..12 ──
  const coverH = MW / HW_COVER_AR;
  if (coverImg && coverImg.width) {
    const top = ty * sf - scrollY, vh = window.innerHeight || height;
    if (!(top + coverH * sf < -300 || top > vh + 300))
      image(coverImg, 0, ty * sf, width, coverH * sf);
  }
  ty += coverH + M_IMG_GAP;

  const imgH = MW / HW_AR;
  for (const im of tmrImgs) {
    if (im && im.width) {
      const top = ty * sf - scrollY, vh = window.innerHeight || height;
      if (!(top + imgH * sf < -300 || top > vh + 300))
        image(im, 0, ty * sf, width, imgH * sf);
    }
    ty += imgH + M_IMG_GAP;
  }
  pop();

  // Keep the spacer in sync (mHeroH may have changed after first layout).
  lastSpacerH = -1;
  setSpacerHeight();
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

// Draw an image at content-space (x, y) size (w, h) only if within the viewport.
function cullImage(img, x, y, w, h) {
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
