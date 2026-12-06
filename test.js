// 无头测试：打桩 DOM / canvas / localStorage，运行真实的 index.html 脚本。
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const js = blocks.find(b => b.includes("'use strict'")) || blocks[blocks.length - 1];
const VW = 1200, VH = 800;

let failures = 0;
function check(name, cond, extra) {
  if (cond) { console.log('  ✔', name); }
  else { console.log('  ✘', name, extra === undefined ? '' : '→ ' + extra); failures++; }
}

// ── canvas 2d 打桩 ─────────────────────────────────────────────────────────
class Gradient { addColorStop() {} }
const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => new Gradient();
    if (k === 'measureText') return (s) => ({ width: String(s).length * 7 });
    if (k === 'drawImage') return (img, dx, dy, dw, dh) => {
      for (const v of [dx, dy, dw, dh]) if (!Number.isFinite(v)) throw new Error('NaN drawImage: ' + v);
    };
    if (k === 'scale' || k === 'setTransform' || k === 'clearRect' || k === 'save' || k === 'restore'
      || k === 'beginPath' || k === 'arc' || k === 'arcTo' || k === 'moveTo' || k === 'lineTo'
      || k === 'closePath' || k === 'fill' || k === 'stroke' || k === 'fillText' || k === 'setLineDash') {
      return () => {};
    }
    if (typeof k === 'string' && k in t) return t[k];
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});

// ── 极简 DOM ───────────────────────────────────────────────────────────────
class El {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.className = '';
    this._text = '';
    this._html = '';
    this.value = '';
    this.style = { setProperty() {} };
    this.listeners = {};
    this.title = '';
    this.rect = null;
    const self = this;
    this.classList = {
      add: c => { if (!self.className.split(/\s+/).includes(c)) self.className = (self.className + ' ' + c).trim(); },
      remove: c => { self.className = self.className.split(/\s+/).filter(x => x && x !== c).join(' '); },
      toggle: (c, on) => { if (on === undefined) on = !self.classList.contains(c); on ? self.classList.add(c) : self.classList.remove(c); },
      contains: c => self.className.split(/\s+/).includes(c),
    };
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  appendChild(c) { this.children.push(c); return c; }
  append(...cs) { for (const c of cs) this.children.push(c); }
  querySelectorAll(sel) {
    const cls = sel.replace(/^\./, '').split('.')[0];
    return this.children.filter(c => (c.className || '').split(/\s+/).includes(cls));
  }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  dispatch(type, ev) { (this.listeners[type] || []).forEach(fn => fn(ev)); }
  focus() {}
  getContext() { return ctxStub; }
  getBoundingClientRect() { return this.rect || { left: 0, top: 0, width: VW, height: VH }; }
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() { return false; }
}

const canvas = new El('canvas');
canvas.clientWidth = VW;
canvas.clientHeight = VH;

const store = new Map();
const localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};

const byId = {};
function elFor(id) {
  if (!byId[id]) byId[id] = new El('div');
  return byId[id];
}
byId.stage = canvas;
// 垃圾桶占屏幕左下角一小块，其余元素用整屏矩形兜底
byId.trash = new El('button');
byId.trash.rect = { left: 16, top: 730, width: 54, height: 54 };

const document = {
  getElementById: id => (id === 'stage' ? canvas : elFor(id)),
  createElement: tag => new El(tag),
  createTextNode: t => ({ nodeType: 3, textContent: String(t) }),
  body: new El('body'),
  documentElement: { style: { setProperty() {} } },
  querySelectorAll: sel => {
    if (sel === '.el') return byId.elements ? byId.elements.children : [];
    if (sel === '.cond') return byId.conds ? byId.conds.children : [];
    if (sel === '.pbtn') return byId.particles ? byId.particles.children : [];
    return [];
  },
};

let clock = 0;
const rafQ = [];
const win = {
  devicePixelRatio: 2,
  listeners: {},
  CHEM_MODS: [],
  registerChemMod(m) { if (m && m.id) this.CHEM_MODS.push(m); },
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
};

// 与真实页面一致：先加载模组，再跑主脚本
for (const f of ['halogen.js', 'basic-particles.js', 'alkali.js', 'noble-gases.js']) {
  const code = fs.readFileSync(path.join(__dirname, 'mods', f), 'utf8');
  new Function('window', code)(win);
}

const fn = new Function('window', 'document', 'performance', 'requestAnimationFrame', 'localStorage', js);
fn(win, document, { now: () => clock }, cb => rafQ.push(cb), localStorage);

const FRAME = 1000 / 60;
function tick() {
  clock += FRAME;
  const cb = rafQ.pop();
  rafQ.length = 0;
  if (cb) cb(clock);
}
for (let i = 0; i < 8; i++) tick();

const S = win.__sandbox;
check('暴露调试接口', !!S);
if (!S) process.exit(1);

const st = S.state;
const nameOf = S.nameOf;

// ── 0. 反应规则自检：原子守恒 + 元素合法 + 条件合法 ───────────────────────
console.log('\n[0] 反应规则表自检');
{
  const ELS = S.ELEMENTS, RULES = S.RULES, COND_IDS = S.COND_LIST.map(c => c.id);
  const sum = obj => {
    const c = {};
    for (const f in obj) {
      const p = S.parseFormula(f);
      for (const el in p) c[el] = (c[el] || 0) + p[el] * obj[f];
    }
    return c;
  };
  let bad = [];
  for (const r of RULES) {
    const a = sum(r.reac), b = sum(r.prod);
    const ks = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of ks) {
      if ((a[k] || 0) !== (b[k] || 0)) bad.push(r.eq + '（' + k + ' 不平衡）');
    }
    for (const f of [...Object.keys(r.reac), ...Object.keys(r.prod)]) {
      for (const el of Object.keys(S.parseFormula(f))) {
        if (!ELS[el]) bad.push(r.eq + '（未知元素 ' + el + '）');
      }
    }
    for (const c of r.cond) if (!COND_IDS.includes(c)) bad.push(r.eq + '（未知条件 ' + c + '）');
    if (!r.eq) bad.push(JSON.stringify(r.reac));
  }
  check('反应总数 ≥ 60', RULES.length >= 60, RULES.length);
  console.log('      规则条数：' + RULES.length);

  check('所有反应式都原子守恒', bad.length === 0, bad.slice(0, 6).join(' | '));
  check('所有目标元素都存在', Object.keys(ELS).length >= 11, Object.keys(ELS).join(','));
  check('同一组反应物 + 相同条件的规则只出现一次', (() => {
    const seen = new Map();
    const dups = [];
    for (const r of RULES) {
      // 系数也算进签名：C+O₂ 与 2C+O₂ 是两条合法且不同的规则
      const sig = Object.keys(r.reac).sort().map(f => f + ':' + r.reac[f]).join(',')
        + '|' + r.cond.slice().sort().join(',');
      if (seen.has(sig)) dups.push(sig + '  ←  ' + seen.get(sig) + '  /  ' + r.eq);
      else seen.set(sig, r.eq);
    }
    if (dups.length) console.log('      重复：' + dups.join('\n      '));
    return dups.length === 0;
  })());
}

// ── 1. 开局 ───────────────────────────────────────────────────────────────
console.log('\n[1] 开局世界');
check('有种子原子', st.atoms.length >= 6, st.atoms.length);
check('容器是空的', st.contents.length === 0);
const forms = S.components().filter(c => c.length === 1).length;
check('没有意外成键', forms >= 6, forms);

