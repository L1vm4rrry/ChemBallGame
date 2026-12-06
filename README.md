# Chem Balls 沙盒 — 分子实验台

一个在浏览器里跑的中文化学沙盒：**拖原子、成分子、进反应容器、加条件看反应**，还能在元素周期表里查元素、往原子核里塞质子和中子、看放射性核素自己衰变。所有内容都是纯前端（HTML + Canvas + 原生 JS），**零依赖、无需构建**，直接打开就能玩。

| 桌面 | 手机 |
| --- | --- |
| ![桌面截图](preview.png) | ![手机截图](preview-mobile.png) |

- 在线试玩：`https://<你的用户名>.github.io/<仓库名>/`（部署后生效）
- 本机打开：双击 `index.html` 即可

---

## 功能一览

- **拖拽物理**：原子之间按价电子自动成键，成键后摆到正好一个键长并稳定下来；抛得太快会弹开
- **反应容器**：把分子拖进去，选条件（常温 / 加热 / 高温 / 极端 / 点燃 / 高压 / 通电 / 催化）点「反应」
- **72 条内置反应** + **自定义反应**（必须配平，支持 LaTeX 输入与排版）+ **复分解通式**（可开关）
- **完整元素周期表**（118 格）：亮着的元素可查相对原子质量 / 电子排布 / 价电子 / 周期族，格子按元素色染色；双击直接投放；未安装元素会提示装模组
- **基本微粒**：电子 / 质子 / 中子 / 反电子；拖到原子上改核素或电荷，粒子相撞会聚变，电子 + 反电子湮灭时放出**光子**（纯特效：无碰撞体积、可穿墙、飞出地图即消失）
- **核素与衰变**：β⁻ / β⁺ / α 衰变、自由中子衰变；右键原子可编辑质子/中子数、选同位素
- **模组系统**：元素、物质名、离子、反应、核素、微粒都能挂成模组，删掉 `<script>` 即卸载，设置里可逐个开关
- **物质库**：命名未收录物质、调化学式原子顺序、搜索、一键投放回世界
- **手机适配**：窄屏自动切成底部抽屉面板，可一键收起；触屏拖拽、按钮加大

---

## 玩法

1. **搭分子**：单击元素按钮选中 → 点画面投放（或双击按钮直接投）；把原子慢慢拖到一起自动成键，双击原子断键
2. **送进容器**：把分子拖进画布下方的「反应容器」
3. **加条件** → 点「⚗ 反应」：产物留在容器里可以连锁反应，也能点胶囊取出丢回世界
4. **命名与存储**：未命名物质显示橙色 `Na₂O₂ · 未命名`，点 ✎ 起名字；名字、物质库、自定义反应、设置都存进 `localStorage`

### 手机 / 触屏

- 窄屏（≤ 900px）自动切换成**底部抽屉**：上方是画布，下方是操作面板；点顶部「▲ 面板」可收起面板，玩的时候画布占满全屏
- 垃圾桶和冻结按钮始终浮在画布左下角，不会被面板挡住
- 周期表、物质库在手机上可滚动；所有按钮触屏尺寸 ≥ 40px

---

## 模组

模组就是一段浏览器脚本，放在 `mods/` 下，在 `index.html` 里加一行引入：

```html
<script src="mods/halogen.js"></script>
```

**删掉这一行（或删文件）就是卸载**；也能在「设置 → 模组」里逐个开关，开关状态会记住。

已有模组：

| 文件 | 内容 |
| --- | --- |
| `mods/halogen.js` | 卤素：F 氟 / Br 溴 / I 碘 / At 砹 / Ts 鿬，19 条反应 |
| `mods/basic-particles.js` | **前置模组**：电子/质子/中子/反电子 + 核素表 + 衰变 |
| `mods/alkali.js` | 碱金属：Li 锂 / K 钾 / Rb 铷 / Cs 铯 / Fr 钫，25 条反应 + 阳离子 |
| `mods/noble-gases.js` | 0 族：He/Ne/Ar/Kr/Xe/Rn（放电辉光色）+ 氙氟化物 |
| `mods/_TEMPLATE.js` | 模组模板，复制改名就能写自己的 |

