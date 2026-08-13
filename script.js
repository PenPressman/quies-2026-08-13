/*
 * Pocket Zen Garden
 * A tiny canvas toy: drag to rake ripples into the sand, drop stones,
 * and watch the grooves curve gracefully around them.
 */

/* ----------------------------------------------------------------------
 * Pure helpers (also unit-tested outside the browser)
 * -------------------------------------------------------------------- */

// Perpendicular unit vector for a motion vector (dx, dy).
// Falls back to a horizontal normal when there is no motion.
function perpUnit(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 0, y: 1 };
  return { x: -dy / len, y: dx / len };
}

// Push a point out of any stone it sits inside, so rake grooves bend
// around stones instead of cutting through them. Each stone is
// { x, y, r }. Points already clear of every stone are returned as-is.
function deflect(x, y, stones, margin = 3) {
  let px = x;
  let py = y;
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    const dx = px - s.x;
    const dy = py - s.y;
    const dist = Math.hypot(dx, dy);
    const rim = s.r + margin;
    if (dist < rim) {
      if (dist < 1e-6) {
        // Point is right on the centre: shove it straight up.
        px = s.x;
        py = s.y - rim;
      } else {
        px = s.x + (dx / dist) * rim;
        py = s.y + (dy / dist) * rim;
      }
    }
  }
  return { x: px, y: py };
}

/* ----------------------------------------------------------------------
 * Browser toy
 * -------------------------------------------------------------------- */

function startGarden() {
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');

  const SAND = '#d8c6a4';
  const TEETH = 7;         // grooves per rake stroke
  const SPACING = 8;       // px between grooves
  const STONE_MIN = 22;
  const STONE_MAX = 40;

  const stones = [];       // { x, y, r }
  let mode = 'rake';
  let dpr = 1;

  // Offscreen buffer holds the persistent sand + carved grooves so we
  // can redraw stones cleanly on top every frame.
  const sand = document.createElement('canvas');
  const sandCtx = sand.getContext('2d');

  function paintSandBackground() {
    sandCtx.fillStyle = SAND;
    sandCtx.fillRect(0, 0, sand.width, sand.height);
    // A light speckle so the flat colour reads as grains.
    const count = Math.floor((sand.width * sand.height) / 900);
    for (let i = 0; i < count; i++) {
      const x = pseudoRand(i * 2.1) * sand.width;
      const y = pseudoRand(i * 3.7 + 1) * sand.height;
      const shade = pseudoRand(i * 5.3 + 2);
      sandCtx.fillStyle = shade > 0.5
        ? 'rgba(255,255,255,0.05)'
        : 'rgba(120,95,55,0.05)';
      sandCtx.fillRect(x, y, 1.5, 1.5);
    }
  }

  // Deterministic speckle noise so a resize keeps the same texture.
  function pseudoRand(seed) {
    const v = Math.sin(seed * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    sand.width = canvas.width;
    sand.height = canvas.height;
    sandCtx.setTransform(1, 0, 0, 1, 0, 0);
    sandCtx.scale(dpr, dpr);
    paintSandBackground();
    stones.length = 0;
  }

  // Draw one rake stroke segment: for every tooth, carve a groove from
  // its previous position to its new position, curving around stones.
  function rakeSegment(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const n = perpUnit(dx, dy);

    for (let t = 0; t < TEETH; t++) {
      const off = (t - (TEETH - 1) / 2) * SPACING;
      const a = deflect(from.x + n.x * off, from.y + n.y * off, stones);
      const b = deflect(to.x + n.x * off, to.y + n.y * off, stones);
      carveGroove(a, b);
    }
  }

  // An engraved-looking line: a soft shadow with a bright highlight
  // offset just above it, giving each groove a carved 3D feel.
  function carveGroove(a, b) {
    sandCtx.lineCap = 'round';

    sandCtx.strokeStyle = 'rgba(120, 96, 58, 0.5)';
    sandCtx.lineWidth = 2.4;
    sandCtx.beginPath();
    sandCtx.moveTo(a.x, a.y + 1);
    sandCtx.lineTo(b.x, b.y + 1);
    sandCtx.stroke();

    sandCtx.strokeStyle = 'rgba(255, 250, 235, 0.55)';
    sandCtx.lineWidth = 1.4;
    sandCtx.beginPath();
    sandCtx.moveTo(a.x, a.y - 0.6);
    sandCtx.lineTo(b.x, b.y - 0.6);
    sandCtx.stroke();
  }

  function drawStone(s) {
    const g = ctx.createRadialGradient(
      s.x - s.r * 0.35, s.y - s.r * 0.35, s.r * 0.2,
      s.x, s.y, s.r
    );
    g.addColorStop(0, '#8f8a83');
    g.addColorStop(0.6, '#615d57');
    g.addColorStop(1, '#3f3c38');

    ctx.save();
    // Contact shadow on the sand.
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + s.r * 0.5, s.r * 1.05, s.r * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(60, 45, 25, 0.22)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sand, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const s of stones) drawStone(s);
    requestAnimationFrame(render);
  }

  /* ---- input ---- */

  let drawing = false;
  let last = null;

  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function down(e) {
    canvas.setPointerCapture(e.pointerId);
    hideHint();
    const p = pointerPos(e);
    if (mode === 'stone') {
      const r = STONE_MIN + Math.random() * (STONE_MAX - STONE_MIN);
      stones.push({ x: p.x, y: p.y, r });
      return;
    }
    drawing = true;
    last = p;
  }

  function move(e) {
    if (!drawing) return;
    const p = pointerPos(e);
    // Sub-step long moves so fast drags stay smooth.
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    const steps = Math.max(1, Math.floor(dist / 6));
    let prev = last;
    for (let i = 1; i <= steps; i++) {
      const q = {
        x: last.x + (p.x - last.x) * (i / steps),
        y: last.y + (p.y - last.y) * (i / steps),
      };
      rakeSegment(prev, q);
      prev = q;
    }
    last = p;
  }

  function up() {
    drawing = false;
    last = null;
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  /* ---- toolbar ---- */

  const hint = document.getElementById('hint');
  let hintHidden = false;
  function hideHint() {
    if (hintHidden || !hint) return;
    hintHidden = true;
    hint.classList.add('fade');
  }

  document.querySelectorAll('.tool[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      document.querySelectorAll('.tool').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      canvas.style.cursor = mode === 'stone' ? 'pointer' : 'crosshair';
    });
  });

  const clearBtn = document.getElementById('tool-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      stones.length = 0;
      paintSandBackground();
    });
  }

  window.addEventListener('resize', resize);
  resize();
  render();
}

/* ----------------------------------------------------------------------
 * Wiring
 * -------------------------------------------------------------------- */

if (typeof module !== 'undefined' && module.exports) {
  // Node / test environment: expose the pure helpers.
  module.exports = { perpUnit, deflect };
} else if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startGarden);
  } else {
    startGarden();
  }
}
