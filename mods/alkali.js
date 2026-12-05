/* ═══════════════════════════════════════════════════════════════
   模组：碱金属（Li 锂 / K 钾 / Rb 铷 / Cs 铯 / Fr 钫）
   —— 与水剧烈反应、与氧气、盐酸、氯气反应；还给复分解通式
      补上了这一族的阳离子。

   想卸载：删掉 index.html 里的
       <script src="mods/alkali.js"></script>
   这一行即可；也可以在「设置 → 模组」里关掉它。
   ═══════════════════════════════════════════════════════════════ */
(function () {
  if (typeof window === 'undefined' || !window.registerChemMod) return;

  window.registerChemMod({
    id: 'alkali',
    name: '碱金属 · Li / K / Rb / Cs / Fr',

    elements: {
      Li: { n: '锂', c: '#cc80ff', e: '#7d43b0', ink: '#ffffff', r: 21, v: 1 },
      K:  { n: '钾', c: '#8f40d4', e: '#5a1f8f', ink: '#f3eaff', r: 26, v: 1 },
      Rb: { n: '铷', c: '#702eb0', e: '#43116f', ink: '#f3eaff', r: 27, v: 1 },
      Cs: { n: '铯', c: '#5a1893', e: '#2f0055', ink: '#f3eaff', r: 28, v: 1 },
      Fr: { n: '钫', c: '#c0397a', e: '#6d0f3c', ink: '#fff0f6', r: 29, v: 1 },
    },

    substances: {
      Li2O: '氧化锂', LiOH: '氢氧化锂', LiCl: '氯化锂',
      K2O: '氧化钾', K2O2: '过氧化钾', KOH: '氢氧化钾', KCl: '氯化钾', K2CO3: '碳酸钾',
      Rb2O: '氧化铷', RbOH: '氢氧化铷', RbCl: '氯化铷',
      Cs2O: '氧化铯', CsOH: '氢氧化铯', CsCl: '氯化铯',
      Fr2O: '氧化钫', FrOH: '氢氧化钫', FrCl: '氯化钫',
    },

    /* 复分解通式用的阳离子 */
    ions: {
      cations: [
        { f: 'Li', q: 1, sym: 'Li' },
        { f: 'K',  q: 1, sym: 'K' },
        { f: 'Rb', q: 1, sym: 'Rb' },
        { f: 'Cs', q: 1, sym: 'Cs' },
        { f: 'Fr', q: 1, sym: 'Fr' },
      ],
    },

    /* 核素：天然 K-40 / Rb-87 都是放射性的 */
    nuclides: {
      Li: [{ n: 3, name: '⁶Li' }, { n: 4, name: '⁷Li' }],
      K:  [{ n: 20, name: '³⁹K' },
           { n: 22, name: '⁴¹K', decay: { mode: 'beta-', halfLife: 25 } }],
      Rb: [{ n: 48, name: '⁸⁵Rb' },
           { n: 50, name: '⁸⁷Rb', decay: { mode: 'beta-', halfLife: 40 } }],
      Cs: [{ n: 78, name: '¹³³Cs' },
           { n: 82, name: '¹³⁷Cs', decay: { mode: 'beta-', halfLife: 30 } }],
      Fr: [{ n: 136, name: '²²³Fr', decay: { mode: 'alpha', halfLife: 12 } }],
    },

    rules: [
      /* 与水（越往下越剧烈） */
      { reac: { Li: 2, H2O: 2 }, prod: { LiOH: 2, H2: 1 }, cond: [],
        eq: '2Li + 2H₂O --> 2LiOH + H₂↑' },
      { reac: { K: 2, H2O: 2 }, prod: { KOH: 2, H2: 1 }, cond: [],
        eq: '2K + 2H₂O --> 2KOH + H₂↑（比钠更剧烈）' },
      { reac: { Rb: 2, H2O: 2 }, prod: { RbOH: 2, H2: 1 }, cond: [],
        eq: '2Rb + 2H₂O --> 2RbOH + H₂↑' },
      { reac: { Cs: 2, H2O: 2 }, prod: { CsOH: 2, H2: 1 }, cond: [],
        eq: '2Cs + 2H₂O --> 2CsOH + H₂↑' },
      { reac: { Fr: 2, H2O: 2 }, prod: { FrOH: 2, H2: 1 }, cond: [],
        eq: '2Fr + 2H₂O --> 2FrOH + H₂↑' },

      /* 与氧气 */
      { reac: { Li: 4, O2: 1 }, prod: { Li2O: 2 }, cond: ['ignite'],
        eq: '4Li + O₂ --点燃--> 2Li₂O' },
      { reac: { K: 4, O2: 1 }, prod: { K2O: 2 }, cond: [],
        eq: '4K + O₂ --常温--> 2K₂O' },
      { reac: { K: 2, O2: 1 }, prod: { K2O2: 1 }, cond: ['heat'],
        eq: '2K + O₂ --加热--> K₂O₂' },
      { reac: { Rb: 4, O2: 1 }, prod: { Rb2O: 2 }, cond: [],
        eq: '4Rb + O₂ --> 2Rb₂O' },
      { reac: { Cs: 4, O2: 1 }, prod: { Cs2O: 2 }, cond: [],
        eq: '4Cs + O₂ --> 2Cs₂O' },
      { reac: { Fr: 4, O2: 1 }, prod: { Fr2O: 2 }, cond: [],
        eq: '4Fr + O₂ --> 2Fr₂O' },

      /* 氧化物 + 水 */
      { reac: { Li2O: 1, H2O: 1 }, prod: { LiOH: 2 }, cond: [],
        eq: 'Li₂O + H₂O --> 2LiOH' },
      { reac: { K2O: 1, H2O: 1 }, prod: { KOH: 2 }, cond: [],
        eq: 'K₂O + H₂O --> 2KOH' },
      { reac: { Rb2O: 1, H2O: 1 }, prod: { RbOH: 2 }, cond: [],
        eq: 'Rb₂O + H₂O --> 2RbOH' },
      { reac: { Cs2O: 1, H2O: 1 }, prod: { CsOH: 2 }, cond: [],
        eq: 'Cs₂O + H₂O --> 2CsOH' },

      /* 与盐酸 / 氯气 */
      { reac: { Li: 2, HCl: 2 }, prod: { LiCl: 2, H2: 1 }, cond: [],
        eq: '2Li + 2HCl --> 2LiCl + H₂↑' },
      { reac: { K: 2, HCl: 2 }, prod: { KCl: 2, H2: 1 }, cond: [],
        eq: '2K + 2HCl --> 2KCl + H₂↑' },
      { reac: { Rb: 2, HCl: 2 }, prod: { RbCl: 2, H2: 1 }, cond: [],
        eq: '2Rb + 2HCl --> 2RbCl + H₂↑' },
      { reac: { Cs: 2, HCl: 2 }, prod: { CsCl: 2, H2: 1 }, cond: [],
        eq: '2Cs + 2HCl --> 2CsCl + H₂↑' },
      { reac: { Li: 2, Cl2: 1 }, prod: { LiCl: 2 }, cond: ['ignite'],
        eq: '2Li + Cl₂ --点燃--> 2LiCl' },
      { reac: { K: 2, Cl2: 1 }, prod: { KCl: 2 }, cond: ['ignite'],
        eq: '2K + Cl₂ --点燃--> 2KCl' },
      { reac: { Rb: 2, Cl2: 1 }, prod: { RbCl: 2 }, cond: ['ignite'],
        eq: '2Rb + Cl₂ --点燃--> 2RbCl' },
      { reac: { Cs: 2, Cl2: 1 }, prod: { CsCl: 2 }, cond: ['ignite'],
        eq: '2Cs + Cl₂ --点燃--> 2CsCl' },

      /* 中和 / 吸收二氧化碳 */
      { reac: { KOH: 1, HCl: 1 }, prod: { KCl: 1, H2O: 1 }, cond: [],
        eq: 'KOH + HCl --> KCl + H₂O' },
      { reac: { KOH: 2, CO2: 1 }, prod: { K2CO3: 1, H2O: 1 }, cond: [],
        eq: '2KOH + CO₂ --> K₂CO₃ + H₂O' },
    ],
  });
})();
