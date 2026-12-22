// ─────────────────────────────────────────────────────────────────────────────
// Sound Aid — interactions + motion
//
// Signature: the five pads in the hero. Each one plays its feeling, made in
// the browser with the Web Audio API (no files): foil = tense, bubble wrap =
// anxious, foam = uneasy, paper = neutral, fleece = calm. Like the Makey Makey
// version, the arrow keys and space bar play them too, and they layer.
// ─────────────────────────────────────────────────────────────────────────────

const S_REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const S_FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// ── Keep the page clear of the fixed header (two rows on phones) ──
(function () {
  const head = document.querySelector(".site-header");
  if (!head) return;
  const set = () => document.documentElement.style.setProperty("--hdr", head.offsetHeight + "px");
  set(); window.addEventListener("resize", set);
  if ("ResizeObserver" in window) new ResizeObserver(set).observe(head);
})();

// ── Hero entrance ──
(function () {
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    const h = document.querySelector(".s-hero"); if (h) h.classList.add("s-ready");
  }));
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(go);
  else window.addEventListener("load", go);
})();

// ── The instrument ──
(function () {
  const board = document.getElementById("s-board");
  if (!board) return;
  const pads = [...board.querySelectorAll(".s-pad")];
  const feel = document.getElementById("s-feel");
  const wave = document.getElementById("s-wave");
  const wctx = wave.getContext("2d");
  const GLOW = { tense: "#EF4434", anxious: "#E6A93A", uneasy: "#B07CF0", neutral: "#E7E1D4", calm: "#8EA6F2" };

  let ac = null, master, analyser, noiseBuf, data;
  function audio() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return ac; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain(); master.gain.value = .55;
    const comp = ac.createDynamicsCompressor();
    analyser = ac.createAnalyser(); analyser.fftSize = 1024;
    data = new Uint8Array(analyser.fftSize);
    master.connect(comp); comp.connect(analyser); analyser.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    return ac;
  }
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function osc(type, f, t, a, peak, d, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); g.connect(dest || master);
    env(g, t, a, peak, d); o.start(t); o.stop(t + a + d + .05); return o;
  }
  function noise(t, dur, filterType, freq, q, peak, a) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
    s.connect(f); f.connect(g); g.connect(master);
    env(g, t, a || .005, peak, dur); s.start(t, Math.random() * .5); s.stop(t + dur + .05); return g;
  }

  const SOUNDS = {
    // crumpled foil: harsh, bright, trembling
    tense(t) {
      const g = noise(t, 0.9, "bandpass", 3200, 1.4, .5, .01);
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = 15; lg.gain.value = .35; lfo.connect(lg); lg.connect(g.gain); lfo.start(t); lfo.stop(t + 1);
      osc("square", 880, t, .005, .06, .5); osc("square", 932, t, .005, .05, .5);
    },
    // bubble wrap: little pops at an unsteady pace
    anxious(t) {
      let x = t;
      for (let i = 0; i < 11; i++) {
        noise(x, .035, "highpass", 1500 + Math.random() * 2500, .8, .7, .001);
        osc("sine", 300 + Math.random() * 500, x, .001, .12, .05);
        x += .04 + Math.random() * .14;
      }
    },
    // foam: a low, wobbling, slightly-off drone
    uneasy(t) {
      const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 700; f.connect(master);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5.5; vg.gain.value = 6; vib.connect(vg);
      [110, 116.5].forEach(fr => { const o = osc("sawtooth", fr, t, .25, .16, 1.3, f); vg.connect(o.frequency); });
      vib.start(t); vib.stop(t + 1.7);
    },
    // paper: one clean note
    neutral(t) { osc("sine", 523.25, t, .01, .32, 1.1); osc("sine", 1046.5, t, .01, .05, .6); },
    // fleece: a slow, warm chord
    calm(t) {
      [261.63, 329.63, 392, 523.25].forEach((fr, i) => osc("triangle", fr, t + i * .05, .35, i === 3 ? .07 : .12, 2.1));
      osc("sine", 130.81, t, .4, .12, 2.2);
    }
  };
  const DUR = { tense: 1000, anxious: 1300, uneasy: 1600, neutral: 1100, calm: 2400 };

  const active = new Map();      // emotion → timeout id
  const HINT = S_FINE ? "Touch a pad, or use the arrow keys and space, like the Makey Makey. Try two at once." : "Tap a pad. Try two at once.";
  function render() {
    if (!active.size) { feel.innerHTML = `<span class="s-hint">${HINT}</span>`; return; }
    const list = [...active.keys()].map(e => `<span class="s-emo" style="--g:${GLOW[e]}">${e}</span>`).join("");
    feel.innerHTML = (active.size > 1 ? "Feeling a mix: " : "Feeling: ") + list;
  }
  function play(i) {
    const pad = pads[i]; if (!pad) return;
    const emo = pad.dataset.emo;
    if (audio()) SOUNDS[emo](ac.currentTime + .01);
    pad.classList.remove("is-on"); void pad.offsetWidth; pad.classList.add("is-on");
    setTimeout(() => pad.classList.remove("is-on"), 240);
    clearTimeout(active.get(emo));
    active.set(emo, setTimeout(() => { active.delete(emo); render(); }, DUR[emo]));
    render(); startWave();
  }
  pads.forEach((p, i) => p.addEventListener("pointerdown", e => { e.preventDefault(); play(i); }));
  pads.forEach((p, i) => p.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); play(i); } }));

  // Makey Makey keys (and 1–5), only while the board is on screen so the page still scrolls normally
  let onScreen = false;
  new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }, { threshold: .4 }).observe(board);
  const KEYS = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3, " ": 4, "1": 0, "2": 1, "3": 2, "4": 3, "5": 4 };
  const held = new Set();
  document.addEventListener("keydown", e => {
    if (!onScreen || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (e.key === " " && /BUTTON|A/.test(tag) && !document.activeElement.classList.contains("s-pad")) return;
    const i = KEYS[e.key]; if (i == null) return;
    e.preventDefault();
    if (held.has(e.key)) return; held.add(e.key);
    play(i);
  });
  document.addEventListener("keyup", e => held.delete(e.key));

  // the little waveform
  let raf = 0;
  function drawWave() {
    const w = wave.width = wave.clientWidth * 2, h = wave.height = wave.clientHeight * 2;
    const css = getComputedStyle(document.body);
    wctx.clearRect(0, 0, w, h);
    wctx.lineWidth = 3; wctx.strokeStyle = active.size ? "#EF4434" : css.getPropertyValue("--ink-faint") || "#999";
    wctx.beginPath();
    if (analyser && active.size) {
      analyser.getByteTimeDomainData(data);
      for (let i = 0; i < data.length; i += 4) { const x = i / data.length * w, y = (data[i] / 255) * h; i ? wctx.lineTo(x, y) : wctx.moveTo(x, y); }
    } else { wctx.moveTo(0, h / 2); wctx.lineTo(w, h / 2); }
    wctx.stroke();
    if (active.size) raf = requestAnimationFrame(drawWave); else raf = 0;
  }
  function startWave() { if (!raf) raf = requestAnimationFrame(drawWave); }
  render(); drawWave();
  new MutationObserver(() => { if (!raf) drawWave(); }).observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
})();

