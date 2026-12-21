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
let canvasWidth = 1600;         // logical content width (design space)
// Last content (HoshimgE/K) sits at y=5310 and is 610 tall → ends at ~5920.
// Add a small margin so the scroll (and dark frame) ends just past it.
const CONTENT_HEIGHT = 5920;    // logical content height (design space)
let canvasHeight = 5920;

let Hoshimg;
let HoshimgB;
let HoshimgC;
let HoshimgD;
let HoshimgE;
let HoshimgF;
let HoshimgG;
let HoshimgH;
let HoshimgI;
let HoshimgJ;
let HoshimgK;

let emailB;
let LinkdIn;
let GitHb;
let Insta;

function preload() {
  cloudImgs = [loadImage("cloud1.png", () => {}, () => {}),
               loadImage("cloud2.png", () => {}, () => {})];
  font = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");
  Hoshimg  = loadImage("Hoshimg.png");
  HoshimgB = loadImage("HoshimgB.jpg");
  HoshimgC = loadImage("HoshimgC.png");
  HoshimgD = loadImage("HoshimgD.jpg");
  HoshimgE = loadImage("HoshimgE.png"); // replaced jpg → png
  HoshimgF = loadImage("HoshimgF.jpg");
  HoshimgG = loadImage("HoshimgG.jpg");
  HoshimgH = loadImage("HoshimgH.jpg");
  HoshimgI = loadImage("HoshimgI.png"); // replaced jpg → png
  HoshimgJ = loadImage("HoshimgJ.jpg");
  HoshimgK = loadImage("HoshimgK.jpg");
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
  // instead of a 6000px surface, so repaints are cheap and the cursor is smooth.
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
  const contentH = isMobile ? mMeasuredH : CONTENT_HEIGHT;
  spacer.style.height = (contentH * scaleFactor + topBuffer) + "px";
}

// ── Mobile layout (phones < 768px): single-column, full-bleed images, stacked
//    poem stanzas. mMeasuredH holds the total content height from the last pass.
const MOBILE_BP = 768;
let isMobile = false;
const MW = 430;
const M_PADX = 22;
const M_IMG_GAP = 10;
let mMeasuredH = 6000;   // refined each frame by drawMobile()