// ── 2. 拖两个氢，成键成 H₂ ────────────────────────────────────────────────
console.log('\n[2] 拖动原子成键');
function dragAtomSLow(atom, targetX, targetY, pxPerFrame, frames) {
  const sx = atom.x, sy = atom.y;
  canvas.dispatch('pointerdown', { clientX: sx, clientY: sy, pointerId: 1, preventDefault() {} });
  if (!st.dragging) throw new Error('没能抓住原子');
  for (let i = 1; i <= frames; i++) {
    const t = i / frames;
    canvas.dispatch('pointermove', {
      clientX: sx + (targetX - sx) * t,
      clientY: sy + (targetY - sy) * t,
      pointerId: 1, preventDefault() {},
    });
    tick();
  }
  canvas.dispatch('pointerup', { clientX: targetX, clientY: targetY, pointerId: 1 });
  tick();
}
function clearWorld() {
  // 直接清空世界，只留下我们需要的原子
  st.atoms.length = 0;
  st.bonds.length = 0;
  S.state.contents.length = 0;
}

clearWorld();
const h1 = S.spawnAtom('H', 300, 220);
const h2 = S.spawnAtom('H', 380, 220);
for (let i = 0; i < 3; i++) tick();
dragAtomSLow(h1, h2.x - 20, h2.y, 2, 45);
for (let i = 0; i < 20; i++) tick();
const comps = S.components();
const big = comps.find(c => c.length === 2);
check('两个 H 连成一个分子', !!big, comps.map(c => c.length).join(','));
if (big) {
  const cnt = {};
  for (const a of big) cnt[a.el] = (cnt[a.el] || 0) + 1;
  check('分子式是 H2', S.formulaFromCounts(cnt) === 'H2', S.formulaFromCounts(cnt));
  check('H2 是已命名物质', nameOf('H2') === '氢气', nameOf('H2'));
}

// ── 3. 把分子拖进反应容器 ─────────────────────────────────────────────────
console.log('\n[3] 拖进反应容器');
// 容器矩形（与脚本内算法一致）
const vessel = (() => {
  const w = Math.min(560, Math.max(280, (VW - 332) * 0.66));
  const h = 168;
  return { x: (VW - 332) / 2 - w / 2, y: VH - h - 24, w, h };
})();
const h2atom = big ? big[0] : null;
if (h2atom) {
  dragAtomSLow(h2atom, vessel.x + vessel.w / 2, vessel.y + vessel.h / 2, 3, 70);
  for (let i = 0; i < 6; i++) tick();
}
check('容器里出现了 H2', st.contents.some(c => c.formula === 'H2'), JSON.stringify(st.contents));
check('世界里的 H2 原子被移走', st.atoms.length === 0, st.atoms.length);

// ── 4. 反应：2H2 + O2 点燃 → 2H2O ────────────────────────────────────────
console.log('\n[4] 反应：点燃制备水');
S.clearVessel();
S.addToVessel('H2', 2);
S.addToVessel('O2', 1);
st.cond = { heat: false, ignite: false, pressure: false, electric: false, catalyst: false };
S.react();
check('条件不足时反应不发生',
  st.contents.length === 2 && st.contents.some(c => c.formula === 'H2' && c.n === 2),
  JSON.stringify(st.contents));
st.cond.ignite = true;
S.react();
const water = st.contents.find(c => c.formula === 'H2O');
check('点燃后得到 H2O', !!water, JSON.stringify(st.contents));
check('产物是 2 份水', water && water.n === 2, water && water.n);
check('水进了物质库', st.library.some(e => e.formula === 'H2O'));
check('水的名字是「水」', nameOf('H2O') === '水');

// ── 5. 反应：钠 + 氧气 加热 → Na2O2（未命名 → 自定义命名）─────────────────
console.log('\n[5] 未命名物质 → 自定义命名');
S.clearVessel();
st.cond = { heat: true, ignite: false, pressure: false, electric: false, catalyst: false };
S.addToVessel('Na', 2);
S.addToVessel('O2', 1);
S.react();
const na2o2 = st.contents.find(c => c.formula === 'Na2O2');
check('加热钠和氧气得到 Na2O2', !!na2o2, JSON.stringify(st.contents));
check('Na2O2 一开始是未命名', na2o2 && !S.isNamed('Na2O2'));
check('未命名物质进了物质库', st.library.some(e => e.formula === 'Na2O2'));

S.openNaming('Na2O2');
check('命名弹窗打开', byId.modal.classList.contains('show'));
byId.mInput.value = '过氧化钠';
S.saveNaming();
check('弹窗关闭', !byId.modal.classList.contains('show'));
check('Na2O2 有了名字', nameOf('Na2O2') === '过氧化钠', nameOf('Na2O2'));
check('名字写进了物质库', st.library.some(e => e.formula === 'Na2O2' && e.name === '过氧化钠'));

const saved = JSON.parse(store.get('chem-sandbox-v1') || '{}');
check('已持久化到 localStorage', saved.names && saved.names.Na2O2 === '过氧化钠', JSON.stringify(saved.names || {}));
check('物质库也持久化了', Array.isArray(saved.library) && saved.library.some(e => e.formula === 'Na2O2'));

// ── 6. 常温钠生成 Na2O（另一条规则），并确认条件互斥 ────────────────────
console.log('\n[6] 常温 vs 加热 的规则区分');
S.clearVessel();
st.cond = { heat: false, ignite: false, pressure: false, electric: false, catalyst: false };
S.addToVessel('Na', 4);
S.addToVessel('O2', 1);
S.react();
check('常温 4Na+O2 → 2Na2O', st.contents.some(c => c.formula === 'Na2O' && c.n === 2), JSON.stringify(st.contents));

S.clearVessel();
st.cond = { heat: true, ignite: false, pressure: false, electric: false, catalyst: false };
S.addToVessel('H2', 2);
S.addToVessel('O2', 1);
S.react();
check('只有加热时水反应不触发', st.contents.some(c => c.formula === 'H2'), JSON.stringify(st.contents));

// ── 6b. 高温条件 ──────────────────────────────────────────────────────────
console.log('\n[6b] 高温条件');
S.clearVessel();
st.cond = { heat: false, highTemp: true, ignite: false, pressure: false, electric: false, catalyst: false };
S.addToVessel('Na2O', 2);
S.addToVessel('O2', 1);
S.react();
check('高温 2Na2O+O2 → 2Na2O2', st.contents.some(c => c.formula === 'Na2O2' && c.n === 2), JSON.stringify(st.contents));

S.clearVessel();
st.cond = { heat: true, highTemp: false, ignite: false, pressure: false, electric: false, catalyst: false };
S.addToVessel('Na2O', 2);
S.addToVessel('O2', 1);
S.react();
check('普通加热不会触发高温反应', !st.contents.some(c => c.formula === 'Na2O2'), JSON.stringify(st.contents));

st.cond = { heat: false, highTemp: true, ignite: false, pressure: false, electric: false, catalyst: false };
check('高温也算「加热」条件', S.condsMet(['heat']) === true);
check('高温不满足「点燃」条件', S.condsMet(['ignite']) === false);
st.cond = { heat: false, highTemp: false, ignite: true, pressure: false, electric: false, catalyst: false };
check('点燃满足「加热」条件', S.condsMet(['heat']) === true);

// ── 7. 取出 / 生成分子 / 无 NaN ──────────────────────────────────────────
console.log('\n[7] 取出与分子生成');
S.clearVessel();
st.cond = { heat: false, ignite: false, pressure: false, electric: false, catalyst: false };
S.addToVessel('H2O', 2);
S.ejectAll();
check('取出后容器清空', st.contents.length === 0);
check('世界里多出 2 个水分子（6 个原子）', st.atoms.length === 6, st.atoms.length);
for (const a of st.atoms) {
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) { check('原子坐标不是 NaN', false); break; }
}
check('原子坐标有效', st.atoms.every(a => Number.isFinite(a.x) && Number.isFinite(a.y)));

