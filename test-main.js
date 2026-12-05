// Headless harness for main.html: stub DOM/canvas, then drive a real drag.
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, 'main.html'), 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];

class Gradient { addColorStop() {} }
const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => new Gradient();
    if (k === 'measureText') return (s) => ({ width: String(s).length * 7 });
    if (typeof k === 'string' && k in t) return t[k];
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});

class El {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.className = '';
    this._text = '';
    this._html = '';
    this.listeners = {};
    this.style = { setProperty() {} };
    this.classList = {
      add: (c) => { if (!this.className.includes(c)) this.className = (this.className + ' ' + c).trim(); },
      remove: (c) => { this.className = this.className.split(/\s+/).filter(x => x && x !== c).join(' '); },
      toggle: (c, on) => { if (on === undefined) on = !this.className.includes(c); on ? this.classList.add(c) : this.classList.remove(c); },
      contains: (c) => this.className.split(/\s+/).includes(c),
    };
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  dispatch(type, ev) { (this.listeners[type] || []).forEach(fn => fn(ev)); }
  getContext() { return ctxStub; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 400, height: 200 }; }
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() { return false; }
}

const cv = new El('canvas');
const byId = {};
const modeButtons = ['cool', 'normal', 'heat', 'ignite'].map(mode => {
  const b = new El('button');
  b.dataset.mode = mode;
  return b;
});

const ids = ['cv','tempFill','tempNum','flaskWrap','hudLvl','hudScore','hudCombo','tFormula','tName',
  'tDoneWrap','libCount','libGrid','eq','reactBtn','clearBtn','hintBtn','igniteBtn','finalScore',
  'finalMeta','overlay','restartBtn','toast','toastT1','toastT2'];
for (const id of ids) byId[id] = id === 'cv' ? cv : new El('div');

const doc = {
  getElementById: (id) => byId[id] || (byId[id] = new El('div')),
  createElement: (tag) => new El(tag),
  querySelectorAll: (sel) => (sel === '.t-btn[data-mode]' ? modeButtons : []),
};

let clock = 0;
const rafQ = [];
const win = {
  devicePixelRatio: 2,
  addEventListener() {},
  location: { search: '' },
};

const fn = new Function('window', 'document', 'performance', 'requestAnimationFrame', js);
fn(win, doc, { now: () => clock }, (cb) => rafQ.push(cb));

const FRAME = 1000 / 60;
function tick() {
  clock += FRAME;
  const cb = rafQ.pop();
  rafQ.length = 0;
  if (cb) cb(clock);
}
for (let i = 0; i < 10; i++) tick();

const chem = win.__chem;
if (!chem) { console.error('FAIL: no __chem debug handle'); process.exit(1); }

// two molecules at known spots
chem.addSub('H2');
chem.addSub('O2');
const [p0, p1] = chem.particles;
console.log('particles:', chem.particles.length, p0.id, p1.id);
Object.assign(p0, { x: 100, y: 100, vx: 0, vy: 0 });
Object.assign(p1, { x: 300, y: 100, vx: 0, vy: 0 });
for (let i = 0; i < 5; i++) tick();

// ── 1. grab ────────────────────────────────────────────────────────────────
cv.dispatch('pointerdown', { clientX: 100, clientY: 100, pointerId: 1, preventDefault() {} });
if (!p0.drag) { console.error('FAIL: pointerdown did not grab particle'); process.exit(1); }
tick();
if (p0.im !== 0) { console.error('FAIL: dragged particle not infinite mass yet'); process.exit(1); }
if (!cv.classList.contains('grabbing')) { console.error('FAIL: no grabbing cursor class'); process.exit(1); }
console.log('grab ok');

// ── 2. follow pointer ──────────────────────────────────────────────────────
let x = 100;
for (let i = 0; i < 10; i++) {
  x += 6;
  cv.dispatch('pointermove', { clientX: x, clientY: 100, pointerId: 1, preventDefault() {} });
  tick();
  if (Math.abs(p0.x - x) > 0.6) {
    console.error(`FAIL: particle did not follow pointer at step ${i}: x=${p0.x} expected ${x}`);
    process.exit(1);
  }
}
console.log('follow ok, x =', p0.x.toFixed(2), 'v =', p0.vx.toFixed(2));

// ── 3. push into the other molecule ───────────────────────────────────────
for (let i = 0; i < 40; i++) {
  x += 6;
  cv.dispatch('pointermove', { clientX: x, clientY: 100, pointerId: 1, preventDefault() {} });
  tick();
}
if (p1.x <= 300.5) {
  console.error('FAIL: dragged molecule did not push the neighbour, p1.x =', p1.x);
  process.exit(1);
}
console.log('collision push ok, neighbour x =', p1.x.toFixed(2), 'vx =', p1.vx.toFixed(2));

// ── 4. release → throw ────────────────────────────────────────────────────
cv.dispatch('pointerup', { clientX: x, clientY: 100, pointerId: 1 });
if (p0.drag) { console.error('FAIL: drag not released'); process.exit(1); }
if (Math.abs(p0.vx) < 1) { console.error('FAIL: no throw velocity, vx =', p0.vx); process.exit(1); }
const bx = p0.x;
for (let i = 0; i < 6; i++) tick();
console.log('throw ok, vx =', p0.vx.toFixed(2), 'moved', (p0.x - bx).toFixed(2));

// ── 5. no NaN, and clearFlask mid-drag is safe ─────────────────────────────
for (const p of chem.particles) {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx)) {
    console.error('FAIL: NaN particle', p);
    process.exit(1);
  }
}
cv.dispatch('pointerdown', { clientX: p0.x, clientY: p0.y, pointerId: 2, preventDefault() {} });
chem.clearFlask();
for (let i = 0; i < 5; i++) tick();
if (chem.drags.size !== 0) { console.error('FAIL: drags not cleared on clearFlask'); process.exit(1); }
console.log('clearFlask mid-drag ok');

// ── 6. temp / ignite sanity ───────────────────────────────────────────────
modeButtons[2].dispatch('click', {});
for (let i = 0; i < 30; i++) tick();
byId.igniteBtn.dispatch('click', {});
for (let i = 0; i < 30; i++) tick();
console.log('temp mode + ignite ok, temp =', chem.state.temp.toFixed(1));

// ── 7. drag two molecules together → reaction (C + O₂ --点燃--> CO₂) ───────
chem.clearFlask();
chem.addSub('C');
chem.addSub('O2');
{
  const [a, b] = chem.particles;
  Object.assign(a, { x: 120, y: 90, vx: 0, vy: 0 });
  Object.assign(b, { x: 260, y: 90, vx: 0, vy: 0 });
  for (let i = 0; i < 3; i++) tick();

  cv.dispatch('pointerdown', { clientX: 120, clientY: 90, pointerId: 9, preventDefault() {} });
  let gx = 120;
  for (let i = 0; i < 40; i++) {
    chem.state.temp = 420;             // 保持点燃条件
    gx += 4;
    cv.dispatch('pointermove', { clientX: gx, clientY: 90, pointerId: 9, preventDefault() {} });
    tick();
  }
  cv.dispatch('pointerup', { clientX: gx, clientY: 90, pointerId: 9 });
  for (let i = 0; i < 20; i++) tick();
}
console.log('reaction via drag:', chem.state.discovered.has('CO2'),
  '| remaining particles:', chem.particles.map(p => p.id).join(','));
if (!chem.state.discovered.has('CO2')) {
  console.error('FAIL: dragging C into O2 did not trigger CO2 reaction');
  process.exit(1);
}

console.log('\nALL CHECKS PASSED');
