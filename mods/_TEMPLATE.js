/* ═══════════════════════════════════════════════════════════════
   模组模板 —— 复制这个文件改名（例如 mods/my-mod.js），
   然后在 index.html 里加一行：
       <script src="mods/my-mod.js"></script>
   想卸载就删掉那行 <script>（或删掉文件），游戏会自动忽略。

   模组能提供：
     elements    新元素（球的外观 / 价电子数）
     substances  物质名（分子式 -> 中文名，会进物质库、参与命名显示）
     display     可选：带括号的显示写法（'CaH2O2': 'Ca(OH)₂'）
     ions        可选：给「复分解通式」补充离子（Br⁻、I⁻ …）
     rules       反应规则（reac / prod 的 key 是分子式，值是配平系数）

   分子式一律按「原子个数」写：H2O、Na2O2、CaH2O2（= Ca(OH)₂）、AlH3O3（= Al(OH)₃）。
   规则里的 eq 是给人看的字符串，用 --条件--> 分隔两侧即可，条件名：
     常温 / 加热 / 高温 / 点燃 / 高压 / 通电 / 催化
   ═══════════════════════════════════════════════════════════════ */
(function () {
  if (typeof window === 'undefined' || !window.registerChemMod) return;

  window.registerChemMod({
    id: 'my-mod',                       // 唯一 id（改模组后 id 别乱换，开关状态按 id 存）
    name: '我的模组',                    // 显示在「设置」里

    /* ── 元素：符号 -> 外观 ───────────────────── */
    elements: {
      // D:  { n:'氘', c:'#bfe6ff', e:'#6f9fc4', ink:'#10202c', r:17, v:1 },
    },

    /* ── 物质名（分子式 -> 名字）─────────────── */
    substances: {
      // HDO: '半重水',
    },

    /* ── 可选：括号写法 ──────────────────────── */
    display: {
      // CaH2O2: 'Ca(OH)₂',
    },

    /* ── 可选：复分解通式用的离子 ────────────── */
    ions: {
      // cations: [{ f: 'K', q: 1 }],          // K⁺
      // anions:  [{ f: 'Br', q: -1 }],        // Br⁻
    },

    /* ── 可选：基本微粒（需要 core 支持，一般只在「基本微粒」这类前置模组里写）── */
    particles: {
      // e:  { label:'e⁻', n:'电子',  c:'#4da3ff', e:'#1d5bb0', ink:'#eaf5ff', r:9, q:-1 },
    },

    /* ── 可选：核素表（中子数 → 名称 / 是否衰变）───────────────
       衰变 mode: 'beta-' | 'beta+' | 'alpha'；halfLife 是游戏内秒数 */
    nuclides: {
      // H: [{ n:0, name:'¹H' },
      //     { n:2, name:'³H 氚', decay: { mode:'beta-', halfLife:12 } }],
    },

    /* ── 反应规则 ────────────────────────────── */
    rules: [
      // { reac: { H2: 1, Br2: 1 }, prod: { HBr: 2 }, cond: ['heat'],
      //   eq: 'H₂ + Br₂ --加热--> 2HBr' },
    ],
  });
})();
