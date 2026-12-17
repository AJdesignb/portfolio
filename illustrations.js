let redFolderOffset = 0;
let lblueFolderOffset = 0;
let pinkFolderOffset = 0;
let yellowFolderOffset = 0;
let dblueFolderOffset = 0;
let orangeFolderOffset = 0;

let lastScrollY = 0;
let scrollDirection = ""; // "down", "up", or ""
let scrollTimeout;

let font;
let fontB;

let IllusRedFolder;
let IllusLBlueFolder;
let IllusPinkFolder;
let IllusYellowFolder;
let IllusDBlueFolder;
let IllusOrangeFolder;
let IllusGreenFolder;

let IllusA;
let IllusB;
let IllusC;
let IllusD;
let IllusE;
let IllusF;
let IllusG;
let IllusH;
let IllusI;
let IllusJ;
let IllusK;
let IllusL;
let IllusM;
let IllusN;
let IllusO;
let IllusP;
let IllusQ;
let IllusR;
let IllusS;
let IllusT;

let emailB;
let LinkdIn;
let GitHb;
let Insta;

let stars = [];
const STAR_COUNT = 600;

const soundaidLink = "SoundAid.html";
const printproductionLink = "printproduction.html";
const balancingConnectionLink = "balancingconnections.html";
const hastashilpLink = "hastashilp.html"
const birdyGameLink = "https://ajdesignb.github.io/AJ-Github/TheBirdyProject/index.html";

let scaleFactor = 1;
let canvasWidth = 1600;

// ── Clouds (light-mode only; drift across the TOP of the page) ──
let cloudImgs = [];
let clouds = [];
const CLOUD_COUNT = 5;
const CLOUD_BAND_TOP = -60;    // start above the top edge so clouds fill from the very top
const CLOUD_BAND_BOTTOM = 220; // down to roughly where the folders begin
let canvasHeight = 5290; // adjust as you add more illustrations

function preload() {
  font  = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");

  cloudImgs = [loadImage("cloud1.png", () => {}, () => {}),
               loadImage("cloud2.png", () => {}, () => {})];
  IllusRedFolder = loadImage("IllusRedFolder.png");
  IllusLBlueFolder = loadImage("IllusLBlueFolder.png");
  IllusPinkFolder = loadImage("IllusPinkFolder.png");
  IllusYellowFolder = loadImage("IllusYellowFolder.png");
  IllusDBlueFolder = loadImage("IllusDBlueFolder.png");
  IllusOrangeFolder = loadImage("IllusOrangeFolder.png");
  IllusGreenFolder = loadImage("IllusGreenFolder.png");

  IllusA = loadImage("IllusA.png");
  IllusB = loadImage("IllusB.png");
  IllusC = loadImage("IllusC.png");
  IllusD = loadImage("IllusD.png");
  IllusE = loadImage("IllusE.png");
  IllusF = loadImage("IllusF.png");
  IllusG = loadImage("IllusG.png");
  IllusH = loadImage("IllusH.png");
  IllusI = loadImage("IllusI.png");
  IllusJ = loadImage("IllusJ.png");
  IllusK = loadImage("IllusK.png");
  IllusL = loadImage("IllusL.png");
  IllusM = loadImage("IllusM.png");
  IllusN = loadImage("IllusN.png");
  IllusO = loadImage("IllusO.png");
  IllusP = loadImage("IllusP.png");
  IllusQ = loadImage("IllusQ.png");
  IllusR = loadImage("IllusR.png");
  IllusS = loadImage("IllusS.png");
  IllusT = loadImage("IllusT.png");

  emailB  = loadImage("emailB.png");
  LinkdIn = loadImage("Linkdin.png");
  GitHb   = loadImage("GhubL.png");
  Insta   = loadImage("Insta.png");
}

function setup() {
  calculateCanvasSize();
  const cnv = createCanvas(canvasWidth, canvasHeight);
  const frame = document.querySelector(".canvas-frame");
  if (frame) cnv.parent(frame);

  initTheme();
  setupClouds();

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
    if (currentScrollY > lastScrollY) {
      scrollDirection = "down";
    } else if (currentScrollY < lastScrollY) {
      scrollDirection = "up";
    }
    lastScrollY = currentScrollY;
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      scrollDirection = "";
    }, 800);
  });

  noCursor(); // ← always last
}

