let font;
let fontB;
let Starimg;
// Clouds (light-mode only; drift across the TOP of the page)
let cloudImgs = [];
let clouds = [];
const CLOUD_COUNT = 5;
const CLOUD_BAND_TOP = -60;
const CLOUD_BAND_BOTTOM = 220;

let DwnldB;
let email;
let emailB;
let lcshn;

let Insta;
let LinkdIn;
let GitHb;

let illus;

let stars = [];
const STAR_COUNT = 600;

// Custom cursor scroll-direction tracking
let lastScrollY = 0;
let scrollDirection = "";
let scrollTimeout;

let scaleFactor = 1;
let canvasWidth = 1600;
let canvasHeight = 1200;

function preload() {
  font = loadFont("Rosean.ttf");
  fontB = loadFont("Coolvetica Rg.otf");
  Starimg = loadImage("Star.png");
  cloudImgs = [loadImage("cloud1.png", () => {}, () => {}),
               loadImage("cloud2.png", () => {}, () => {})];
  DwnldB = loadImage("Dwnld.gif");
  email = loadImage("email.png");
  emailB = loadImage("emailB.png");
  lcshn = loadImage("Lcshn.png");
  LinkdIn = loadImage("Linkdin.png");
  GitHb = loadImage("GhubL.png");
  Insta = loadImage("Insta.png");
  illus = loadImage("ContactPIllus.png");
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
      size: random(1, 3) * scaleFactor,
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

  noCursor(); // hide the real cursor — we draw a custom one
}