// ── Journey ──
(function () {
  const tabs = document.querySelector(".s-jtabs"), panel = document.getElementById("s-jpanel");
  if (!tabs) return;
  const J = [
    { s: "Discover", step: "Approaches the device", q: "“Can I understand this without looking?”", pain: "Unsure how it works at first.", opp: "A clear welcome and a simple cue for how touch works.", feel: "Curious, slightly unsure", c: .22 },
    { s: "Explore textures", step: "Touches each texture", q: "“These textures feel different. I think I can remember them.”", pain: "Confusion if textures are too similar; no clear starting point.", opp: "Strong tactile contrast and a landmark texture.", feel: "Engaged, growing confidence", c: .42 },
    { s: "First sound", step: "Presses one pad", q: "“The sound matches the texture. Immediate sound helps me learn.”", pain: "Similar sounds are hard to tell apart.", opp: "Keep latency very low; use clearly different sound families.", feel: "Satisfied, encouraged", c: .6 },
    { s: "Emotional mapping", step: "Matches texture with sound feeling", q: "“This feels like mixing feelings.”", pain: "If a texture and its sound don’t match, it breaks the experience.", opp: "Encourage multi-pad “emotion mixing”; tighten texture–sound pairs.", feel: "Playful, emotionally connected", c: .78 },
    { s: "Confident navigation", step: "Creates small emotional patterns", q: "“I can find the keys by touch now. I know where everything is.”", pain: "Needs strong, immediate feedback to stay oriented.", opp: "A soft vibration or click to confirm; a beginner “learning mode”.", feel: "Confident, comfortable", c: .94 }
  ];
  const btns = J.map((j, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.id = "s-jt" + i;
    b.innerHTML = `${j.s}<small>${j.step}</small>`;
    b.addEventListener("click", () => pick(i)); tabs.appendChild(b); return b;
  });
  tabs.addEventListener("keydown", e => {
    const i = btns.indexOf(document.activeElement); if (i < 0) return;
    const n = e.key === "ArrowRight" ? (i + 1) % J.length : e.key === "ArrowLeft" ? (i - 1 + J.length) % J.length : -1;
    if (n >= 0) { e.preventDefault(); pick(n); btns[n].focus(); }
  });
  const conf = document.createElement("div");
  conf.innerHTML = '<div class="s-conf"><span></span></div><div class="s-conf-l"><span>unsure</span><span>confidence without looking</span><span>confident</span></div>';
  tabs.after(conf);
  const bar = conf.querySelector(".s-conf span");
  let cur = -1;
  const fill = i => { const j = J[i]; panel.innerHTML = `<div><h4>Thinking</h4><p class="s-jq">${j.q}</p></div><div><h4>Feeling</h4><p>${j.feel}</p></div><div><h4>Pain point</h4><p>${j.pain}</p></div><div><h4>Opportunity</h4><p>${j.opp}</p></div>`; };
  function pick(i) {
    if (i === cur) return;
    btns.forEach((b, k) => { b.setAttribute("aria-selected", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; });
    panel.setAttribute("aria-labelledby", "s-jt" + i);
    bar.style.width = (J[i].c * 100) + "%";
    if (cur < 0 || S_REDUCED) { fill(i); cur = i; return; }
    cur = i; panel.classList.add("is-swap"); setTimeout(() => { fill(i); panel.classList.remove("is-swap"); }, 200);
  }
  pick(0);
})();

// ── Reveals + the test video plays only while on screen ──
(function () {
  const els = document.querySelectorAll(".s-reveal");
  if (S_REDUCED || !("IntersectionObserver" in window)) els.forEach(el => el.classList.add("is-in"));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: .12, rootMargin: "0px 0px -8% 0px" });
    els.forEach(el => io.observe(el));
  }
  const v = document.querySelector(".s-vid video");
  if (v && "IntersectionObserver" in window && !S_REDUCED) {
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause(); }), { threshold: .3 }).observe(v);
  } else if (v) v.controls = true;

  // Sound on / off for the test video (it starts muted so it can autoplay)
  const btn = document.querySelector(".s-mute");
  if (v && btn) btn.addEventListener("click", () => {
    v.muted = !v.muted;
    const on = !v.muted;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.querySelector("span").textContent = on ? "Sound off" : "Sound on";
    if (on) { v.preload = "auto"; v.play().catch(() => {}); }
  });
})();

