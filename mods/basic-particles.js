/* ═══════════════════════════════════════════════════════════════
   前置模组：基本微粒（电子 / 质子 / 中子 / 反电子）+ 核素与衰变
   —— 为后续的「放射性模组」「离子化合物模组」打底。

   提供：
     particles  基本微粒的外观与电荷
     nuclides   各元素的核素表（中子数 → 名称 / 是否衰变）
                decay.mode: 'beta-' | 'beta+' | 'alpha'
                decay.halfLife: 游戏内的半衰期（秒）

   玩法：
     · 面板「基本微粒」点一个就能投放到世界里
     · 把 质子/中子 拖到原子上 → 该原子直接变成新核素（不是化学键）
     · 把 电子 拖到原子上 → 电荷 -1；把 反电子 拖到原子上 → 湮灭一个电子，电荷 +1
     · 电子和反电子在空中碰到会湮灭（变成两个光子）
     · 不稳定核素会自己衰变；自由中子也会衰变成 质子 + 电子
     · 右键原子 → 原子设置：改质子 / 中子数、选同位素
     · 周期表右侧信息卡右下角 ⚙ → 设置该元素的默认同位素

   想卸载：删掉 index.html 里的
       <script src="mods/basic-particles.js"></script>
   这一行即可；也可以在「设置 → 模组」里关掉它（关掉后粒子按钮消失、衰变停止）。
   ═══════════════════════════════════════════════════════════════ */
(function () {
  if (typeof window === 'undefined' || !window.registerChemMod) return;

  window.registerChemMod({
    id: 'basic-particles',
    name: '基本微粒 · 核素与衰变',

    particles: {
      e:  { label: 'e⁻', n: '电子',  c: '#4da3ff', e: '#1d5bb0', ink: '#eaf5ff', r: 9,  q: -1 },
      p:  { label: 'p⁺', n: '质子',  c: '#ff6b6b', e: '#a02a2a', ink: '#fff0f0', r: 9,  q: 1 },
      n:  { label: 'n⁰', n: '中子',  c: '#9aa7b8', e: '#4f5a6a', ink: '#111820', r: 10, q: 0 },
      ep: { label: 'e⁺', n: '反电子', c: '#ff9edb', e: '#a03a7a', ink: '#fff0fa', r: 9,  q: 1 },
    },

    nuclides: {
      H:  [{ n: 0, name: '¹H' }, { n: 1, name: '²H 氘' },
           { n: 2, name: '³H 氚', decay: { mode: 'beta-', halfLife: 12 } }],
      He: [{ n: 1, name: '³He' }, { n: 2, name: '⁴He' },
           { n: 4, name: '⁶He', decay: { mode: 'beta-', halfLife: 8 } }],
      C:  [{ n: 6, name: '¹²C' }, { n: 7, name: '¹³C' },
           { n: 8, name: '¹⁴C', decay: { mode: 'beta-', halfLife: 30 } }],
      N:  [{ n: 7, name: '¹⁴N' }, { n: 8, name: '¹⁵N' }],
      O:  [{ n: 8, name: '¹⁶O' }, { n: 9, name: '¹⁷O' }, { n: 10, name: '¹⁸O' }],
      F:  [{ n: 10, name: '¹⁹F' }],
      Na: [{ n: 12, name: '²³Na' },
           { n: 13, name: '²⁴Na', decay: { mode: 'beta-', halfLife: 10 } },
           { n: 11, name: '²²Na', decay: { mode: 'beta+', halfLife: 16 } }],
      Mg: [{ n: 12, name: '²⁴Mg' }, { n: 13, name: '²⁵Mg' }],
      Al: [{ n: 14, name: '²⁷Al' }],
      S:  [{ n: 16, name: '³²S' }, { n: 18, name: '³⁴S' }],
      Cl: [{ n: 18, name: '³⁵Cl' }, { n: 20, name: '³⁷Cl' }],
      Ca: [{ n: 20, name: '⁴⁰Ca' }, { n: 24, name: '⁴⁴Ca' }],
      Fe: [{ n: 30, name: '⁵⁶Fe' }, { n: 28, name: '⁵⁴Fe' }],
      Br: [{ n: 44, name: '⁷⁹Br' },
           { n: 45, name: '⁸⁰Br', decay: { mode: 'beta-', halfLife: 10 } }],
      I:  [{ n: 74, name: '¹²⁷I' },
           { n: 78, name: '¹³¹I', decay: { mode: 'beta-', halfLife: 20 } }],
      At: [{ n: 125, name: '²¹⁰At', decay: { mode: 'alpha', halfLife: 9 } }],
      K:  [{ n: 20, name: '³⁹K' },
           { n: 22, name: '⁴¹K', decay: { mode: 'beta-', halfLife: 25 } }],
      U:  [{ n: 146, name: '²³⁸U', decay: { mode: 'alpha', halfLife: 40 } }],
    },
  });
})();