function calculateCanvasSize() {
  const baseWidth = 1600;
  const baseHeight = 1200;
  
  if (windowWidth < 768) {
    scaleFactor = 0.4;
    canvasWidth = baseWidth * scaleFactor;
    canvasHeight = baseHeight * scaleFactor;
  } else if (windowWidth < 1024) {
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

function draw() {
  updateThemeBlend();
  // Canvas flips with the theme: dark in dark mode, cream in light mode.
  // Galaxy in dark; clouds drift across the top in light.
  background(...themeColor("bg"));
  drawGalaxy();
  drawClouds(themeBlend);

  // Main Heading — cream in dark, black in light.
  textFont(font);
  textSize(120 * scaleFactor);
  fill(...themeColor("text"));
  textAlign(LEFT, TOP);
  text("Hello! I am Aashi", 150 * scaleFactor, 100 * scaleFactor);

  // body — lime in dark mode → near-black (slightly transparent) in light mode,
  // matching the home page's intro-copy treatment.
  textFont(fontB);
  textSize(35 * scaleFactor);
  fill(lerp(234, 28, themeBlend), lerp(255, 26, themeBlend), lerp(151, 22, themeBlend), 215);
  text(
    "I’m a product & UX designer with a graphic design foundation and 4+ years \n of experience collaborating with global brands including Amazon and \n Anheuser-Busch InBev. Rooted in Visual Communications and Strategic \n Branding, I design clear, purposeful solutions that sit at the intersection \n of product thinking, strategy, and visual craft. \n\n I’m currently pursuing a Master’s in Interaction Design & Interactive Art \n at California State University, East Bay, where I’m deepening my focus on \n product-focused digital experiences, user-centered design, interactive \n storytelling, & AI-driven creative workflows. I’m especially interested \n in how emerging technologies can enhance usability, storytelling,\n and impact at scale.\n\n My approach blends product thinking with strong visual systems \n and thoughtful storytelling to build experiences that feel both \n intuitive and impactful.",
    50 * scaleFactor,
    250 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );
  
  image(
    illus, 
    600 * scaleFactor,
    50 * scaleFactor,
    1000 * scaleFactor,
    1000 * scaleFactor
  );

  //Resume Button — always lime green (both themes)
  push();
  noStroke();
  fill(234, 255, 151);
  rect(
    1273 * scaleFactor, 
    0 * scaleFactor, 
    200 * scaleFactor, 
    250 * scaleFactor, 
    0 * scaleFactor,
    0 * scaleFactor,
    50 * scaleFactor,
    50 * scaleFactor
  );
  pop();
  
  image(
    DwnldB, 
    1325 * scaleFactor,
    80 * scaleFactor,
    100 * scaleFactor,
    100 * scaleFactor
  );

  textFont(font);
  textSize(50 * scaleFactor);
  fill(15, 15, 16);
  text(
    "Resume",
    1300 * scaleFactor,
    170 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );
  
  //Contact
  // Email + location icons: their normal color in dark, tinted black in light.
  push();
  tint(lerp(255, 15, themeBlend), lerp(255, 15, themeBlend), lerp(255, 15, themeBlend));
  image(
    email, 
    50 * scaleFactor,
    1000 * scaleFactor,
    50 * scaleFactor,
    50 * scaleFactor
  );
  pop();

  textFont(fontB);
  textSize(36 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "ajain42@horizon.csueastbay.edu",
    130 * scaleFactor,
    1000 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );

  push();
  tint(lerp(255, 15, themeBlend), lerp(255, 15, themeBlend), lerp(255, 15, themeBlend));
  image(
    lcshn, 
    57 * scaleFactor,
    1060 * scaleFactor,
    35 * scaleFactor,
    50 * scaleFactor
  );
  pop();

  textFont(fontB);
  textSize(36 * scaleFactor);
  fill(...themeColor("text"));
  text(
    "San Jose, California, USA",
    130 * scaleFactor,
    1060 * scaleFactor,
    1400 * scaleFactor,
    1200 * scaleFactor
  );
  
  //Socials
  image(
    LinkdIn, 
    1200 * scaleFactor,
    1045 * scaleFactor,
    60 * scaleFactor,
    60 * scaleFactor
  );

  image(
    GitHb, 
    1270 * scaleFactor,
    1040 * scaleFactor,
    60 * scaleFactor,
    60 * scaleFactor
  );
  
  image(
    Insta, 
    1340 * scaleFactor,
    1044 * scaleFactor,
    65 * scaleFactor,
    65 * scaleFactor
  );

  // Decorative stars
  image(Starimg, 20 * scaleFactor, 90 * scaleFactor, 120 * scaleFactor, 120 * scaleFactor);
  image(Starimg, 1000* scaleFactor, 90 * scaleFactor, 120 * scaleFactor, 120 * scaleFactor);
  // Outline the two stars so they read against the cream background (light mode).
  drawStarOutline(20 * scaleFactor, 90 * scaleFactor, 120 * scaleFactor);
  drawStarOutline(1000 * scaleFactor, 90 * scaleFactor, 120 * scaleFactor);

  //cursor management
  let isHovering = false;

  // Check Resume Download GIF hover
  if (mouseX >= 1325 * scaleFactor && 
      mouseX <= 1325 * scaleFactor + 100 * scaleFactor &&
      mouseY >= 80 * scaleFactor && 
      mouseY <= 80 * scaleFactor + 100 * scaleFactor) {
    isHovering = true;
  }
  
  // Check Resume text hover
  textFont(font);
  textSize(50 * scaleFactor);
  let resumeTextWidth = textWidth("Resume");
  if (mouseX >= 1300 * scaleFactor && 
      mouseX <= 1300 * scaleFactor + resumeTextWidth &&
      mouseY >= 170 * scaleFactor && 
      mouseY <= 170 * scaleFactor + 50 * scaleFactor) {
    isHovering = true;
  }

  // Check LinkedIn icon hover
  if (mouseX >= 1200 * scaleFactor && 
      mouseX <= 1200 * scaleFactor + 60 * scaleFactor &&
      mouseY >= 1045 * scaleFactor && 
      mouseY <= 1045 * scaleFactor + 60 * scaleFactor) {
    isHovering = true;
  }
  
  // Check GitHub icon hover
  if (mouseX >= 1270 * scaleFactor && 
      mouseX <= 1270 * scaleFactor + 60 * scaleFactor &&
      mouseY >= 1040 * scaleFactor && 
      mouseY <= 1040 * scaleFactor + 60 * scaleFactor) {
    isHovering = true;
  }
  
  // Check Instagram icon hover
  if (mouseX >= 1340 * scaleFactor && 
      mouseX <= 1340 * scaleFactor + 65 * scaleFactor &&
      mouseY >= 1044 * scaleFactor && 
      mouseY <= 1044 * scaleFactor + 65 * scaleFactor) {
    isHovering = true;
  }

  // Custom cursor: "SEE" over clickable areas, scroll arrows / idle star otherwise
  drawCustomCursor(isHovering ? "SEE" : "");
}

function drawCustomCursor(label) {
  push();
  const cursorSize = label ? 70 * scaleFactor : 60 * scaleFactor;

  stroke(248, 244, 236);
  strokeWeight(2);
  fill(0);
  circle(mouseX, mouseY, cursorSize);

  if (label) {
    noStroke();
    textFont(fontB);
    textSize(18 * scaleFactor);
    textAlign(CENTER, CENTER);
    fill(248, 244, 236);
    text(label, mouseX, mouseY);
  } else if (scrollDirection === "down") {
    stroke(248, 244, 236);
    strokeWeight(2 * scaleFactor);
    const a = 7 * scaleFactor;
    line(mouseX, mouseY - a, mouseX, mouseY + a);
    line(mouseX, mouseY + a, mouseX - a, mouseY);
    line(mouseX, mouseY + a, mouseX + a, mouseY);
  } else if (scrollDirection === "up") {
    stroke(248, 244, 236);
    strokeWeight(2 * scaleFactor);
    const a = 7 * scaleFactor;
    line(mouseX, mouseY + a, mouseX, mouseY - a);
    line(mouseX, mouseY - a, mouseX - a, mouseY);
    line(mouseX, mouseY - a, mouseX + a, mouseY);
  } else {
    // idle: a little lime sparkle star
    noStroke();
    fill(234, 255, 151);
    drawSparkle(mouseX, mouseY, 11 * scaleFactor, 3.6 * scaleFactor);
  }

  pop();
}

// 4-point sparkle (✦): outer points at r, concave inner points at innerR
// Stroked outline tracing a sparkle-star image at (imgX,imgY) of box `size`.
// Strengthens in light mode (where the lime star is hard to see on cream).
function drawStarOutline(imgX, imgY, size) {
  const vis = themeBlend;
  if (vis <= 0.001) return;
  const cx = imgX + size / 2, cy = imgY + size / 2;
  const outer = size * 0.5, inner = outer * 0.30;
  push();
  noFill();
  stroke(40, 38, 32, 230 * vis);
  strokeWeight(2.2 * scaleFactor);
  strokeJoin(ROUND);
  drawSparkle(cx, cy, outer, inner);
  pop();
}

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

// Build drifting clouds confined to the top band.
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
  // Galaxy belongs to dark mode only — fully gone in light mode.
  const vis = 1 - themeBlend;
  if (vis <= 0.001) return;
  noStroke();
  fill(255, 255, 255, 255 * vis);

  for (let s of stars) {
    const twinkle = random(-0.3, 0.3);
    const starSize = max(0.5, s.size + twinkle);

    circle(s.x, s.y, starSize);

    s.y += s.speed;

    if (s.y > height) {
      s.y = 0;
      s.x = random(width);
    }
  }
}

function mousePressed() {

   // Check if clicking on Resume Download GIF
  if (mouseX >= 1325 * scaleFactor && 
      mouseX <= 1325 * scaleFactor + 100 * scaleFactor &&
      mouseY >= 80 * scaleFactor && 
      mouseY <= 80 * scaleFactor + 100 * scaleFactor) {
    let link = document.createElement('a');
    link.href = 'Aashi_Jain_Resume.pdf';
    link.download = 'Aashi_Jain_Resume.pdf';
    link.click();
    return;
  }
  
  // Check if clicking on "Resume" text
  textFont(font);
  textSize(50 * scaleFactor);
  let resumeTextWidth = textWidth("Resume");
  if (mouseX >= 1300 * scaleFactor && 
      mouseX <= 1300 * scaleFactor + resumeTextWidth &&
      mouseY >= 170 * scaleFactor && 
      mouseY <= 170 * scaleFactor + 50 * scaleFactor) {
    let link = document.createElement('a');
    link.href = 'Aashi_Jain_Resume.pdf';
    link.download = 'Aashi_Jain_Resume.pdf';
    link.click();
    return;
  }

 //check if clicking linkedIn icon
  if (mouseX >= 1200 * scaleFactor && 
      mouseX <= 1200 * scaleFactor + 60 * scaleFactor &&
      mouseY >= 1045 * scaleFactor && 
      mouseY <= 1045 * scaleFactor + 60 * scaleFactor) {
    window.open('https://www.linkedin.com/in/aashi-jain29/', '_blank');
  }

  // Check if clicking on GitHub icon
  if (mouseX >= 1270 * scaleFactor && 
      mouseX <= 1270 * scaleFactor + 60 * scaleFactor &&
      mouseY >= 1040 * scaleFactor && 
      mouseY <= 1040 * scaleFactor + 60 * scaleFactor) {
    window.open('https://ajdesignb.github.io/AJ-Github/', '_blank');
    return;
  }
  
  // Check if clicking on Instagram icon
  if (mouseX >= 1340 * scaleFactor && 
      mouseX <= 1340 * scaleFactor + 65 * scaleFactor &&
      mouseY >= 1044 * scaleFactor && 
      mouseY <= 1044 * scaleFactor + 65 * scaleFactor) {
    window.open('https://www.instagram.com/aashij__', '_blank');
  }
}