function calculateCanvasSize() {
  isMobile = windowWidth < MOBILE_BP;
  if (isMobile) {
    scaleFactor = windowWidth / MW;
    canvasWidth = windowWidth;
    canvasHeight = mMeasuredH * scaleFactor;   // set after first mobile layout pass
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

// Poem stanzas (clean text; mobile wraps naturally). Desktop uses its own copies.
const M_STANZAS = [
  "What do you do when, once what was magic, becomes the poison for the town? This world that was a miracle created becomes a snake that gulps you down. Who is to be blamed? This world, the magicians or the imposters who reside?! What did you do to my eyes? What did you do to my mind? How did you change my sight? Now I feel I'm blind...\n\nWhy did you leave the twinkle in your heart behind? Why did you change your mind? I see you walking forward wearing this mask, drowning yourself deep down in the pool of doubt! I made each one of you with a fire in your heart. A fire that burns within, made you shine bright and find your own path.",
  "Yet far above from here, I see this trail of fear, as dingy is this path, I follow it to there, where the sounds of all who are caged behind this mask are refusing to fight for their own lost light! Walking blindly following the mass, smothering their own laughs, their faces, their bodies, the fire in their hearts...\n\nWho is this trickster leading this trail?! Who is this imposter taking over their tale?! How did this miracle, this tilism, this O' so magical world of thee, become this ugly sphere of lies, sham, pretence and trickery?! What is it that my magicians seek?! Who is making their magic weak?! What are they trading their fire for?! What is it that they want more?!",
  "When I made them, I made them complete. I made them of magic, with a little dust of love, pinch of sorrows, dash of adventures, dollops of courage and a heartbeat. Take off the false armour, and hear it beat! See the light shine bright and stand on your feet!\n\nI say you break free from the shackles you have tied, take off that mask, there is no need to hide! Tell the world you are someone else, spread your wings & show your wealth... This colour, this mole, those freckles are yours. O magician, own up now or you'll forever be lost, in this maze of darkness & at what cost?!",
  "Deemed insignificant by your own unsettled mind! If you still choose to turn blind... then I demand it all back! O'Ungracious magician, there is nothing that you lack!\n\nI demand the parts of you that are tucked away so deep, I demand your fragments, your ruins, every piece of debris you choose to leap! Give it all to me, I will only love you more fiercely. Release every strand of your tightly woven existence, else you don't deserve to be!"
];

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
  drawGalaxy(width, 600 * sf);
  drawClouds(themeBlend);
  pop();

  push();
  translate(0, -scrollY);
  textAlign(LEFT, TOP);
  let ty = (headerPx / sf) + 24;

  // Title (2 lines)
  textFont(font);
  textSize(42 * sf);
  textLeading(46 * sf);
  fill(fg[0], fg[1], fg[2]);
  text("ANGRY GOD'S DILEMMA ~ A Lament", padX * sf, ty * sf, colW * sf);
  ty += mWrapLines("ANGRY GOD'S DILEMMA ~ A Lament", colW * sf, 42 * sf, font) * 46 + 14;

  // Subtitle
  textFont(fontB);
  textSize(19 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 220); }
  text("Inspired by Tilism e-Hoshruba", padX * sf, ty * sf, colW * sf);
  ty += 34;

  // Tags
  textSize(13 * sf);
  textLeading(19 * sf);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Storytelling · Illustration · Typography\n8 Weeks · Bangalore, India", padX * sf, ty * sf, colW * sf, 60 * sf);
  ty += 52;

  // Intro paragraph
  ty = mPara(
    "This project adapts magical excerpts from Tilism-e-Hoshruba to explore how its fictional world reflects issues in our real one. Inspired by Amar Ayyar's Zambil trickery, where he disguises himself to deceive others, the work draws parallels to how people today hide their true identities to appear socially acceptable.\n\nThrough this reinterpretation, it raises questions about gender stereotypes, individuality, self-view, and self-acceptance — using the story's aesthetic, magic, and narrative twists to highlight contemporary social crises and encourage readers to reflect on their own identities.",
    padX, ty, colW, 15, sf, 230);
  ty += 18;

  // Cover image (HoshimgB, full-bleed)
  ty = mImg(HoshimgB, ty, 1.415, sf, scrollY);

  // "The Lament" heading
  textFont(font); textSize(34 * sf); textLeading(38 * sf);
  fill(fg[0], fg[1], fg[2]); textAlign(LEFT, TOP);
  text("The Lament", padX * sf, ty * sf, colW * sf);
  ty += 50;

  // 4 stanzas stacked
  for (const st of M_STANZAS) {
    ty = mPara(st, padX, ty, colW, 15, sf, 230);
    ty += 20;
  }
  // Credit
  textFont(fontB); textSize(13 * sf);
  { const c = themeColor("text"); fill(c[0], c[1], c[2], 180); }
  textAlign(LEFT, TOP);
  text("~ Written by, Aashi J. (2021)", padX * sf, ty * sf, colW * sf);
  ty += 36;

  // Project images
  ty = mImg(HoshimgC, ty, 1.778, sf, scrollY);
  ty = mImg(HoshimgF, ty, 1.415, sf, scrollY);
  ty = mImg(HoshimgG, ty, 1.415, sf, scrollY);

  // "Illustrated Excerpts" heading
  textFont(font); textSize(34 * sf); textLeading(38 * sf);
  fill(fg[0], fg[1], fg[2]); textAlign(LEFT, TOP);
  text("Illustrated Excerpts from the Poem...", padX * sf, ty * sf, colW * sf);
  ty += mWrapLines("Illustrated Excerpts from the Poem...", colW * sf, 34 * sf, font) * 38 + 14;

  // Excerpt images
  ty = mImg(HoshimgJ, ty, 1.415, sf, scrollY);
  ty = mImg(HoshimgD, ty, 1.415, sf, scrollY);
  ty = mImg(HoshimgE, ty, 1.416, sf, scrollY);
  ty = mImg(HoshimgK, ty, 1.488, sf, scrollY);

  pop();

  // Record total height for the spacer/canvas.
  mMeasuredH = ty + 20;
}