// 复杂分子也能生成
const h2so4 = S.spawnMolecule('H2SO4', 260, 200);
check('H2SO4 生成 7 个原子', h2so4.length === 7, h2so4.length);
for (let i = 0; i < 10; i++) tick();
check('H2SO4 是个整体（7 原子连通）', S.components().some(c => c.length === 7));
check('世界没有 NaN', st.atoms.every(a => Number.isFinite(a.x) && Number.isFinite(a.y)));

// ── 8. 新增反应的批量验证 ────────────────────────────────────────────────
console.log('\n[8] 新增反应批量验证');
function runReaction(items, cond) {
  S.clearVessel();
  st.cond = Object.assign({ heat:false, highTemp:false, ignite:false, pressure:false, electric:false, catalyst:false }, cond || {});
  for (const [f, n] of items) S.addToVessel(f, n);
  S.react();
  return st.contents.slice();
}
const has = (arr, f, n) => arr.some(c => c.formula === f && (n === undefined || c.n === n));

{
  let r;
  r = runReaction([['Al', 2], ['Fe2O3', 1]], { highTemp: true });
  check('铝热：2Al+Fe₂O₃ → Al₂O₃+2Fe', has(r, 'Al2O3') && has(r, 'Fe', 2), JSON.stringify(r));

  r = runReaction([['Fe', 1], ['HCl', 2]]);
  check('铁 + 盐酸 → FeCl₂ + H₂', has(r, 'FeCl2') && has(r, 'H2'), JSON.stringify(r));

  r = runReaction([['CaH2O2', 1], ['CO2', 1]]);
  check('石灰水 + CO₂ → CaCO₃ + H₂O', has(r, 'CaCO3') && has(r, 'H2O'), JSON.stringify(r));

  r = runReaction([['NaCl', 2]], { electric: true });
  check('熔融氯化钠通电 → Na + Cl₂', has(r, 'Na', 2) && has(r, 'Cl2'), JSON.stringify(r));

  r = runReaction([['Ca', 2], ['O2', 1]], { ignite: true });
  check('点燃钙 → 2CaO', has(r, 'CaO', 2), JSON.stringify(r));

  r = runReaction([['NO2', 3], ['H2O', 1]]);
  check('3NO₂ + H₂O → 2HNO₃ + NO', has(r, 'HNO3', 2) && has(r, 'NO', 1), JSON.stringify(r));

  r = runReaction([['NH3', 1], ['HCl', 1]]);
  check('氨 + 氯化氢 → NH₄Cl', has(r, 'NH4Cl'), JSON.stringify(r));

  r = runReaction([['Na2O2', 2], ['CO2', 2]]);
  check('2Na₂O₂ + 2CO₂ → 2Na₂CO₃ + O₂', has(r, 'Na2CO3', 2) && has(r, 'O2', 1), JSON.stringify(r));

  r = runReaction([['CaCO3', 1]], { highTemp: true });
  check('碳酸钙高温分解', has(r, 'CaO') && has(r, 'CO2'), JSON.stringify(r));

  r = runReaction([['NH4Cl', 1]], { heat: true });
  check('氯化铵加热分解', has(r, 'NH3') && has(r, 'HCl'), JSON.stringify(r));

  // 条件不对 → 不消耗
  r = runReaction([['Al', 2], ['Fe2O3', 1]]);
  check('铝热缺高温不反应', has(r, 'Al', 2) && has(r, 'Fe2O3', 1), JSON.stringify(r));

  // 部分燃烧的配比区分
  r = runReaction([['C', 2], ['O2', 1]], { ignite: true });
  check('2C + O₂ 点燃 → 2CO（不是 CO₂）', has(r, 'CO', 2), JSON.stringify(r));
  r = runReaction([['C', 1], ['O2', 1]], { ignite: true });
  check('C + O₂ 点燃 → CO₂', has(r, 'CO2', 1), JSON.stringify(r));

  // 连锁：制盐酸 → 制氢气
  r = runReaction([['H2', 1], ['Cl2', 1]], { ignite: true });
  check('H₂ + Cl₂ 点燃 → 2HCl', has(r, 'HCl', 2), JSON.stringify(r));
  r = runReaction([['CaH2O2', 2], ['Cl2', 2]], {});
  check('制漂白粉：2Ca(OH)₂+2Cl₂', has(r, 'CaCl2') && has(r, 'CaCl2O2'), JSON.stringify(r));
  check('Ca(ClO)₂ 显示成括号写法', S.pretty('CaCl2O2') === 'Ca(ClO)₂', S.pretty('CaCl2O2'));
  check('Ca(OH)₂ 显示成括号写法', S.pretty('CaH2O2') === 'Ca(OH)₂', S.pretty('CaH2O2'));
}

// ── 9. 自定义反应（必须配平）────────────────────────────────────────────
console.log('\n[9] 自定义反应');
{
  let res = S.createCustomRule('2H2 + O2', 'H2O', [], false);
  check('不平衡的反应被拒绝', !res.ok && /不守恒/.test(res.error), res.error || 'ok');
  check('错误信息指出具体元素', !res.ok && /H/.test(res.error), res.error);

  res = S.createCustomRule('Ca(OH)2 + CO2', 'CaCO3 + H2O', [], false);
  check('支持括号输入 Ca(OH)₂+CO₂', res.ok, res.error);
  check('括号展开成规范原子计数键', res.ok && res.rule.reac.CaH2O2 === 1,
    res.ok && JSON.stringify(res.rule.reac));

  res = S.createCustomRule('C + H2', 'CH2', ['catalyst'], true);
  check('保存自定义反应', res.ok, res.error);
  check('进入自定义反应列表', S.state.customRules.length === 1, S.state.customRules.length);
  const sv = JSON.parse(store.get('chem-sandbox-v1') || '{}');
  check('自定义反应已持久化', Array.isArray(sv.customRules) && sv.customRules.length === 1);

  S.clearVessel();
  st.cond = { heat:false, highTemp:false, ignite:false, pressure:false, electric:false, catalyst:true };
  S.addToVessel('C', 1);
  S.addToVessel('H2', 1);
  S.react();
  check('自定义反应能被触发：C+H₂→CH₂', has(st.contents, 'CH2'), JSON.stringify(st.contents));

  S.clearVessel();
  st.cond = { heat:false, highTemp:false, ignite:false, pressure:false, electric:false, catalyst:false };
  S.addToVessel('C', 1);
  S.addToVessel('H2', 1);
  S.react();
  check('自定义反应同样受条件限制', !has(st.contents, 'CH2'), JSON.stringify(st.contents));

  const dup = S.createCustomRule('C + H2', 'CH2', ['catalyst'], true);
  check('重复的自定义反应被拒绝', !dup.ok, dup.error || 'ok');

  check('删除自定义反应', S.deleteCustomRule(0) && S.state.customRules.length === 0);
}