一个模组能声明：

```js
window.registerChemMod({
  id: 'my-mod',
  name: '我的模组',
  elements:   { Br: { n:'溴', c:'#b6533a', e:'#7a2f1d', ink:'#fff1ea', r:22, v:1 } },
  substances: { HBr: '溴化氢', NaBr: '溴化钠' },
  display:    { CaBr2: 'CaBr₂' },
  ions:       { anions: [{ f:'Br', q:-1, sym:'Br' }] },
  particles:  { e: { label:'e⁻', n:'电子', c:'#4da3ff', e:'#1d5bb0', ink:'#eaf5ff', r:9, q:-1 } },
  nuclides:   { C: [{ n:8, name:'¹⁴C', decay: { mode:'beta-', halfLife:30 } }] },
  rules:      [{ reac: { H2:1, Br2:1 }, prod: { HBr:2 }, cond: ['heat'], eq: 'H₂ + Br₂ --加热--> 2HBr' }],
});
```

约定：分子式按**原子个数**写（`H2O`、`CaH2O2` = Ca(OH)₂）；`cond` 取 `heat / highTemp / extreme / ignite / pressure / electric / catalyst`，空数组 = 常温；`decay.mode` 取 `beta- / beta+ / alpha`，`halfLife` 是游戏内秒数。

---

## 部署到 GitHub Pages

本仓库已经准备好网页发布所需的文件（`.nojekyll` + `.github/workflows/pages.yml`）。

### 1. 推到 GitHub

```bash
git init
git add .
git commit -m "Chem Balls 沙盒"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

### 2. 打开 Pages

仓库 **Settings → Pages → Build and deployment**：

- **Source 选 GitHub Actions**（推荐）：推到 `main` 后会自动构建发布，不需要再管
- 或者选 **Deploy from a branch** → `main` → `/ (root)`，也能直接发布（根目录的 `index.html` 就是入口）

发布完成后地址是：

```
https://<你的用户名>.github.io/<仓库名>/
```

如果仓库名就叫 `<你的用户名>.github.io`，地址则是 `https://<你的用户名>.github.io/`。

> 部署到 Pages 后跑在 `https://` 下，`localStorage` 一定可用（比 `file://` 打开更稳）。模组用的是相对路径，放到 Pages 上不用改。

---

## 目录结构

```
index.html              沙盒模式（主页面，Pages 入口）
main.html               关卡版（烧瓶 + 温度 + 8 个合成关卡）
mods/                   模组目录（删文件/删 script 行即卸载）
  _TEMPLATE.js          模组模板
  halogen.js            卤素
  basic-particles.js    基本微粒 + 核素衰变（前置模组）
  alkali.js             碱金属
  noble-gases.js        0 族稀有气体
test.js                 沙盒的无头测试
test-main.js            关卡版的无头测试
preview.png             桌面截图
preview-mobile.png      手机截图
.nojekyll               GitHub Pages 用（避免 Jekyll 处理）
.github/workflows/pages.yml   Pages 自动部署
```

---

## 细节参考

### 元素

内置 11 种：`H C N O Na Cl S Fe Ca Mg Al`
卤素：`F Br I At Ts`；碱金属：`Li K Rb Cs Fr`；0 族：`He Ne Ar Kr Xe Rn`

`Ts`（Tennessine，117 号，中文「鿬」）是人工合成的超重卤素，只有秒级寿命：极端条件下才能制得 `HTs / NaTs / CaTs₂`，`²⁹⁴Ts` 会 α 衰变；这两条规则都是**预测性**的。