function calculateCanvasSize() {
  const baseWidth  = 1600;
  const baseHeight = 5290;

  if (windowWidth < 768) {
    scaleFactor = 0.4;
  } else if (windowWidth < 1024) {
    scaleFactor = 0.6;
  } else if (windowWidth < 1440) {
    scaleFactor = 0.8;
  } else {
    scaleFactor = 1;
  }

  canvasWidth  = baseWidth  * scaleFactor;
  canvasHeight = baseHeight * scaleFactor;
}

function windowResized() {
  calculateCanvasSize();
  resizeCanvas(canvasWidth, canvasHeight);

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

// ─────────────────────────────────────────────────────────────────────────────
// DRAW
// ─────────────────────────────────────────────────────────────────────────────

function draw() {
  updateThemeBlend();
  // Illustrations: canvas flips with the theme — dark in dark mode, cream in
  // light mode (matching the page). Galaxy in dark; clouds up top in light.
  background(...themeColor("bg"));
  drawGalaxy();
  drawClouds(themeBlend);

  // ── FOLDER HOVER DETECTION ────────────────────────────────────────────────
  // Each hit area targets only the thin visible tab strip of that folder,
  // so stacked folders don't all fire at once.

    let redHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 150 * scaleFactor && mouseY <= 200  * scaleFactor;

    let lblueHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 200 * scaleFactor && mouseY <= 250  * scaleFactor;

    let pinkHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 250 * scaleFactor && mouseY <= 300  * scaleFactor;

    let yellowHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 300 * scaleFactor && mouseY <= 350  * scaleFactor;

    let dblueHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 350 * scaleFactor && mouseY <= 400  * scaleFactor;

    let orangeHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 400 * scaleFactor && mouseY <= 450  * scaleFactor;

  // ── SMOOTH LIFT ───────────────────────────────────────────────────────────
  // -25 = lift amount in base px. Increase for more dramatic pop.
  redFolderOffset    = lerp(redFolderOffset,    redHover    ? -55 * scaleFactor : 0, 0.15);
  lblueFolderOffset  = lerp(lblueFolderOffset,  lblueHover  ? -55 * scaleFactor : 0, 0.15);
  pinkFolderOffset   = lerp(pinkFolderOffset,   pinkHover   ? -55 * scaleFactor : 0, 0.15);
  yellowFolderOffset = lerp(yellowFolderOffset, yellowHover ? -55 * scaleFactor : 0, 0.15);
  dblueFolderOffset  = lerp(dblueFolderOffset,  dblueHover  ? -55 * scaleFactor : 0, 0.15);
  orangeFolderOffset = lerp(orangeFolderOffset, orangeHover ? -55 * scaleFactor : 0, 0.15);

  // ── DRAW FOLDERS (back to front) ──────────────────────────────────────────
  
  // Hoverable Folders - offset applied to Y
  if (IllusRedFolder) {
    image(IllusRedFolder, 30 * scaleFactor, 150 * scaleFactor + redFolderOffset, 1540 * scaleFactor, 800 * scaleFactor);
  }

  if (IllusLBlueFolder) {
    image(IllusLBlueFolder, 30 * scaleFactor, 200 * scaleFactor + lblueFolderOffset, 1540 * scaleFactor, 800 * scaleFactor);
  }

  if (IllusPinkFolder) {
    image(IllusPinkFolder, 30 * scaleFactor, 250 * scaleFactor + pinkFolderOffset, 1540 * scaleFactor, 800 * scaleFactor);
  }

  if (IllusYellowFolder) {
    image(IllusYellowFolder, 30 * scaleFactor, 300 * scaleFactor + yellowFolderOffset, 1540 * scaleFactor, 800 * scaleFactor);
  }

  if (IllusDBlueFolder) {
    image(IllusDBlueFolder, 30 * scaleFactor, 350 * scaleFactor + dblueFolderOffset, 1540 * scaleFactor, 800 * scaleFactor);
  }

  if (IllusOrangeFolder) {
    image(IllusOrangeFolder, 30 * scaleFactor, 400 * scaleFactor  + orangeFolderOffset, 1540 * scaleFactor, 800 * scaleFactor);
  }

  // Green draws first — bottom of stack, no hover
  if (IllusGreenFolder) {
    image(IllusGreenFolder, 30 * scaleFactor, 450 * scaleFactor, 1540 * scaleFactor, 800 * scaleFactor);
  }

  //Gallery img 1 faces
  image(
    IllusA,
    0 * scaleFactor,
    1300 * scaleFactor, 
    550 * scaleFactor, 
    600 * scaleFactor
  );

  //Gallery img 2 Afloat
  image(
    IllusB,
    540 * scaleFactor,
    1280 * scaleFactor, 
    500 * scaleFactor, 
    650 * scaleFactor
  );

  //Gallery img 3 Shopper girl BG
  image(
    IllusC,
    1070 * scaleFactor,
    1320 * scaleFactor, 
    500 * scaleFactor, 
    560 * scaleFactor
  );

  //Gallery img 3B Shopper girl 
  image(
    IllusT,
    1100 * scaleFactor,
    1260 * scaleFactor, 
    400 * scaleFactor, 
    740 * scaleFactor
  );


  //Gallery img 4 Monica O my Darling
  image(
    IllusD,
    30 * scaleFactor,
    1930 * scaleFactor, 
    480 * scaleFactor, 
    350 * scaleFactor
  );
  
  //Gallery img 6 Girl with the wine glass
  image(
    IllusF,
    1090 * scaleFactor,
    2010 * scaleFactor, 
    500 * scaleFactor, 
    500 * scaleFactor
  );

  //Gallery img 5 Hoshruba Laides with light
  image(
    IllusE,
    450 * scaleFactor,
    1960 * scaleFactor, 
    700 * scaleFactor, 
    650 * scaleFactor
  );
  
  //Gallery img 7 Hoshruba Cover Illustration
  image(
    IllusG,
    30 * scaleFactor,
    2310 * scaleFactor, 
    480 * scaleFactor, 
    700 * scaleFactor
  );

  //Gallery img 8 Green Cartoon girl
  image(
    IllusH,
    520 * scaleFactor,
    2600 * scaleFactor, 
    520 * scaleFactor, 
    520 * scaleFactor
  );
  
  //Gallery img 9 Bombay Blues full Illustrartion
  image(
    IllusI,
    1050 * scaleFactor,
    2530 * scaleFactor, 
    520 * scaleFactor, 
    520 * scaleFactor
  );

  //Gallery img 10 Yoga Lady Illustration
  image(
    IllusJ,
    0 * scaleFactor,
    3030 * scaleFactor, 
    550 * scaleFactor, 
    550 * scaleFactor
  );
  
  //Gallery img 11 Hoshruba Jail Illustration
  image(
    IllusK,
    510 * scaleFactor,
    3130 * scaleFactor, 
    550 * scaleFactor, 
    680 * scaleFactor
  );

  //Gallery img 12 Hoshruba Ladies
  image(
    IllusL,
    1050 * scaleFactor,
    3080 * scaleFactor, 
    520 * scaleFactor, 
    700 * scaleFactor
  );

  //Gallery img 14 box Illustration
  image(
    IllusN,
    540 * scaleFactor,
    3840 * scaleFactor, 
    500 * scaleFactor, 
    500 * scaleFactor
  );

  //Gallery img 13 Whale Illustration
  image(
    IllusM,
    30 * scaleFactor,
    3610 * scaleFactor, 
    550 * scaleFactor, 
    650 * scaleFactor
  );

  //Gallery img 15 Corona Illustrations
  image(
    IllusO,
    1050 * scaleFactor,
    3800 * scaleFactor, 
    570 * scaleFactor, 
    620 * scaleFactor
  );

  //Gallery img 16 Hoshruba eyes Illustration
  image(
    IllusP,
    30 * scaleFactor,
    4290 * scaleFactor, 
    550 * scaleFactor, 
    550 * scaleFactor
  );

  //Gallery img 17 Eye Sketch
  image(
    IllusQ,
    1140 * scaleFactor,
    4440 * scaleFactor, 
    450 * scaleFactor, 
    350 * scaleFactor
  );

  //Gallery img 18 box Illustration
  image(
    IllusS,
    620 * scaleFactor,
    4370 * scaleFactor, 
    460 * scaleFactor, 
    460 * scaleFactor
  );

  //Gallery img 19 Waves
  image(
    IllusR,
    0 * scaleFactor,
    4640 * scaleFactor, 
    1600 * scaleFactor, 
    650 * scaleFactor
  );

  drawCustomCursor(); // ← always last so it's on top of everything
}

// ─────────────────────────────────────────────────────────────────────────────
// GALAXY
// ─────────────────────────────────────────────────────────────────────────────

// Build drifting clouds confined to the top band. Alternating direction/art.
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
      alpha: random(0.55, 0.9)
    });
  }
}