// ── 10. 化学式原子顺序 ────────────────────────────────────────────────────
console.log('\n[10] 化学式原子顺序');
{
  check('默认 Na₂O₂ 写法', S.pretty('Na2O2') === 'Na₂O₂', S.pretty('Na2O2'));
  check('设置自定义顺序', S.setFormulaOrder('Na2O2', ['O', 'Na']) === true);
  check('顺序生效 O₂Na₂', S.pretty('Na2O2') === 'O₂Na₂', S.pretty('Na2O2'));
  const sv = JSON.parse(store.get('chem-sandbox-v1') || '{}');
  check('顺序已持久化', JSON.stringify(sv.formulaOrder && sv.formulaOrder.Na2O2) === '["O","Na"]',
    JSON.stringify(sv.formulaOrder && sv.formulaOrder.Na2O2));
  check('缺元素的顺序被拒绝', S.setFormulaOrder('Na2O2', ['O']) === false);
  check('未知元素顺序被拒绝', S.setFormulaOrder('Na2O2', ['O', 'Xx']) === false);

  S.setFormulaOrder('Na2O2', ['Na', 'O']);
  check('可恢复默认顺序', S.pretty('Na2O2') === 'Na₂O₂', S.pretty('Na2O2'));

  // 命名弹窗里调整顺序再保存
  S.openNaming('Na2O2');
  check('弹窗里可以调整顺序', S.setNamingOrder(['O', 'Na']) === true);
  byId.mInput.value = '过氧化钠';
  S.saveNaming();
  check('命名时保存的顺序生效', S.pretty('Na2O2') === 'O₂Na₂', S.pretty('Na2O2'));
  check('名字依然正确', S.nameOf('Na2O2') === '过氧化钠', S.nameOf('Na2O2'));

  // 同一组成的另一种写法要归到同一个物质上
  check('H2CaO2 与 CaH2O2 视为同一物质', S.canon('H2CaO2') === S.canon('CaH2O2'),
    S.canon('H2CaO2') + ' vs ' + S.canon('CaH2O2'));
  check('Ca(OH)₂ 仍显示成括号写法', S.pretty('H2CaO2') === 'Ca(OH)₂', S.pretty('H2CaO2'));
}

// ── 11. LaTeX 输入 + 键盘输入保护 ────────────────────────────────────────
console.log('\n[11] LaTeX 输入 / 键盘保护');
{
  const before = S.atoms.length;
  const kd = win.listeners.keydown || [];
  check('注册了全局键盘监听', kd.length > 0, kd.length);

  kd.forEach(fn => fn({ key: '2', target: { tagName: 'INPUT' }, preventDefault() {} }));
  check('输入框里按数字键不生成原子', S.atoms.length === before, S.atoms.length);

  kd.forEach(fn => fn({ key: '3', target: { tagName: 'BODY' }, preventDefault() {} }));
  check('非输入状态下数字键仍能生成原子', S.atoms.length === before + 1, S.atoms.length);

  let r = S.createCustomRule('\\ce{2H2 + O2 -> 2H2O}', '', [], false);
  check('\\ce{…} 整条方程式可识别', r.ok, r.error);

  r = S.createCustomRule('H_2 + Cl_2', '2HCl', [], false);
  check('下标 H_2 写法', r.ok, r.error);

  r = S.createCustomRule('Ca(OH)_2 + CO_2', 'CaCO_3 + H_2O', [], false);
  check('下标 + 括号 Ca(OH)_2', r.ok, r.error);

  r = S.createCustomRule('2H2 + O2 \\xrightarrow{点燃} 2H2O', '', [], false);
  check('\\xrightarrow{点燃} 自动补条件', r.ok && r.rule.cond.indexOf('ignite') >= 0,
    r.ok ? JSON.stringify(r.rule.cond) : r.error);

  r = S.createCustomRule('2H2 + O2 --加热--> 2H2O', '', [], false);
  check('--加热--> 箭头补条件', r.ok && r.rule.cond.indexOf('heat') >= 0,
    r.ok ? JSON.stringify(r.rule.cond) : r.error);

  check('上标电荷被丢掉', S.latexToChem('Na^{+}') === 'Na', S.latexToChem('Na^{+}'));
  check('带电荷的方程式也能配平', S.createCustomRule('Na^{+} + Cl^{-}', 'NaCl', [], false).ok === true);

  check('化学式渲染成下标 HTML', S.chemHTML('H₂O') === 'H<sub>2</sub>O', S.chemHTML('H₂O'));
  const p = S.eqParts('2H₂ + O₂ --点燃--> 2H₂O');
  check('方程式拆出左右 + 条件', !!p && p.cond === '点燃' && p.left === '2H₂ + O₂' && p.right === '2H₂O',
    JSON.stringify(p));
  const p2 = S.eqParts('H₂O --> H₂ + O₂');
  check('裸箭头也能拆（常温规则）', !!p2 && p2.cond === '' && p2.left === 'H₂O' && p2.right === 'H₂ + O₂',
    JSON.stringify(p2));
  check('排版节点能构建', !!S.buildEqNode('2H₂ + O₂ --点燃--> 2H₂O'));
}

// ── 12. 氢氧化铝等括号写法 ───────────────────────────────────────────────
console.log('\n[12] 括号类化学式显示');
{
  if (!S.isNamed('AlH3O3')) S.nameSubstance('AlH3O3', '氢氧化铝');
  check('显示成 Al(OH)₃', S.pretty('AlH3O3') === 'Al(OH)₃', S.pretty('AlH3O3'));

  S.openNaming('AlH3O3');
  byId.mInput.value = '氢氧化铝';
  S.saveNaming();
  check('命名后仍保持 Al(OH)₃', S.pretty('AlH3O3') === 'Al(OH)₃', S.pretty('AlH3O3'));

  check('手搭 H3AlO3 归并到同一物质', S.canon('H3AlO3') === S.canon('AlH3O3'),
    S.canon('H3AlO3') + ' vs ' + S.canon('AlH3O3'));
  check('手搭的也显示 Al(OH)₃', S.pretty('H3AlO3') === 'Al(OH)₃', S.pretty('H3AlO3'));
}

// ── 13. 复分解通式 AB + CD ⟶ AD + CB ─────────────────────────────────────
console.log('\n[13] 复分解通式');
{
  const resetCond = () => {
    st.cond = { heat:false, highTemp:false, ignite:false, pressure:false, electric:false, catalyst:false };
  };

  st.settings.metathesis = true;
  S.clearVessel();
  resetCond();
  S.addToVessel('CaCl2', 1);
  S.addToVessel('Na2CO3', 1);
  S.react();
  check('CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl',
    has(st.contents, 'CaCO3', 1) && has(st.contents, 'NaCl', 2), JSON.stringify(st.contents));

  S.clearVessel();
  S.addToVessel('CaH2O2', 1);
  S.addToVessel('HCl', 2);
  S.react();
  check('Ca(OH)₂ + 2HCl → CaCl₂ + 2H₂O',
    has(st.contents, 'CaCl2') && has(st.contents, 'H2O', 2), JSON.stringify(st.contents));

  S.clearVessel();
  S.addToVessel('NaCl', 2);
  S.addToVessel('CaN2O6', 1);      // Ca(NO₃)₂
  S.react();
  check('无沉淀/气体/弱电解质 → 不反应',
    has(st.contents, 'NaCl', 2) && has(st.contents, 'CaN2O6', 1), JSON.stringify(st.contents));

  st.settings.metathesis = false;
  S.clearVessel();
  S.addToVessel('CaCl2', 1);
  S.addToVessel('Na2CO3', 1);
  S.react();
  check('关闭设置后复分解不生效',
    has(st.contents, 'CaCl2') && has(st.contents, 'Na2CO3'), JSON.stringify(st.contents));
  st.settings.metathesis = true;
  S.clearVessel();
}