// ── Shared cursor on a transparent p5 overlay (tracks the live pointer) ──
let sPX = -100, sPY = -100, sInside = false;
let scrollDirection = "";
let sScrollT = null, sLastY = window.scrollY;
window.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; sPX = e.clientX; sPY = e.clientY; sInside = true; }, { passive: true });
document.addEventListener("pointerleave", () => { sInside = false; });
window.addEventListener("blur", () => { sInside = false; });
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (y !== sLastY) scrollDirection = y > sLastY ? "down" : "up";
  sLastY = y; clearTimeout(sScrollT); sScrollT = setTimeout(() => { scrollDirection = ""; }, 220);
}, { passive: true });

function setup() {
  initTheme();
  if (!S_FINE) { noCanvas(); noLoop(); return; }
  createCanvas(windowWidth, windowHeight).parent("s-cursor-layer");
  document.documentElement.classList.add("s-cursor");
}
function windowResized() { if (S_FINE) resizeCanvas(windowWidth, windowHeight); }
function draw() {
  updateThemeBlend();
  clear();
  if (!sInside) return;
  const el = document.elementFromPoint(sPX, sPY);
  const hit = el && el.closest("[data-cursor], .s-pad, .s-jtabs button");
  let kind = "";
  if (hit) kind = hit.getAttribute("data-cursor") || "play";
  drawPortfolioCursor(kind, sPX, sPY);
}