// Draw a wrapped paragraph; returns the new y (design px). size in design px.
function mPara(str, padX, y, colW, size, sf, alpha) {
  push();
  textFont(fontB);
  textSize(size * sf);
  textLeading((size + 7) * sf);
  const c = themeColor("text");
  fill(c[0], c[1], c[2], alpha);
  textAlign(LEFT, TOP);
  text(str, padX * sf, y * sf, colW * sf, 2000 * sf);
  pop();
  const lines = mWrapLines(str, colW * sf, size * sf, fontB);
  return y + lines * (size + 7) + 6;
}

// Draw a full-bleed image at its aspect ratio; returns new y.
function mImg(img, y, ar, sf, scrollY) {
  const h = MW / ar;
  if (img) {
    const vh = window.innerHeight || height;
    const top = y * sf - scrollY;
    if (!(top + h * sf < -300 || top > vh + 300)) image(img, 0, y * sf, width, h * sf);
  }
  return y + h + M_IMG_GAP;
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
  text("ANGRY GOD'S", 50 * scaleFactor, 100 * scaleFactor);
  text("DILEMMA ~ A Lament", 50 * scaleFactor, 200 * scaleFactor);

  // ── Subtitle ──────────────────────────────────────────────────────────────
  textFont(fontB);
  textSize(40 * scaleFactor);
  { const _c = themeColor("text"); fill(_c[0], _c[1], _c[2], 200); }
  text("Inspired by Tilism e-Hoshruba", 50 * scaleFactor, 320 * scaleFactor);

  textSize(25 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend));
  text("Storytelling | Illustration | Typography", 50 * scaleFactor, 400 * scaleFactor);
  text("8 Weeks | Bangalore, India", 50 * scaleFactor, 430 * scaleFactor);

  // 2nd image (here because we wanted an overlap)
  drawCull(HoshimgB, 0 * scaleFactor, 980 * scaleFactor, 1600 * scaleFactor, 1100 * scaleFactor);

  // Cover Image
  drawCull(Hoshimg, 690 * scaleFactor, 0 * scaleFactor, 900 * scaleFactor, 1100 * scaleFactor);

  // Body Text - positioned below image
  textSize(25 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "This project adapts magical excerpts from Tilism-e-Hoshruba \n to explore how its fictional world reflects issues in our real one. \n Inspired by Amar Ayyar's Zambil trickery where he disguises \n himself to deceive others, the work draws parallels to how \n people today often hide their true identities to appear \n socially acceptable.\n\nThrough this reinterpretation, the project raises questions \n about gender stereotypes, individuality, self-view, and \n self-acceptance. By using the story's aesthetic, magic, and \n narrative twists, it aims to creatively highlight contemporary \n social crises and encourage readers to reflect on their \n own identities.",
    50 * scaleFactor,
    500 * scaleFactor,
    1400 * scaleFactor,
    1500 * scaleFactor
  );

  textFont(font);
  textSize(60 * scaleFactor);
  fill(...themeColor("text"));
  textAlign(LEFT, TOP);
  text("ANGRY GOD'S Dilemma ~ The Lament", 50 * scaleFactor, 2130 * scaleFactor);

  textSize(20 * scaleFactor);
  textFont(fontB);
  fill(...themeColor("text"));
  text(
    "What do you do when, \n once what was magic, \n becomes the poison for the town?,\n this world that was a miracle created...\n becomes a snake that gulps you down. \n Who is to be blamed? \n This world, the magicians or the \n imposters who reside?! \n What did you do to my eyes? \n What did you do to my mind? \n How did you change my sight? \n Now I feel I'm blind...\n\n Why did you leave the twinkle\n in your heart behind? \n Why did you change your mind? \n I see you walking forward \n wearing this mask...\n Drowning yourself deep down in \n the pool of doubt! \n I made each one of you, \n with a fire in your heart.\n A fire that burns within,\n made you shine bright and \n find your own path.",
    50 * scaleFactor,
    2210 * scaleFactor,
    1400 * scaleFactor,
    1500 * scaleFactor
  );

  text("Yet far above from here,\n I see this trail of fear,\n as dingy is this path,\n I follow it to there,\n where the sounds of all\n who are caged behind this mask,\n are refusing to fight \n for their own lost light!\n Walking blindly following the mass,\n smothering their own laughs,\n their faces, their bodies,\n the fire in their hearts...\n\n Who is this trickster leading this trail?! \n who is this imposter \n taking over their tale?!\n How did this miracle, this tilism,\n this O' so magical world of thee!,\n become this ugly sphere of lies, sham,\n pretence and trickery?!\n What is it that my magicians seek?!\n Who is it, that's making their\n magic weak?!\n What are they trading their fire for?!\n What is it that they want more?!",
    430 * scaleFactor,
    2210 * scaleFactor,
    1400 * scaleFactor,
    1500 * scaleFactor
  );

  text("When I made them,\n I made them complete.\n I made them of magic,\n with a little dust of love,\n pinch of sorrows,\n dash of adventures,\n dollops of courage \n and a heartbeat.\n Take off the false armour,\n and hear it beat! \n See the light shine bright\n and stand on your feet!\n\n I say you break free\n from the shackles you have tied, \n take off that mask, \n there is no need to hide! \n Tell the world you are someone else,\n spread your wings & show your wealth...\n This colour, this mole,\n those freckles are yours. \n O magician, own up now \n or you'll forever be lost,\n in this maze of darkness \n & at what cost?!",
    810 * scaleFactor,
    2210 * scaleFactor,
    1400 * scaleFactor,
    1500 * scaleFactor
  );

  text("Deemed insignificant \n by your own unsettled mind! \n If you still choose to turn blind... \n then I demand it all back! \n O'Ungracious magician, \n there is nothing that you lack! \n\n I demand the parts of you \n that are tucked away so deep, \n I demand your fragments, your ruins, \n every piece of debris you choose to leap! \n Give it all to me, \n I will only love you more fiercely. \n Release every strand of your \n tightly woven existence, \n else you don't deserve to be!",
    1190 * scaleFactor,
    2210 * scaleFactor,
    1400 * scaleFactor,
    1500 * scaleFactor
  );

  textSize(15 * scaleFactor);
  text("~ Written by, Aashi J. (2021)",
    1260 * scaleFactor,
    2630 * scaleFactor,
    1400 * scaleFactor,
    1500 * scaleFactor
  );

  // project renders
  drawCull(HoshimgC, 0 * scaleFactor, 2885 * scaleFactor, 1600 * scaleFactor, 850 * scaleFactor);
  drawCull(HoshimgF, 0 * scaleFactor, 3785 * scaleFactor, 800 * scaleFactor, 610 * scaleFactor);
  drawCull(HoshimgG, 800 * scaleFactor, 3785 * scaleFactor, 800 * scaleFactor, 610 * scaleFactor);

  // Process sketches...
  // image(HoshimgH, 0, 4450, 800, 600);
  // image(HoshimgI, 800, 4450, 800, 600);

  textFont(font);
  textSize(120 * scaleFactor);
  fill(...themeColor("text"));
  text("Illustrated Excerpts", 50 * scaleFactor, 4450 * scaleFactor);
  text("from the Poem...", 500 * scaleFactor, 4550 * scaleFactor);

  // excerpt 1
  drawCull(HoshimgJ, 0 * scaleFactor, 4700 * scaleFactor, 800 * scaleFactor, 610 * scaleFactor);
  // excerpt 2
  drawCull(HoshimgD, 800 * scaleFactor, 4700 * scaleFactor, 800 * scaleFactor, 610 * scaleFactor);
  // excerpt 3
  drawCull(HoshimgE, 0 * scaleFactor, 5310 * scaleFactor, 800 * scaleFactor, 610 * scaleFactor);
  // excerpt 4
  drawCull(HoshimgK, 800 * scaleFactor, 5310 * scaleFactor, 800 * scaleFactor, 610 * scaleFactor);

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