// ── 14. 模组 ─────────────────────────────────────────────────────────────
console.log('\n[14] 模组加载 / 开关');
{
  win.CHEM_MODS = win.CHEM_MODS || [];
  win.CHEM_MODS.push({
    id: 'testmod',
    name: '测试模组',
    elements: { Xx: { n: '测试素', c: '#ff44dd', e: '#aa2299', ink: '#ffffff', r: 20, v: 1 } },
    substances: { XxH: '氢化测试素' },
    ions: { anions: [{ f: 'Br', q: -1, sym: 'Br' }] },
    rules: [{ reac: { H2: 1, Xx: 2 }, prod: { XxH: 2 }, cond: [], eq: 'H₂ + 2Xx --> 2XxH' }],
  });
  const n = S.loadMods();
  check('模组加载', n === win.CHEM_MODS.length && st.mods.some(m => m.id === 'testmod'), n);
  check('模组元素注册', !!S.ELEMENTS.Xx);
  check('模组物质名可用', S.nameOf('XxH') === '氢化测试素', S.nameOf('XxH'));

  S.clearVessel();
  S.addToVessel('H2', 1);
  S.addToVessel('Xx', 2);
  S.react();
  check('模组反应可触发', has(st.contents, 'XxH', 2), JSON.stringify(st.contents));

  // 模组补充的离子也能进复分解通式
  st.settings.metathesis = true;
  S.clearVessel();
  st.cond = { heat:false, highTemp:false, ignite:false, pressure:false, electric:false, catalyst:false };
  S.addToVessel('CaH2O2', 1);
  S.addToVessel('HBr', 2);
  S.react();
  check('模组离子参与复分解：Ca(OH)₂+2HBr → CaBr₂+2H₂O',
    has(st.contents, 'H2O', 2) && Object.keys(st.contents.reduce((o, c) => (o[c.formula] = c.n, o), {})).length === 2,
    JSON.stringify(st.contents));

  S.setModEnabled('testmod', false);
  check('关闭后规则失效', !S.modRules().some(r => r.mod === 'testmod'));
  check('关闭后物质名失效', S.nameOf('XxH') === '', S.nameOf('XxH'));
  check('关闭后元素按钮隐藏', S.spawnableEls().indexOf('Xx') < 0, S.spawnableEls().join(','));

  S.clearVessel();
  S.addToVessel('H2', 1);
  S.addToVessel('Xx', 2);
  S.react();
  check('关闭后模组反应不再触发', !has(st.contents, 'XxH'), JSON.stringify(st.contents));

  S.setModEnabled('testmod', true);
  check('重新开启模组', S.modRules().some(r => r.mod === 'testmod') && S.spawnableEls().indexOf('Xx') >= 0);
  S.clearVessel();
}

// ── 15. 物质库搜索 ───────────────────────────────────────────────────────
console.log('\n[15] 物质库搜索');
{
  const total = S.state.library.length;
  byId.libSearch.value = '水';
  byId.libSearch.dispatch('input', { target: byId.libSearch });
  const shown = byId.library.children.length;
  check('搜索有结果', shown > 0 && shown < total, shown + '/' + total);
  const allText = byId.library.children.map(c => (c.children || []).map(x => x.textContent || '').join('')).join('|');
  check('结果都含「水」或 H₂O', /水|H₂O/.test(allText), allText.slice(0, 60));

  byId.libSearch.value = 'zzz-不存在';
  byId.libSearch.dispatch('input', { target: byId.libSearch });
  check('无结果时提示', byId.library.children.length === 1 &&
    String(byId.library.children[0].textContent).indexOf('没找到') >= 0);

  byId.libSearch.value = '';
  byId.libSearch.dispatch('input', { target: byId.libSearch });
  check('清空搜索恢复全部', byId.library.children.length === total, byId.library.children.length);
}

// ── 16. 元素周期表 ───────────────────────────────────────────────────────
console.log('\n[16] 元素周期表');
{
  const fe = S.electronConfig(26);
  check('Fe 价电子数 8', fe.valence === 8, fe.valence);
  check('Fe 电子排布含 3d⁶', fe.full.indexOf('3d⁶') >= 0, fe.full);
  check('Cl 价电子数 7', S.electronConfig(17).valence === 7);
  check('Na 价电子数 1', S.electronConfig(11).valence === 1);

  const f = S.elementInfoOf('F');
  check('F 原子序数 9', f.z === 9, f.z);
  check('F 相对原子质量 18.998', Math.abs(f.mass - 18.998) < 0.001, f.mass);
  check('F 在 2 周期 17 列', f.period === 2 && f.group.indexOf('17') >= 0, f.period + '/' + f.group);

  const au = S.elementInfoOf('Au');
  check('Au 原子序数 79', au.z === 79, au.z);

  S.openPT();
  check('周期表 118 格 + 2 块占位', byId.ptGrid.children.length === 120, byId.ptGrid.children.length);

  S.ptClick('Au');
  check('未安装元素点击不选中', S.state.ptSym !== 'Au', S.state.ptSym);

  S.ptClick('C');
  check('已安装元素点击选中', S.state.ptSym === 'C', S.state.ptSym);
  check('信息面板出现「碳」', String(byId.ptInfo.innerHTML).indexOf('碳') >= 0);

  const before = S.atoms.length;
  S.ptDblClick('C');
  check('双击直接投放原子', S.atoms.length === before + 1, S.atoms.length);
  check('投放后关闭周期表', !byId.ptModal.classList.contains('show'));
}

// ── 17. 加入原子界面：单击选中 / 双击投放 ────────────────────────────────
console.log('\n[17] 元素按钮交互');
{
  const btn = byId.elements.children.filter(c => c.dataset.el === 'C')[0];
  check('找到碳的按钮', !!btn);
  const n0 = S.atoms.length;
  btn.dispatch('click', {});
  check('单击只选中不投放', S.atoms.length === n0 && S.state.selected === 'C', S.atoms.length);
  btn.dispatch('dblclick', {});
  check('双击直接投放', S.atoms.length === n0 + 1, S.atoms.length);
}

// ── 18. 垃圾桶：长按清屏 ─────────────────────────────────────────────────
console.log('\n[18] 垃圾桶');
{
  S.clearWorld();
  check('清屏后原子与键都清空', S.atoms.length === 0 && S.state.bonds.length === 0,
    S.atoms.length + '/' + S.state.bonds.length);

  S.spawnAtom('C', 220, 220);
  const tr = byId.trash;
  tr.dispatch('pointerdown', { preventDefault() {} });
  tr.dispatch('pointerup', {});
  check('短按不会清屏', S.atoms.length === 1, S.atoms.length);

  S.clearWorld();
  check('再次清屏有效', S.atoms.length === 0);
}

