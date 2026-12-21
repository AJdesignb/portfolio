// ─────────────────────────────────────────────────────────────────────────────
// Cursor add-on (TEST COPY): "grab" and "grabbing" kinds for the shared cursor.
// Same black disc + cream ring as cursor.js; the hand is lime, like the play icon.
//   grab      → open hand (hovering something you can pick up)
//   grabbing  → closed hand (while dragging)
// Wraps drawPortfolioCursor so every other kind is drawn exactly as before.
// On promotion, merge this into cursor.js.
// ─────────────────────────────────────────────────────────────────────────────
(function () {
  if (typeof drawPortfolioCursor !== "function") return;
  const base = drawPortfolioCursor;

  window.drawPortfolioCursor = function (kind, cx, cy) {
    if (kind !== "grab" && kind !== "grabbing") return base(kind, cx, cy);
    const cs = (typeof scaleFactor !== "undefined" && scaleFactor) ? scaleFactor : 1;
    const size = 42 * cs;
    push();
    stroke(248, 244, 236);
    strokeWeight(2);
    fill(0);
    circle(cx, cy, size);
    drawCursorHand(cx, cy + size * 0.03, size * 0.2, kind === "grabbing");
    pop();
  };

  // Lime hand: rounded palm, four fingers, angled thumb.
  // Closed = fingers curled down to stubs, thumb tucked across.
  function drawCursorHand(cx, cy, s, closed) {
    push();
    noStroke();
    fill(234, 255, 151);
    rectMode(CORNER);
    const palmX = cx - 0.86 * s, palmY = cy - 0.15 * s, palmW = 1.72 * s, palmH = 1.35 * s;
    rect(palmX, palmY, palmW, palmH, 0.5 * s, 0.5 * s, 0.65 * s, 0.65 * s);

    const fw = 0.34 * s;                                  // finger width
    const lens = closed ? [0.5, 0.58, 0.56, 0.46] : [1.2, 1.5, 1.42, 1.1];
    for (let k = 0; k < 4; k++) {
      const fx = palmX + 0.22 * s + k * 0.43 * s;
      const h = lens[k] * s;
      rect(fx - fw / 2, palmY - h + 0.3 * s, fw, h, fw / 2);
    }
    // knuckle creases on the closed hand so it reads as a fist
    if (closed) {
      stroke(0); strokeWeight(Math.max(1, 0.09 * s));
      for (let k = 1; k < 4; k++) {
        const x = palmX + 0.22 * s + (k - 0.5) * 0.43 * s;
        line(x, palmY - 0.15 * s, x, palmY + 0.25 * s);
      }
      noStroke();
    }

    // thumb
    push();
    translate(palmX + 0.08 * s, palmY + 0.55 * s);
    rotate(closed ? -1.15 : -0.62);
    rect(-fw / 2, -(closed ? 0.75 : 1.05) * s, fw, (closed ? 0.85 : 1.15) * s, fw / 2);
    pop();
    pop();
  }
})();
