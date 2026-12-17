// ─────────────────────────────────────────────────────────────────────────────
// SHARED THEME MODULE (light / dark) with a smooth cross-fade.
//
// Include this BEFORE a page's own sketch. The page's draw() should call
// updateThemeBlend() first, then use themeColor("bg"|"text"|"star") instead of
// hardcoded colors. themeBlend eases 0 (dark) → 1 (light) over ~0.4s.
//
// Requires p5's lerp(); call initTheme() once from the page's setup().
// ─────────────────────────────────────────────────────────────────────────────
const THEME = {
  dark:  { bg: [15, 15, 15],    text: [248, 244, 236], star: [255, 255, 255] },
  light: { bg: [244, 240, 231], text: [28, 26, 22],    star: [120, 120, 150] }
};
let themeTarget = 0;   // 0 = dark, 1 = light  (dark is default)
let themeBlend = 0;    // eased current value

// Theme-aware color, blended between dark and light palettes.
function themeColor(key) {
  const d = THEME.dark[key], l = THEME.light[key];
  return [
    lerp(d[0], l[0], themeBlend),
    lerp(d[1], l[1], themeBlend),
    lerp(d[2], l[2], themeBlend)
  ];
}

// Readable text color for text on a solid pill of color c (luminance-based).
function pillTextColor(c) {
  const lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  return lum > 0.6 ? [15, 15, 15] : [248, 244, 236];
}

// Initialize from <body data-theme> / localStorage / system preference, and
// wire the #theme-toggle button if present.
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  let mode = saved;
  if (!mode) {
    const prefersLight = window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches;
    mode = prefersLight ? "light" : "dark";
  }
  applyTheme(mode, /*instant=*/true);

  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.addEventListener("click", () => {
      const next = (themeTarget === 1) ? "dark" : "light";
      applyTheme(next, /*instant=*/false);
    });
  }
}

function applyTheme(mode, instant) {
  themeTarget = (mode === "light") ? 1 : 0;
  if (instant) themeBlend = themeTarget;
  document.body.setAttribute("data-theme", mode);
  try { localStorage.setItem("theme", mode); } catch (e) {}
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.setAttribute("aria-pressed", mode === "light" ? "true" : "false");
    btn.setAttribute("aria-label",
      mode === "light" ? "Switch to dark mode" : "Switch to light mode");
  }
}

// Ease themeBlend toward its target each frame (call at top of draw()).
function updateThemeBlend() {
  themeBlend = lerp(themeBlend, themeTarget, 0.14);
  if (Math.abs(themeBlend - themeTarget) < 0.001) themeBlend = themeTarget;
}