0 族球色取**放电管通电发光色**（He 橙黄、Ne 橙红、Ar 紫、Kr 白蓝、Xe 蓝紫、Rn 紫红），价电子 0 不成键，只有「极端」条件下才能被氟攻破：`Xe + F₂ → XeF₂`、`Xe + 2F₂ → XeF₄`、`Kr + F₂ → KrF₂`。

### 反应条件

`常温 / 加热 / 高温 / 极端 / 点燃 / 高压 / 通电 / 催化`

- 点燃、高温都包含加热
- **极端** = 超高温 + 超高压，自动满足「加热 / 高温 / 高压」；开着极端时常温反应不触发

### 内置反应（72 条，面板底部「配方手册」可展开查看全部）

| 分类 | 例子 | 条件 |
| --- | --- | --- |
| 燃烧 / 氧化 | 2H₂+O₂→2H₂O、C+O₂→CO₂、2C+O₂→2CO、S+O₂→SO₂、CH₄+2O₂→CO₂+2H₂O | 点燃 |
| 金属燃烧 | 2Ca+O₂→2CaO、2Mg+O₂→2MgO、4Al+3O₂→2Al₂O₃、4Fe+3O₂→2Fe₂O₃ | 点燃 |
| 金属 + 氯气 | 2Na+Cl₂→2NaCl、Ca+Cl₂→CaCl₂、2Al+3Cl₂→2AlCl₃、2Fe+3Cl₂→2FeCl₃ | 点燃 |
| 金属 + 水 / 水蒸气 | 2Na+2H₂O→2NaOH+H₂↑、3Fe+4H₂O→Fe₃O₄+4H₂↑、Mg+H₂O→MgO+H₂↑ | 常温 / 高温 |
| 金属 + 盐酸 | Fe+2HCl→FeCl₂+H₂↑、2Al+6HCl→2AlCl₃+3H₂↑ | 常温 |
| 钠的化合物 | 4Na+O₂→2Na₂O、2Na+O₂→Na₂O₂、2Na₂O₂+2CO₂→2Na₂CO₃+O₂ | 常温 / 加热 / 高温 |
| 酸性氧化物 / 水 | CO₂+H₂O→H₂CO₃、SO₂+H₂O→H₂SO₃、Cl₂+H₂O→HCl+HClO | 常温 |
| 碱 + 酸性氧化物 | 2NaOH+CO₂→Na₂CO₃+H₂O、Ca(OH)₂+CO₂→CaCO₃↓+H₂O | 常温 |
| 盐 + 酸 | CaCO₃+2HCl→CaCl₂+H₂O+CO₂↑、FeS+2HCl→FeCl₂+H₂S↑ | 常温 |
| 氮 / 硫循环 | 2NO+O₂→2NO₂、3NO₂+H₂O→2HNO₃+NO、2SO₂+O₂→2SO₃、SO₃+H₂O→H₂SO₄ | 见备注 |
| 冶炼 / 置换 | Fe₂O₃+3CO→2Fe+3CO₂、Fe₂O₃+2Al→Al₂O₃+2Fe（铝热）、2Mg+CO₂→2MgO+C | 高温 / 点燃 |
| 电解 | 2H₂O→2H₂↑+O₂↑、2NaCl→2Na+Cl₂↑ | 通电 |
| 分解 | CaCO₃→CaO+CO₂↑、NH₄Cl→NH₃↑+HCl↑ | 高温 / 加热 |
| 气体燃料 | C+H₂O→CO+H₂（水煤气）、2CO+O₂→2CO₂ | 高温 / 点燃 |

`Na₂O₂`、`Na₂O`、`FeS`、`H₂S`、`NO`、`NaAlO₂`、`Ca(ClO)₂` 等故意没写名字，留给你自己命名。

### LaTeX 输入与排版

| 写法 | 说明 |
| --- | --- |
| `\ce{2H2 + O2 -> 2H2O}` | mhchem 风格，整条方程式 |
| `H_2O`、`H_{2}O`、`Ca(OH)_2` | 下标记法（也支持直接粘 `H₂O`） |
| `2H2 + O2 \xrightarrow{点燃} 2H2O` | 箭头自带条件，自动勾选 |
| `2H2 + O2 --加热--> 2H2O` | 文本箭头，同样自动补条件 |
| `Na^{+}`、`Cl^{-}` | 上标电荷会被忽略（只按原子守恒判断） |

