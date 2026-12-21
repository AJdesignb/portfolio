// ─────────────────────────────────────────────────────────────────────────────
// SHARED CUSTOM CURSOR
// One implementation used by every page so the cursor is consistent. Looks
// identical in light and dark mode (fixed cream/lime colors, no theme read).
//
//   drawPortfolioCursor(kind, cx, cy)
//     kind: "eye"  → view a project / case study (line-drawing eye, lime pupil)
//           "play" → open a game (lime play triangle)
//           "read" → open a document/PDF (document + lines icon)
//           ""     → idle: scroll arrows (uses global `scrollDirection`) or sparkle
//     cx, cy: cursor position in canvas drawing space. Pages with a fixed
//             viewport canvas pass (mouseX, mouseY); the home page passes its
//             live-pointer mapping so the cursor tracks during wheel-scroll.
// ─────────────────────────────────────────────────────────────────────────────

function drawPortfolioCursor(kind, cx, cy) {
  const cs = (typeof scaleFactor !== "undefined" && scaleFactor) ? scaleFactor : 1;
  if (cx === undefined) cx = (typeof mouseX !== "undefined") ? mouseX : 0;
  if (cy === undefined) cy = (typeof mouseY !== "undefined") ? mouseY : 0;
  const active = kind === "eye" || kind === "play" || kind === "read";
  const cursorSize = (active ? 42 : 36) * cs;   // outer circle diameter

  push();
  stroke(248, 244, 236);
  strokeWeight(2);
  fill(0);
  circle(cx, cy, cursorSize);

  const scrollDir = (typeof scrollDirection !== "undefined") ? scrollDirection : "";

  if (kind === "eye") {
    drawCursorEye(cx, cy, cursorSize * 0.19, cs);
  } else if (kind === "play") {
    drawCursorPlay(cx, cy, cursorSize * 0.21);
  } else if (kind === "read") {
    drawCursorRead(cx, cy, cursorSize * 0.26, cs);
  } else if (scrollDir === "down") {
    stroke(248, 244, 236);
    strokeWeight(2 * cs);
    const a = 7 * cs;
    line(cx, cy - a, cx, cy + a);
    line(cx, cy + a, cx - a, cy);
    line(cx, cy + a, cx + a, cy);
  } else if (scrollDir === "up") {
    stroke(248, 244, 236);
    strokeWeight(2 * cs);
    const a = 7 * cs;
    line(cx, cy + a, cx, cy - a);
    line(cx, cy - a, cx - a, cy);
    line(cx, cy - a, cx + a, cy);
  } else {
    noStroke();
    fill(234, 255, 151);
    drawCursorSparkle(cx, cy, 9 * cs, 3 * cs);
  }
  pop();
}

// Line-drawing eye: almond outline + top lashes + large lime pupil.
function drawCursorEye(cx, cy, r, cs) {
  push();
  stroke(248, 244, 236);
  strokeWeight(1.6 * cs);
  strokeJoin(ROUND);
  strokeCap(ROUND);
  noFill();
  const w = r * 1.9, h = r * 1.0;
  beginShape();
  vertex(cx - w, cy);
  bezierVertex(cx - w * 0.4, cy - h, cx + w * 0.4, cy - h, cx + w, cy);
  bezierVertex(cx + w * 0.4, cy + h, cx - w * 0.4, cy + h, cx - w, cy);
  endShape(CLOSE);
  // Top lashes.
  const lashLen = r * 0.5;
  for (const t of [-0.5, 0, 0.5]) {
    const bx = cx + t * w * 0.9;
    const by = cy - h * (1 - Math.abs(t) * 0.7);
    line(bx, by, bx + t * lashLen * 0.6, by - lashLen);
  }
  // Lime pupil — large enough to touch the upper and lower lids.
  fill(234, 255, 151);
  noStroke();
  circle(cx, cy, r * 1.5);
  pop();
}

// Lime play triangle.
function drawCursorPlay(cx, cy, r) {
  push();
  noStroke();
  fill(234, 255, 151);
  const ox = r * 0.18;   // optical centering
  triangle(cx - r + ox, cy - r, cx - r + ox, cy + r, cx + r + ox, cy);
  pop();
}

// Document with lines (the "read / open PDF" cursor).
function drawCursorRead(cx, cy, r, cs) {
  push();
  rectMode(CENTER);
  stroke(248, 244, 236);
  strokeWeight(1.6 * cs);
  strokeJoin(ROUND);
  fill(0);
  const w = r * 1.5, h = r * 1.9;
  rect(cx, cy, w, h, 2 * cs);
  // Text lines.
  stroke(234, 255, 151);
  strokeWeight(1.4 * cs);
  const lx0 = cx - w * 0.28, lx1 = cx + w * 0.28;
  for (const t of [-0.28, 0, 0.28]) {
    line(lx0, cy + h * t, lx1, cy + h * t);
  }
  pop();
}

// 4-point sparkle (✦): outer points at r, concave inner points at innerR.
function drawCursorSparkle(cx, cy, r, innerR) {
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
