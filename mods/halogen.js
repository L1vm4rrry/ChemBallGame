/* ═══════════════════════════════════════════════════════════════
   示例模组：卤素（F 氟 / Br 溴 / I 碘 / At 砹 / Ts 鿬）
   —— 演示一个模组能加什么：元素、物质名、离子、反应式。

   Ts（Tennessine，117 号，中文「鿬」）是人工合成的超重卤素，
   只有极少量、寿命以秒计，所以这里的反应都标成「极端」，
   全部是**预测**的化学行为，方便玩超重元素。

   想卸载：删掉 index.html 里
       <script src="mods/halogen.js"></script>
   这一行即可；也可以在「设置 → 模组」里关掉它。
   ═══════════════════════════════════════════════════════════════ */
(function () {
  if (typeof window === 'undefined' || !window.registerChemMod) return;

  window.registerChemMod({
    id: 'halogen',
    name: '卤素 · F / Br / I / At / Ts',

    elements: {
      F:  { n: '氟', c: '#8ef07a', e: '#4a9c3c', ink: '#0d2206', r: 18, v: 1 },
      Br: { n: '溴', c: '#b6533a', e: '#7a2f1d', ink: '#fff1ea', r: 22, v: 1 },
      I:  { n: '碘', c: '#a15be0', e: '#6d2f9e', ink: '#f6ecff', r: 23, v: 1 },
      At: { n: '砹', c: '#8a6f6a', e: '#5a4642', ink: '#ffffff', r: 26, v: 1 },
      Ts: { n: '鿬', c: '#6d5b9c', e: '#3d2f5e', ink: '#f4efff', r: 29, v: 1 },
    },

    substances: {
      F2: '氟', Br2: '溴', I2: '碘',
      HF: '氟化氢', HBr: '溴化氢', HI: '碘化氢',
      NaF: '氟化钠', NaBr: '溴化钠', NaI: '碘化钠',
      CaF2: '氟化钙', CaBr2: '溴化钙', CaI2: '碘化钙',
      HTs: '鿬化氢', NaTs: '鿬化钠', CaTs2: '鿬化钙',
    },

    /* 补充复分解通式能识别的离子 */
    ions: {
      anions: [
        { f: 'F',  q: -1, sym: 'F' },
        { f: 'Br', q: -1, sym: 'Br' },
        { f: 'I',  q: -1, sym: 'I' },
        { f: 'Ts', q: -1, sym: 'Ts' },
      ],
    },

    /* 核素：²⁹⁴Ts 是已知的 α 放射性同位素，游戏里半衰期 6 秒 */
    nuclides: {
      Ts: [{ n: 177, name: '²⁹⁴Ts', decay: { mode: 'alpha', halfLife: 6 } }],
    },

    rules: [
      /* 氟：最活泼，室温下与氢气就会剧烈化合 */
      { reac: { H2: 1, F2: 1 }, prod: { HF: 2 }, cond: [],
        eq: 'H₂ + F₂ --> 2HF（常温就剧烈化合）' },
      { reac: { Na: 2, F2: 1 }, prod: { NaF: 2 }, cond: [],
        eq: '2Na + F₂ --> 2NaF' },
      { reac: { Ca: 1, F2: 1 }, prod: { CaF2: 1 }, cond: [],
        eq: 'Ca + F₂ --> CaF₂' },
      { reac: { F2: 1, NaBr: 2 }, prod: { NaF: 2, Br2: 1 }, cond: [],
        eq: 'F₂ + 2NaBr --> 2NaF + Br₂（置换，氟最活泼）' },
      { reac: { F2: 1, NaI: 2 }, prod: { NaF: 2, I2: 1 }, cond: [],
        eq: 'F₂ + 2NaI --> 2NaF + I₂（置换）' },
      { reac: { F2: 1, NaTs: 2 }, prod: { NaF: 2, Ts2: 1 }, cond: [],
        eq: 'F₂ + 2NaTs --> 2NaF + Ts₂（置换，氟把鿬也挤出来）' },

      /* 溴 / 碘 */
      { reac: { H2: 1, Br2: 1 }, prod: { HBr: 2 }, cond: ['heat'],
        eq: 'H₂ + Br₂ --加热--> 2HBr' },
      { reac: { H2: 1, I2: 1 },  prod: { HI: 2 },  cond: ['heat'],
        eq: 'H₂ + I₂ --加热--> 2HI' },
      { reac: { Na: 2, Br2: 1 }, prod: { NaBr: 2 }, cond: ['ignite'],
        eq: '2Na + Br₂ --点燃--> 2NaBr' },
      { reac: { Na: 2, I2: 1 },  prod: { NaI: 2 },  cond: ['ignite'],
        eq: '2Na + I₂ --点燃--> 2NaI' },
      { reac: { Ca: 1, Br2: 1 }, prod: { CaBr2: 1 }, cond: ['ignite'],
        eq: 'Ca + Br₂ --点燃--> CaBr₂' },
      { reac: { Ca: 1, I2: 1 },  prod: { CaI2: 1 },  cond: ['ignite'],
        eq: 'Ca + I₂ --点燃--> CaI₂' },
      { reac: { Cl2: 1, NaBr: 2 }, prod: { NaCl: 2, Br2: 1 }, cond: [],
        eq: 'Cl₂ + 2NaBr --> 2NaCl + Br₂（置换，氯比溴活泼）' },
      { reac: { Br2: 1, NaI: 2 },  prod: { NaBr: 2, I2: 1 },  cond: [],
        eq: 'Br₂ + 2NaI --> 2NaBr + I₂（置换，溴比碘活泼）' },
      { reac: { HF: 1, NaOH: 1 }, prod: { NaF: 1, H2O: 1 }, cond: [],
        eq: 'HF + NaOH --> NaF + H₂O' },
      { reac: { HBr: 1, NaOH: 1 }, prod: { NaBr: 1, H2O: 1 }, cond: [],
        eq: 'HBr + NaOH --> NaBr + H₂O' },
      { reac: { HI: 1, NaOH: 1 },  prod: { NaI: 1, H2O: 1 },  cond: [],
        eq: 'HI + NaOH --> NaI + H₂O' },

      /* 鿬：超重卤素，只能人工合成，反应条件按「极端」处理（预测反应） */
      { reac: { H2: 1, Ts2: 1 }, prod: { HTs: 2 }, cond: ['extreme'],
        eq: 'H₂ + Ts₂ --极端--> 2HTs（预测）' },
      { reac: { Na: 2, Ts2: 1 }, prod: { NaTs: 2 }, cond: ['extreme'],
        eq: '2Na + Ts₂ --极端--> 2NaTs（预测）' },
      { reac: { Ca: 1, Ts2: 1 }, prod: { CaTs2: 1 }, cond: ['extreme'],
        eq: 'Ca + Ts₂ --极端--> CaTs₂（预测）' },
    ],
  });
})();
