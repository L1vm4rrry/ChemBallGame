/* ═══════════════════════════════════════════════════════════════
   模组：0 族（稀有气体）He 氦 / Ne 氖 / Ar 氩 / Kr 氪 / Xe 氙 / Rn 氡
   —— 元素颜色直接取放电管的辉光色（通电发光的样子）。
      稀有气体基本不参与化学反应（价电子 0，成不了化学键），
      但重的几个（Kr、Xe）在高温高压下能和氟反应，生成氟化物。

   想卸载：删掉 index.html 里的
       <script src="mods/noble-gases.js"></script>
   这一行即可；也可以在「设置 → 模组」里关掉它。
   ═══════════════════════════════════════════════════════════════ */
(function () {
  if (typeof window === 'undefined' || !window.registerChemMod) return;

  window.registerChemMod({
    id: 'noble-gases',
    name: '0 族 · He / Ne / Ar / Kr / Xe / Rn',

    /* 颜色 = 放电管里通电发光的颜色 */
    elements: {
      He: { n: '氦', c: '#ffc27a', e: '#a8702f', ink: '#2a1a08', r: 16, v: 0 },  // 橙黄
      Ne: { n: '氖', c: '#ff6a4d', e: '#a02c18', ink: '#fff4f0', r: 18, v: 0 },  // 橙红
      Ar: { n: '氩', c: '#b07bff', e: '#5f32a8', ink: '#f6f0ff', r: 22, v: 0 },  // 紫
      Kr: { n: '氪', c: '#e6f0ff', e: '#8fa6c4', ink: '#0d1626', r: 24, v: 0 },  // 白蓝
      Xe: { n: '氙', c: '#7286ff', e: '#2f3fb8', ink: '#f2f4ff', r: 26, v: 0 },  // 蓝紫
      Rn: { n: '氡', c: '#d16aff', e: '#7a2ab0', ink: '#fff0ff', r: 27, v: 0 },  // 紫红
    },

    substances: {
      XeF2: '二氟化氙', XeF4: '四氟化氙', KrF2: '二氟化氪',
    },

    nuclides: {
      He: [{ n: 1, name: '³He' }, { n: 2, name: '⁴He' }],
      Ne: [{ n: 10, name: '²⁰Ne' }, { n: 12, name: '²²Ne' }],
      Ar: [{ n: 18, name: '³⁶Ar' }, { n: 22, name: '⁴⁰Ar' },
           { n: 21, name: '³⁹Ar', decay: { mode: 'beta-', halfLife: 30 } }],
      Kr: [{ n: 48, name: '⁸⁴Kr' },
           { n: 49, name: '⁸⁵Kr', decay: { mode: 'beta-', halfLife: 25 } }],
      Xe: [{ n: 75, name: '¹²⁹Xe' },
           { n: 77, name: '¹³¹Xe', decay: { mode: 'beta-', halfLife: 20 } }],
      Rn: [{ n: 136, name: '²²²Rn', decay: { mode: 'alpha', halfLife: 15 } }],
    },

    rules: [
      /* 稀有气体本身不反应；只有 Kr / Xe 在「极端」条件下才被氟攻破 */
      { reac: { Xe: 1, F2: 1 }, prod: { XeF2: 1 }, cond: ['extreme'],
        eq: 'Xe + F₂ --极端--> XeF₂' },
      { reac: { Xe: 1, F2: 2 }, prod: { XeF4: 1 }, cond: ['extreme'],
        eq: 'Xe + 2F₂ --极端--> XeF₄' },
      { reac: { Kr: 1, F2: 1 }, prod: { KrF2: 1 }, cond: ['extreme'],
        eq: 'Kr + F₂ --极端--> KrF₂' },
    ],
  });
})();