// ── 19. 基本微粒 / 核素 / 衰变 / 冻结 / 垃圾桶删除 ───────────────────────
console.log('\n[19] 基本微粒与衰变');
{
  check('基本微粒已注册', ['e', 'p', 'n', 'ep'].every(k => !!S.PARTICLES[k]), Object.keys(S.PARTICLES).join(','));
  check('衰变表已注册', !!S.DECAY['6-8'] && !!S.DECAY['11-13'] && !!S.DECAY['92-146'], Object.keys(S.DECAY).join(','));
  check('粒子按钮渲染', byId.particles.children.length === 4, byId.particles.children.length);

  S.clearWorld();
  S.spawnParticle('e', 300, 300);
  S.spawnParticle('p', 306, 300);
  for (let i = 0; i < 10; i++) tick();
  check('基本微粒不成化学键', st.bonds.length === 0, st.bonds.length);

  S.clearWorld();
  const e2 = S.spawnParticle('e', 400, 300);
  const ep2 = S.spawnParticle('ep', 500, 300);
  ep2.x = e2.x + 3; ep2.y = e2.y;          // 手动摆到一起
  S.annihilateCheck();
  check('电子 + 反电子湮灭', st.atoms.length === 0, st.atoms.length);

  S.clearWorld();
  const h = S.spawnAtom('H', 300, 300, { n: 0 });
  S.absorbParticle(h, S.spawnParticle('p', 320, 300));
  check('加质子 → He', h.z === 2 && h.el === 'He', h.z + '/' + h.el);
  S.absorbParticle(h, S.spawnParticle('n', 340, 300));
  check('加中子 → N+1', h.n === 1, h.n);
  S.absorbParticle(h, S.spawnParticle('e', 360, 300));
  check('加电子 → 电荷 -1', h.charge === -1, h.charge);
  S.absorbParticle(h, S.spawnParticle('ep', 380, 300));
  check('加反电子 → 电荷回到 0', h.charge === 0, h.charge);

  S.clearWorld();
  const c14 = S.spawnAtom('C', 300, 300, { n: 8 });
  const eCount0 = st.atoms.filter(a => a.kind === 'e').length;
  S.decayAtom(c14, 'beta-');
  check('β⁻：Z+1', c14.z === 7 && c14.el === 'N', c14.z + '/' + c14.el);
  check('β⁻：放出电子', st.atoms.filter(a => a.kind === 'e').length === eCount0 + 1);

  S.clearWorld();
  const na22 = S.spawnAtom('Na', 300, 300, { n: 11 });
  S.decayAtom(na22, 'beta+');
  check('β⁺：Z-1', na22.z === 10, na22.z);
  check('β⁺：放出反电子', st.atoms.some(a => a.kind === 'ep'));

  S.clearWorld();
  const freeN = S.spawnParticle('n', 300, 300);
  S.decayAtom(freeN, 'neutron');
  check('自由中子 → p + e',
    st.atoms.indexOf(freeN) < 0 && st.atoms.some(a => a.kind === 'p') && st.atoms.some(a => a.kind === 'e'));

  S.clearWorld();
  const auto = S.spawnAtom('C', 300, 300, { n: 8 });
  S.updateDecay(1000);
  check('不稳定核素自动衰变', auto.z === 7, auto.z);

  S.openAtomEditor(auto);
  check('编辑器带出 Z/N', byId.amZ.value === String(auto.z) && byId.amN.value === String(auto.n),
    byId.amZ.value + '/' + byId.amN.value);
  byId.amN.value = '6';
  S.saveAtomEditor();
  check('保存后改中子数', auto.n === 6, auto.n);
  check('编辑器关闭', !byId.atomModal.classList.contains('show'));

  S.openElementEditor('C');
  byId.amN.value = '8';
  S.saveAtomEditor();
  check('元素默认同位素已保存', st.defaultN.C === 8, st.defaultN.C);
  S.clearWorld();
  const cDefault = S.spawnAtom('C', 300, 300);
  check('新投放原子用默认同位素', cDefault.n === 8, cDefault.n);
  st.defaultN.C = 6;

  S.clearWorld();
  const frozenAtom = S.spawnAtom('H', 300, 300);
  S.setFrozen(true);
  frozenAtom.vx = 200;
  tick();
  check('冻结后原子不动', Math.abs(frozenAtom.x - 300) < 0.001, frozenAtom.x);
  S.setFrozen(false);

  S.clearWorld();
  const victim = S.spawnAtom('H', 300, 300);
  tick();                                   // 刷新一遍标签命中区，避免点到旧标签
  canvas.dispatch('pointerdown', { clientX: 300, clientY: 300, pointerId: 5, preventDefault() {} });
  canvas.dispatch('pointermove', { clientX: 40, clientY: 740, pointerId: 5, preventDefault() {} });
  canvas.dispatch('pointerup', { clientX: 40, clientY: 740, pointerId: 5 });
  check('拖到垃圾桶直接删除', st.atoms.indexOf(victim) < 0 && st.atoms.length === 0, st.atoms.length);

  S.clearWorld();
  S.setFrozen(false);
}

// ── 20. 成键后稳定（不亂跑）──────────────────────────────────────────────
console.log('\n[20] 成键稳定');
{
  S.clearWorld();
  const h1 = S.spawnAtom('H', 300, 220);
  const h2 = S.spawnAtom('H', 380, 220);
  for (let i = 0; i < 3; i++) tick();
  canvas.dispatch('pointerdown', { clientX: 300, clientY: 220, pointerId: 7, preventDefault() {} });
  for (let i = 1; i <= 45; i++) {
    canvas.dispatch('pointermove', { clientX: 300 + i * 1.6, clientY: 220, pointerId: 7, preventDefault() {} });
    tick();
  }
  canvas.dispatch('pointerup', { clientX: 300 + 45 * 1.6, clientY: 220, pointerId: 7 });
  for (let i = 0; i < 60; i++) tick();
  const pair = S.components().find(c => c.length === 2);
  check('两个氢成键', !!pair);
  if (pair) {
    const d = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
    check('成键距离 ≈ 一个键长', Math.abs(d - (pair[0].r + pair[1].r)) < 3, d.toFixed(1));
    const rel = Math.hypot(pair[0].vx - pair[1].vx, pair[0].vy - pair[1].vy);
    check('成键后相对速度很小（不乱窜）', rel < 25, rel.toFixed(1));
  }
  S.clearWorld();
}

// ── 21. 微粒外观 / 核反应 / 染色 ─────────────────────────────────────────
console.log('\n[21] 微粒外观与核反应');
{
  // 微粒用的是自己的颜色和半径（不再是灰色默认球）
  check('电子外观带颜色', S.appearanceOf('e').c === S.PARTICLES.e.c, S.appearanceOf('e').c);
  check('电子半径与碰撞半径一致', S.appearanceOf('e').r === S.PARTICLES.e.r, S.appearanceOf('e').r);
  check('中子外观带颜色', S.appearanceOf('n').c === S.PARTICLES.n.c, S.appearanceOf('n').c);

  // p + n 碰撞 → ²H
  S.clearWorld();
  const pp = S.spawnParticle('p', 300, 300);
  const nn2 = S.spawnParticle('n', 340, 300);
  nn2.x = pp.x + 5; nn2.y = pp.y;
  S.nuclearReactions();
  const deut = st.atoms.find(a => a.kind === 'atom');
  check('p + n 合成氘核', !!deut && deut.el === 'H' && deut.n === 1, deut && (deut.el + '/' + deut.n));
  check('聚变后微粒消失', !st.atoms.some(a => a.kind === 'p' || a.kind === 'n'));

  // 粒子碰到原子 → 自动俘获（改核素）
  S.clearWorld();
  const target = S.spawnAtom('H', 300, 300, { n: 0 });
  const pr2 = S.spawnParticle('p', 340, 300);
  pr2.x = target.x + 12; pr2.y = target.y;
  S.nuclearReactions();
  check('质子碰到原子 → 变 He', target.z === 2 && target.el === 'He', target.z + '/' + target.el);
  check('被俘获的质子已移除', !st.atoms.some(a => a.kind === 'p'));

  // 原子换元素后，键长跟着更新（碰撞体积一致）
  S.clearWorld();
  const b1 = S.spawnAtom('H', 300, 220);
  const b2 = S.spawnAtom('H', 360, 220);
  b2.x = b1.x + 28; b2.y = b1.y;      // 正好贴在一起、且没有相对速度 → 会成键
  for (let i = 0; i < 6; i++) tick();
  const bond = st.bonds[0];
  check('两个氢成键', !!bond);
  if (bond) {
    check('初键长 = r1 + r2', Math.abs(bond.len - (b1.r + b2.r)) < 0.01, bond.len);
    b1.z = 2; S.refreshAtom(b1);
    check('换元素后键长刷新', Math.abs(bond.len - (b1.r + b2.r)) < 0.01, bond.len);
  }

  // 周期表：亮着的格子用元素色染色
  S.openPT();
  const cellC = byId.ptGrid.children.filter(c => c.dataset && c.dataset.sym === 'C')[0];
  check('周期表格子按元素染色', !!cellC && String(cellC.style.background).indexOf('linear-gradient') === 0,
    cellC && cellC.style.background);

  S.closePT();
  S.clearWorld();
}