排版零依赖：数字变下标、`↑` 变上标、箭头渲染成「条件写在箭头上方」的 ⟶。

### 复分解反应通式（设置里可开关）

`AB + CD ⟶ AD + CB`：内置离子表拆离子、交换、按电荷守恒重组并自动配平；**只有生成沉淀 / 气体 / 弱电解质时才判定发生**，所以 `NaCl + Ca(NO₃)₂` 不反应，`CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl` 会。

### 冻结 / 垃圾桶

- **冻结 ❄**（左下角垃圾桶上方）：原子定住不动，**时间也暂停**（冻结期间不衰变、不聚变、不湮灭）；拖拽仍可挪动单颗原子
- **垃圾桶 🗑**：长按 0.7 秒清空世界；把任意原子/粒子拖进去则只删除那一个

### 小细节

- 从分子式生成分子时用「中心原子 + 卫星原子」拓扑（挑价电子最多的当中心），不会再出现按环连线多出来的假键：`H₂O` 只连 O–H、`XeF₂` 只连 Xe–F，没有 H–H / F–F
- 稀有气体自由状态价电子 0、拉不到一起；但 `XeF₂ / XeF₄ / KrF₂` 这种反应生成的化合物里它们确实有键（真实化学：Xe 在 XeF₂ 里就是 +2 价），周期表信息卡会给 0 价元素标注「惰性，只有化合物里才有键」
- 拆键时自由价电子会**按元素价电子封顶**（Xe 拆完不会凭空多出价电子小点）
- 光子是纯特效：没有碰撞体积、可穿墙，飞出地图就消失

### 本地存档

面板里的「**本地存档**」区块会**自动保存**你新建的一切：

- 自定义命名（化学式 → 名字）、化学式原子顺序
- 自定义反应（配平好的方程式）
- 物质库收录、元素默认同位素
- 设置（复分解通式开关、模组开关）

| 按钮 | 作用 |
| --- | --- |
| 立即保存 | 手动写一次本地存档（平时改动会自动保存，这里只是保险） |
| 导出存档 | 下载 `chem-balls-save-日期.json`，可备份 / 分享 / 换电脑 |
| 导入存档 | 选一个 `.json` 存档合并进来（同名物质、相同反应以导入的为准） |
| 清空存档 | 重置命名 / 自定义反应 / 物质库（会二次确认） |

存档写在 `localStorage['chem-sandbox-v1']`（带 `version` 与 `savedAt`），刷新即恢复；部署到 GitHub Pages 用 `https://` 打开时一定可用。

---

## 开发与测试

```bash
node test.js       # 沙盒：244 项（规则自检 / 反应 / LaTeX / 复分解 / 模组 / 周期表 / 微粒 / 衰变 / 布局 / 光子 / 存档）
node test-main.js  # 关卡版：拖拽 / 碰撞 / 投掷 / 拖拽触发反应
```

测试是纯 Node，自带 DOM / canvas / localStorage 打桩，不需要浏览器。

---

## 已知限制

- 内置反应固定 72 条，表外靠「自定义反应」或「复分解通式」补
- 复分解离子表内置 8 阳离子 / 7 阴离子，模组离子需要模组自己用 `ions` 登记
- 核素与衰变数据来自模组；关掉 `basic-particles` 后原子仍有 Z/N 记数但不会衰变
- 电荷只做记录与显示（为离子化合物打底），还没有静电引力 / 斥力
- 手工拖出的分子式按原子数直拼（拖 4H+2O 得到 H₄O₂），想严谨请走反应规则

## 许可

自用项目，未附许可证；要开源建议自行补一个 `LICENSE`（如 MIT）。