// Draw clouds (design space). vis = fade-in amount (light mode).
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

function drawGalaxy() {
  const vis = 1 - themeBlend;          // galaxy only in dark mode
  if (vis <= 0.001) return;
  noStroke();
  fill(255, 255, 255, 255 * vis);

  for (let s of stars) {
    const twinkle  = random(-0.3, 0.3);
    const starSize = max(0.5, s.size + twinkle);
    circle(s.x, s.y, starSize);
    s.y += s.speed;
    if (s.y > height) {
      s.y = 0;
      s.x = random(width);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MOUSE
// ─────────────────────────────────────────────────────────────────────────────

function mousePressed() {
  // Red folder click — leads to SoundAid
  // Red (Storytelling Projects), Light Blue (Game Design) and
  // Pink (Branding Projects) folders have no links for now.

  // Dark blue folder click - leads to The Birdy Game (opens in a new tab)
  let dblueClick =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 350 * scaleFactor && mouseY <= 400  * scaleFactor;

  if (dblueClick) {
    window.open(birdyGameLink, "_blank", "noopener,noreferrer");
    return;
  }

  // Orange (Type & Print) folder has no link for now.
}

function drawCustomCursor() {
  let label = "";

  // Check which folder is hovered and assign label
  let redHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 150 * scaleFactor && mouseY <= 200  * scaleFactor;

  let lblueHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 200 * scaleFactor && mouseY <= 250  * scaleFactor;

  let pinkHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 250 * scaleFactor && mouseY <= 300  * scaleFactor;

  let yellowHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 300 * scaleFactor && mouseY <= 350  * scaleFactor;

  let dblueHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 350 * scaleFactor && mouseY <= 400  * scaleFactor;

  let orangeHover =
    mouseX >= 30  * scaleFactor && mouseX <= 1570 * scaleFactor &&
    mouseY >= 400 * scaleFactor && mouseY <= 450  * scaleFactor;

  // Only folders with a working link show an action label
  if (dblueHover)  label = "PLAY";

  // Draw cursor
  // Draw cursor
  push();
  let cursorSize = label ? 70 * scaleFactor : 60 * scaleFactor;

  stroke(248, 244, 236);
  strokeWeight(2);
  fill(0);
  circle(mouseX, mouseY, cursorSize);

  if (label) {
    // Folder hover label
    noStroke();
    textFont(fontB);
    textSize(18 * scaleFactor);
    textAlign(CENTER, CENTER);
    fill(248, 244, 236);
    text(label, mouseX, mouseY);

  } else if (scrollDirection === "down") {
    // Down arrow
    stroke(248, 244, 236);
    strokeWeight(2 * scaleFactor);
    let a = 7 * scaleFactor;
    line(mouseX, mouseY - a, mouseX, mouseY + a);         // vertical line
    line(mouseX, mouseY + a, mouseX - a, mouseY);         // left leg
    line(mouseX, mouseY + a, mouseX + a, mouseY);         // right leg

  } else if (scrollDirection === "up") {
    // Up arrow
    stroke(248, 244, 236);
    strokeWeight(2 * scaleFactor);
    let a = 7 * scaleFactor;
    line(mouseX, mouseY + a, mouseX, mouseY - a);         // vertical line
    line(mouseX, mouseY - a, mouseX - a, mouseY);         // left leg
    line(mouseX, mouseY - a, mouseX + a, mouseY);         // right leg
  } else {
    // idle: a little lime sparkle star
    noStroke();
    fill(234, 255, 151);
    drawSparkle(mouseX, mouseY, 11 * scaleFactor, 3.6 * scaleFactor);
  }

  pop();
}

// 4-point sparkle (✦): outer points at r, concave inner points at innerR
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