// ── 22. 微粒选中模式 / 碱金属 ────────────────────────────────────────────
console.log('\n[22] 微粒选中模式 / 碱金属');
{
  const pbtn = byId.particles.children.filter(c => c.dataset && c.dataset.p === 'e')[0];
  check('找到电子按钮', !!pbtn);
  const n0 = st.atoms.length;
  pbtn.dispatch('click', {});
  check('单击粒子按钮只选中', st.atoms.length === n0 && st.selected === 'e', st.selected);

  tick();
  const before = st.atoms.length;
  canvas.dispatch('pointerdown', { clientX: 250, clientY: 260, pointerId: 9, preventDefault() {} });
  check('画布点击投放选中的粒子', st.atoms.length === before + 1, st.atoms.length);
  const last = st.atoms[st.atoms.length - 1];
  check('投放出来的是电子', !!last && last.kind === 'e', last && last.kind);

  const b2 = st.atoms.length;
  pbtn.dispatch('dblclick', {});
  check('双击粒子按钮直接投放', st.atoms.length === b2 + 1, st.atoms.length);

  check('碱金属已安装', ['Li', 'K', 'Rb', 'Cs', 'Fr'].every(s => S.spawnableEls().indexOf(s) >= 0),
    S.spawnableEls().join(','));
  check('K 原子序数 19', S.zOfSym('K') === 19, S.zOfSym('K'));

  S.clearVessel();
  st.cond = { heat:false, highTemp:false, ignite:false, pressure:false, electric:false, catalyst:false };
  S.addToVessel('K', 2);
  S.addToVessel('H2O', 2);
  S.react();
  check('2K + 2H₂O → 2KOH + H₂', has(st.contents, 'KOH', 2) && has(st.contents, 'H2', 1), JSON.stringify(st.contents));

  S.clearVessel();
  S.addToVessel('K', 2);
  S.addToVessel('Cl2', 1);
  st.cond.ignite = true;
  S.react();
  check('2K + Cl₂ 点燃 → 2KCl', has(st.contents, 'KCl', 2), JSON.stringify(st.contents));
  st.cond.ignite = false;

  S.clearVessel();
  S.addToVessel('K2O', 1);
  S.addToVessel('H2O', 1);
  S.react();
  check('K₂O + H₂O → 2KOH', has(st.contents, 'KOH', 2), JSON.stringify(st.contents));

  S.clearVessel();
  S.addToVessel('KOH', 1);
  S.addToVessel('HCl', 1);
  S.react();
  check('KOH + HCl → KCl + H₂O', has(st.contents, 'KCl') && has(st.contents, 'H2O'), JSON.stringify(st.contents));

  S.clearVessel();
  S.clearWorld();
}

// ── 23. 水的显示 / 0 族模组 ──────────────────────────────────────────────
console.log('\n[23] 水的显示 / 0 族');
{
  check('水显示为 H₂O', S.pretty('H2O') === 'H₂O', S.pretty('H2O'));

  // 走一次复分解生成水，确认不会被 H⁺+OH⁻ 组合成 HOH
  S.clearVessel();
  st.cond = { heat:false, highTemp:false, ignite:false, pressure:false, electric:false, catalyst:false };
  S.addToVessel('CaH2O2', 1);
  S.addToVessel('HCl', 2);
  S.react();
  check('复分解出水的反应', has(st.contents, 'H2O', 2), JSON.stringify(st.contents));
  check('复分解后水仍显示 H₂O', S.pretty('H2O') === 'H₂O', S.pretty('H2O'));

  check('0 族元素已安装', ['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn'].every(s => S.spawnableEls().indexOf(s) >= 0),
    S.spawnableEls().join(','));
  check('氖用放电红光', S.ELEMENTS.Ne.c === '#ff6a4d', S.ELEMENTS.Ne.c);
  check('氙用放电蓝紫', S.ELEMENTS.Xe.c === '#7286ff', S.ELEMENTS.Xe.c);
  check('0 族价电子为 0', S.ELEMENTS.He.v === 0 && S.ELEMENTS.Xe.v === 0, S.ELEMENTS.He.v);

  // 成不了化学键
  S.clearWorld();
  const he1 = S.spawnAtom('He', 300, 300);
  const he2 = S.spawnAtom('He', 360, 300);
  he2.x = he1.x + he1.r + he2.r;
  for (let i = 0; i < 8; i++) tick();
  check('稀有气体之间不成键', st.bonds.length === 0, st.bonds.length);

  // 「极端」条件：Xe / Kr 与氟
  S.clearVessel();
  st.cond = { heat:false, highTemp:false, extreme:true, ignite:false, pressure:false, electric:false, catalyst:false };
  S.addToVessel('Xe', 1);
  S.addToVessel('F2', 1);
  S.react();
  check('Xe + F₂ 极端 → XeF₂', has(st.contents, 'XeF2', 1), JSON.stringify(st.contents));

  S.clearVessel();
  S.addToVessel('Xe', 1);
  S.addToVessel('F2', 2);
  S.react();
  check('Xe + 2F₂ 极端 → XeF₄', has(st.contents, 'XeF4', 1), JSON.stringify(st.contents));

  S.clearVessel();
  S.addToVessel('Kr', 1);
  S.addToVessel('F2', 1);
  S.react();
  check('Kr + F₂ 极端 → KrF₂', has(st.contents, 'KrF2', 1), JSON.stringify(st.contents));

  // 只有高温不再满足稀有气体反应
  st.cond = { heat:false, highTemp:true, extreme:false, ignite:false, pressure:false, electric:false, catalyst:false };
  S.clearVessel();
  S.addToVessel('Xe', 1);
  S.addToVessel('F2', 1);
  S.react();
  check('只开高温不会生成 XeF₂', !has(st.contents, 'XeF2') && has(st.contents, 'Xe'), JSON.stringify(st.contents));

  // 极端隐含 加热/高温/高压
  st.cond = { heat:false, highTemp:false, extreme:true, ignite:false, pressure:false, electric:false, catalyst:false };
  check('极端满足高温要求', S.condsMet(['highTemp']) === true);
  check('极端满足高压要求', S.condsMet(['pressure']) === true);
  check('极端下常温反应不触发', S.condsMet([]) === false);
  st.cond = { heat:false, highTemp:false, extreme:false, ignite:false, pressure:false, electric:false, catalyst:false };

  // 氡会 α 衰变
  check('氡登记了 α 衰变', !!S.DECAY['86-136'], JSON.stringify(S.DECAY['86-136']));

  S.clearVessel();
  S.clearWorld();
}

// ── 24. 手机 / 窄屏布局 ─────────────────────────────────────────────────
console.log('\n[24] 手机布局');
{
  const w0 = canvas.clientWidth, h0 = canvas.clientHeight;
  canvas.clientWidth = 390;
  canvas.clientHeight = 780;
  S.layout();
  check('窄屏切换到底部抽屉', S.MOBILE === true && document.body.classList.contains('mobile-layout'),
    String(S.MOBILE) + '/' + document.body.classList.contains('mobile-layout'));
  check('世界高度给面板让位', S.world.h < 780 && S.world.h >= 220, S.world.h);
  check('世界占满宽度', S.world.w === 390, S.world.w);

  st.panelCollapsed = true;
  S.layout();
  check('面板收起后世界更高', S.world.h > 700, S.world.h);
  st.panelCollapsed = false;
  S.layout();

  canvas.clientWidth = w0;
  canvas.clientHeight = h0;
  S.layout();
  check('恢复桌面布局', S.MOBILE === false && !document.body.classList.contains('mobile-layout')
    && S.world.w === w0 - 332, S.world.w);
}

