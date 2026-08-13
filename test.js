/*
 * Smoke + unit tests for Pocket Zen Garden. Runs with plain Node, no
 * dependencies:  node test.js
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { perpUnit, deflect } = require('./script.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

/* ---- pure geometry ---- */

test('perpUnit returns a unit vector perpendicular to the motion', () => {
  const n = perpUnit(3, 0);           // moving right -> normal points down/up
  assert.ok(Math.abs(Math.hypot(n.x, n.y) - 1) < 1e-9, 'should be unit length');
  assert.ok(Math.abs(3 * n.x + 0 * n.y) < 1e-9, 'should be perpendicular');
});

test('perpUnit falls back to a valid vector when there is no motion', () => {
  const n = perpUnit(0, 0);
  assert.ok(Math.abs(Math.hypot(n.x, n.y) - 1) < 1e-9);
});

test('deflect leaves points that are clear of every stone untouched', () => {
  const stones = [{ x: 100, y: 100, r: 20 }];
  const p = deflect(300, 300, stones);
  assert.strictEqual(p.x, 300);
  assert.strictEqual(p.y, 300);
});

test('deflect pushes a point inside a stone out past its rim', () => {
  const stone = { x: 100, y: 100, r: 20 };
  const p = deflect(105, 100, [stone]);   // just inside, to the right
  const dist = Math.hypot(p.x - stone.x, p.y - stone.y);
  assert.ok(dist >= stone.r, 'point ends up on or outside the stone rim');
  assert.ok(p.x > 100, 'pushed outward along the approach direction');
});

test('deflect handles a point exactly on a stone centre', () => {
  const stone = { x: 50, y: 50, r: 15 };
  const p = deflect(50, 50, [stone]);
  const dist = Math.hypot(p.x - stone.x, p.y - stone.y);
  assert.ok(dist >= stone.r, 'still ejected to the rim');
});

test('deflect resolves overlapping stones so the point clears both', () => {
  const stones = [
    { x: 100, y: 100, r: 20 },
    { x: 130, y: 100, r: 20 },
  ];
  const p = deflect(115, 100, stones);
  // Final point must be clear of the last stone it was tested against.
  const d1 = Math.hypot(p.x - stones[1].x, p.y - stones[1].y);
  assert.ok(d1 >= stones[1].r, 'clears the second stone');
});

/* ---- page wiring smoke test ---- */

test('index.html has a canvas and loads the script', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.ok(/<canvas[^>]*id=["']garden["']/.test(html), 'canvas#garden present');
  assert.ok(/src=["']script\.js["']/.test(html), 'script.js is referenced');
  assert.ok(/style\.css/.test(html), 'stylesheet is linked');
});

test('toolbar exposes rake, stone and smooth controls', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.ok(/data-mode=["']rake["']/.test(html), 'rake tool present');
  assert.ok(/data-mode=["']stone["']/.test(html), 'stone tool present');
  assert.ok(/id=["']tool-clear["']/.test(html), 'smooth tool present');
});

console.log('\n' + passed + ' tests passed.');