// ── 25. 卤素模组加入鿬（Ts）──────────────────────────────────────────────
console.log('\n[25] 鿬（Tennessine）');
{
  check('鿬已安装', S.spawnableEls().indexOf('Ts') >= 0, S.spawnableEls().join(','));
  check('Ts 原子序数 117', S.zOfSym('Ts') === 117, S.zOfSym('Ts'));
  check('鿬有中文名', S.ELEMENTS.Ts.n === '鿬', S.ELEMENTS.Ts && S.ELEMENTS.Ts.n);
  check('鿬价电子 1', S.ELEMENTS.Ts.v === 1, S.ELEMENTS.Ts.v);

  S.clearVessel();
  st.cond = { heat:false, highTemp:false, extreme:true, ignite:false, pressure:false, electric:false, catalyst:false };
  S.addToVessel('H2', 1);
  S.addToVessel('Ts2', 1);
  S.react();
  check('H₂ + Ts₂ 极端 → 2HTs', has(st.contents, 'HTs', 2), JSON.stringify(st.contents));

  S.clearVessel();
  S.addToVessel('Na', 2);
  S.addToVessel('Ts2', 1);
  S.react();
  check('2Na + Ts₂ 极端 → 2NaTs', has(st.contents, 'NaTs', 2), JSON.stringify(st.contents));

  S.clearVessel();
  st.cond = { heat:false, highTemp:false, extreme:false, ignite:false, pressure:false, electric:false, catalyst:false };
  S.addToVessel('F2', 1);
  S.addToVessel('NaTs', 2);
  S.react();
  check('F₂ 置换出 Ts₂', has(st.contents, 'Ts2') && has(st.contents, 'NaF', 2), JSON.stringify(st.contents));

  check('²⁹⁴Ts 登记为 α 衰变', !!S.DECAY['117-177'], JSON.stringify(S.DECAY['117-177']));

  S.clearVessel();
  S.clearWorld();
}

// ── 26. 冻结不衰变 / 化合物形状 ──────────────────────────────────────────
console.log('\n[26] 冻结不衰变 / 化合物形状');
{
  S.clearWorld();
  const c14 = S.spawnAtom('C', 300, 300, { n: 8 });
  S.setFrozen(true);
  S.updateDecay(1000);
  check('冻结时不会衰变', c14.z === 6, c14.z);
  S.setFrozen(false);
  S.updateDecay(1000);
  check('解冻后恢复衰变', c14.z === 7, c14.z);

  // 氟化氙：只该有 Xe–F 两根键，没有 F–F
  S.clearWorld();
  const xef2 = S.spawnMolecule('XeF2', 300, 300);
  const xefBonds = st.bonds.slice();
  check('XeF₂ 生成 3 个原子', xef2.length === 3, xef2.length);
  check('XeF₂ 恰好两根键', xefBonds.length === 2, xefBonds.length);
  check('XeF₂ 两根键都连在 Xe 上',
    xefBonds.every(bd => bd.a.el === 'Xe' || bd.b.el === 'Xe'), JSON.stringify(st.bonds.map(bd => bd.a.el + '-' + bd.b.el)));
  check('XeF₂ 没有 F–F 键', !xefBonds.some(bd => bd.a.el === 'F' && bd.b.el === 'F'));

  // 水：O–H 两根，没有 H–H
  S.clearWorld();
  S.spawnMolecule('H2O', 300, 300);
  const h2oBonds = st.bonds.slice();
  check('H₂O 恰好两根键', h2oBonds.length === 2, h2oBonds.length);
  check('H₂O 没有 H–H 键', !h2oBonds.some(bd => bd.a.el === 'H' && bd.b.el === 'H'),
    JSON.stringify(h2oBonds.map(bd => bd.a.el + '-' + bd.b.el)));

  S.clearWorld();
}

// ── 27. 光子特效 / 拆键价电子封顶 ────────────────────────────────────────
console.log('\n[27] 光子 / 拆键');
{
  check('光子不在可投放微粒表里', Object.keys(S.PARTICLES).length === 4 && !S.PARTICLES.gamma,
    Object.keys(S.PARTICLES).join(','));

  S.clearWorld();
  S.setFrozen(false);
  const ee = S.spawnParticle('e', 400, 300);
  const ep = S.spawnParticle('ep', 500, 300);
  ep.x = ee.x + 3; ep.y = ee.y;
  S.annihilateCheck();
  check('湮灭放出 2 个光子', st.photons.length === 2, st.photons.length);

  const before = { x: st.photons[0].x, y: st.photons[0].y };
  S.updatePhotons(0.05);
  check('光子会向外飞', Math.hypot(st.photons[0].x - before.x, st.photons[0].y - before.y) > 10,
    Math.round(Math.hypot(st.photons[0].x - before.x, st.photons[0].y - before.y)));
  check('光子不占用物理原子', st.atoms.length === 0, st.atoms.length);

  st.photons.forEach(p => { p.x = -500; p.y = -500; });
  S.updatePhotons(0.016);
  check('飞出地图外就消失', st.photons.length === 0, st.photons.length);

  S.spawnPhotons(200, 200, 2);
  S.clearWorld();
  check('清屏会清掉光子', st.photons.length === 0, st.photons.length);

  // 拆键后自由价不超过元素自身价电子：Xe 拆完不该冒出小点
  S.clearWorld();
  const made = S.spawnMolecule('XeF2', 400, 300);
  const xe = made.find(a => a.el === 'Xe');
  canvas.dispatch('dblclick', { clientX: xe.x, clientY: xe.y });
  check('XeF₂ 被双击拆开', st.bonds.length === 0, st.bonds.length);
  check('Xe 拆开后自由价仍为 0', xe.free === 0, xe.free);
  check('F 拆开后自由价回到 1', made.filter(a => a.el === 'F').every(a => a.free === 1),
    made.filter(a => a.el === 'F').map(a => a.free).join(','));

  S.clearWorld();
}

// ── 28. 本地存档 / 导出导入 ──────────────────────────────────────────────
console.log('\n[28] 本地存档');
{
  // 先造点数据：命名 + 自定义反应 + 元素默认同位素
  S.nameSubstance('Xe', '存档测试气体');
  const ruleRes = S.createCustomRule('C + H2', 'CH2', ['catalyst'], true);
  check('自定义反应写入成功', ruleRes.ok, ruleRes.error);
  st.defaultN.C = 7;
  S.persist();

  const raw = JSON.parse(store.get('chem-sandbox-v1') || '{}');
  check('存档带版本号与时间', raw.app === 'chem-balls-sandbox' && raw.version >= 2 && !!raw.savedAt,
    raw.app + '/' + raw.version);
  check('存档包含命名', raw.names && raw.names.Xe === '存档测试气体', JSON.stringify(raw.names && raw.names.Xe));
  check('存档包含自定义反应', Array.isArray(raw.customRules) && raw.customRules.length === 1, raw.customRules && raw.customRules.length);
  check('存档包含默认同位素', raw.defaultN && raw.defaultN.C === 7, JSON.stringify(raw.defaultN && raw.defaultN.C));
  check('存档包含物质库与设置', Array.isArray(raw.library) && raw.settings && raw.settings.metathesis === true);

  const dump = S.exportSaveData();
  check('导出数据可序列化', typeof JSON.stringify(dump) === 'string' && dump.customRules.length === 1);

  // 清掉内存里的数据，再用导出的存档恢复
  st.names = {};
  st.customRules = [];
  st.defaultN = {};
  const res = S.applySaveData(dump);
  check('导入返回成功', res.ok === true, JSON.stringify(res));
  check('导入恢复命名', S.nameOf('Xe') === '存档测试气体', S.nameOf('Xe'));
  check('导入恢复自定义反应', st.customRules.length === 1, st.customRules.length);
  check('导入恢复默认同位素', st.defaultN.C === 7, st.defaultN.C);

  check('空数据返回失败', S.applySaveData(null).ok === false);

  // 清空存档
  S.resetSave();
  check('清空后自定义反应归零', st.customRules.length === 0, st.customRules.length);
  check('清空后命名归零', Object.keys(st.names).length === 0, Object.keys(st.names).length);
  check('清空后存档已删除', !store.has('chem-sandbox-v1'));
  st.defaultN.C = 6;
}

console.log('\n' + (failures ? '❌ ' + failures + ' 项失败' : '✅ 全部通过'));
process.exit(failures ? 1 : 0);