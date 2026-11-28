# MD3 顶部标签页改造对照（task-5 / dialogs-md3）

> 范围：`src/components/gui/gui.jsx`、`src/components/gui/gui.css`（task-5 write scope = `src/components/gui`）
> 依据：mdui 官方 Tabs 文档（webfetch `/zh-cn/docs/2/components/tabs.md`）+
>      包内实现 `node_modules/mdui/components/tabs/{tabs,tab,tab-style,tabs-style}.js`

## 1. 改前 / 改后属性对照

| 维度 | 改前（react-tabs） | 改后（mdui-tabs） | MD3 primary tabs 条款 |
| --- | --- | --- | --- |
| 组件 | `react-tabs` 的 `<Tabs>/<TabList>/<Tab>/<TabPanel>` + `react-tabs/style/react-tabs.css` 全局样式 | `<MduiTabs variant="primary" full-width>` + `<MduiTab>`（图标进 slot="icon"，文字走默认 slot） | MD3 primary tabs（位于 top app bar 下方、切换应用主页面） |
| 高度 | `$stage-menu-height` = 2.75rem（44px） | `::part(container)` **64px** / min-height 64px | **MD3：带图标 + 文字的 primary tab = 64dp**（`md.comp.primary-navigation-tab.with-icon-and-label-text.container-height = 64px`，取自 material-web 官方 token 源；纯文字才是 48px `container-height`） |
| 指示器 | 2dp `border-bottom`，`border-radius: 0` | mdui 内建：3dp 高 + 上下 3dp 圆角（`tab-style/tabs-style` 实测 `.1875rem`） | MD3 active indicator = 3dp，全圆角 |
| 指示器动效 | 无（瞬时切换） | `--mdui-motion-duration-medium2`（250ms）+ `standard-decelerate` | MD3 motion：标准曲线 |
| 标签排版 | `font-size: 0.75rem`（12px），手写 `font-weight` | `--mdui-typescale-title-small-*`（14px/20px/500） — mdui 组件内定 | MD3 tabs label = title-small（mdui 的实现口径） |
| 图标尺寸 | `1.375rem`（22px）+ 自定义 `[dir]` margin | `::slotted([slot=icon])` = 1.5rem（24px），堆叠排布（图标在上、文字在下） | MD3 tab icon = 24dp |
| 图标配色 | `filter: grayscale(100%)`，选中去灰；实际颜色由 editor-theme3 插件的 `-webkit-mask` 重着色 | `mask-image` + `background-color: currentColor`，颜色完全由 mdui-tab 的状态色决定 | MD3 tab 图标/文字态：未选中 on-surface-variant、hover/focus on-surface、选中 primary |
| hover / 状态层 | `.tab:hover { background-color: surface-container-high }`（整块变色） | mdui-ripple：`--mdui-state-layer-hover/focus/dragged` = 8% / 12% / 16%（实测 `components/ripple/style.js`） | MD3 state layer |
| 间距 | `padding: 0 1.25rem` | mdui `.preset`：`padding: .625rem 1rem`（默认堆叠变体） | MD3 tabs 内边距 |
| 宽度分配 | `.tab { flex-grow: 1 }` + `.tab-list { width: 250px }`（三个「图标+文字」在 250px 内放不下，整行溢出到约 470px） | host 的 `full-width`（mdui 内部 `::slotted(mdui-tab){flex:1}`）+ `::part(container)` 宽 100%，三个 tab 均分编辑器列宽 | MD3 primary tabs 横跨其内容区全宽 |
| 面板 | `<TabPanel>`，`.is-selected { display: flex }` | `<div slot="panel">` × 3 + `.tab-panel-active { display: flex }`（由 Redux 的 `activeTabIndex` 决定） | — |
| RTL 图标镜像 | `[dir="rtl"] .tab:nth-of-type(1/3) img` | `[dir="rtl"] .tabs mdui-tab:nth-of-type(1/3) .tab-icon`（同一逻辑） | — |
| 图标资源 | `icon--code/costumes/sounds.svg` | **不变**，仍用同一批文件，改为 mask 引用 | — |

### 1.1 修后追加：标签折行回归（已修，含高度连带修正）

第一版实现给三个 `<MduiTab>` 传了 `inline`（mdui 的 row 变体），实测标签被压到 **28.2px** 宽并折成两行（"代"在上"码"在下）。

**根因**（mdui 源码级）：`part="label"` 挂在 `<slot>` 上，而 slot 的 UA 默认是 `display: contents` —— 真正参与布局的是**被投影进去的文本节点**生成的匿名 flex item。它默认 `flex-shrink: 1`，且 mdui 只给 `.label` 写了 `font-size/weight/tracking/line-height`，没有 `white-space` 也没有 `flex-grow`。在 `inline`（`flex-direction: row`）下它与图标抢同一行宽度 → 被压到 min-content → 中文折行。

**修法（两件事必须一起做，只做一件都会回退）**：
1. 去掉 `inline` → 回到 mdui 默认的堆叠预设（图标在上、文字在下），这正是 MD3 带图标 tab 的 anatomy；两个子项各自按内容尺寸排布，标签单行。
2. 条带高度 **48px → 64px**（`min-height` 同步）。`.preset` 的内容高度是 `padding 10 + 图标 24 + 标签行高 20 + padding 10 = 64px`，与 MD3 的 64dp 正好吻合；若容器仍是 48px，flex 列方向下子项 `min-height: auto` 不会缩到内容以下，会上下各溢出 8px。

**未采用**「保留 inline + `:part(label){white-space:nowrap}`」：`::part` 无法给匿名文本项设 `flex-shrink: 0`，只能治折行、治不了 28px 收缩。

**浏览器判定由 Lead 完成**：本会话 Chrome 受文件沙箱限制（`shot.ps1` → chrome exit 13），label 单行/64px 的最终判定由 Lead 出图，结论见 §1.2。

### 1.2 Lead 出图验收（CDP 实测 + 像素复核，通过）

Lead 用 CDP 探针 + 像素对本轮产出做了终验，**task-5 通过**：

| 项 | 修复前（回归态） | 修复后（实测） | 判定 |
| --- | --- | --- | --- |
| tab 高度 | `h = 48` | **`h = 64`** | ✅ 命中 MD3 带图标 tab 的 64dp |
| `inline` | `true` | **`false`**（图标在上、文字在下） | ✅ |
| 标签折行 | 中文折成两行 | **单行**：`labelBox = {w: 28.2, h: 20}`（y=98） | ✅ 28.2px 是「代码」二字的固有宽度 |
| 三 tab 均分 | 整行溢出约 470px，指示条 88px ≠ 选中块 60px | **三个 tab 各 308×64 三等分**，激活指示器与选中 tab 对齐 | ✅ |
| 条带宽度 | 固定 250px（与实宽不符） | 100%，`full-width` 均分编辑器列宽 | ✅ |
| 锚点 | — | `document.querySelector('mdui-tabs[data-sa-tab-list]')` → 宿主，`tabCount: 3`，`firstTabBox.h = 64` | ✅ 布局未被锚点破坏 |

> 判据说明：修复前后 `labelBox.w` 都是 28.2px —— 差别在于修复前它同时是**可用宽度的上限**（故折行），修复后只是文字固有宽度。**判定折行看 `h`**（20px=单行，40px=两行），不是 `w`。

### 1.3 Lead 出图未覆盖的交互面：键盘导航 + ARIA（键盘已修，ARIA 未修）

对照旧实现时发现，**换用 mdui-tabs 会丢掉键盘导航**，属本轮引入的回归（不是既有缺口）：

- **旧实现有**：`react-tabs` 在 `UncontrolledTabs.handleKeyDown` 里实现 WAI-ARIA tabs 键盘模式 —— `keyCode 32/13`（Space/Enter）激活、`37/38` 左/上、`39/40` 右/下、`35`（End）、`36`（Home）。
- **mdui-tabs 没有**：`components/tabs/{tabs,tab}.js` 全文**没有任何 keydown 处理，也没有 role/aria 属性**；标签只响应 `click`（`tabs.js` 的 `onClick` → `closest('mdui-tab')`）。tab 本身可聚焦（`FocusableMixin`），但没有键盘激活路径。
- **修复**：`gui.jsx` 新增 `handleTabsKeyDown`，绑到 `<MduiTabs onKeyDown>`，用与指针路径**同一个** `activateTabByIndex()` 驱动 Redux：
  `ArrowRight`/`ArrowDown` 下一个、`ArrowLeft`/`ArrowUp` 上一个（循环）、`Home`/`End` 首/末、`Enter`/`Space` 激活当前聚焦 tab；仅对上述按键 `preventDefault()`。
- **作用域保护**（重要）：锚点宿主同时是 addon 挂载点，其 light DOM 里可能有**非 tab 元素**（如 find-bar 的搜索 `<input>`）。因此事件来自 `input / textarea / select / [contenteditable="true"]` 时一律放行 —— 否则在搜索框里按空格会被 tab 劫持。这条正是「锚点选宿主层」的连带约束，两处代码互相咬合。

**verifier-md3 独立复核**：键盘功能面 **6/6 覆盖**（Space/Enter 激活、←→↑↓ 含环绕、Home/End、`preventDefault()`、作用域仅对 tab 生效、addon 输入框放行）。

> **残留验证项（待 Lead CDP 可信按键补测）**：键盘路径由代码审查 + mdui/react-tabs 源码对照得出，**尚未在真实浏览器逐键验证**。

#### 1.3.1 ⚠️ 已知偏离：ARIA 语义未补回（屏幕阅读器仍读不到 tabs）

键盘修好了，但**可访问性只修了一半**：

| 语义 | react-tabs 旧实现 | 现状 |
| --- | --- | --- |
| `role="tablist` / `tab` / `tabpanel` | 有（`Tab.js` 输出 `role="tab"` 等） | **无**。mdui 侧 `components/tabs/{tabs,tab}.js` 的 `role`/`aria-*` 命中数为 **0**；`gui.jsx` 也是 **0 处** |
| `aria-selected` | 有（`Tab.js:79`） | 无 |
| `aria-controls` / `aria-labelledby` | 有（`Tab.js:81`、panel 互指） | 无（这也正是 §3.1 editor-devtools 第 3 条依赖失效的同一个原因） |
| roving tabindex | 有（`UncontrolledTabs` 维护 tabIds） | 无（每个 `mdui-tab` 都可 Tab 聚焦，不是 roving） |

**后果**：屏幕阅读器看到的仍是三个**无语义元素**，读不出「选项卡 / 已选中第 N 项」。

**修法（尚未实施，需 Lead 决定是否纳入本轮）**：`src/lib/mdui/make-component.jsx` 会把未知的字符串/布尔 prop 透传为属性，因此**直接写 prop 即可**，无需改包装层：

```jsx
<MduiTabs role="tablist" ...>
  <MduiTab role="tab" aria-selected={activeTabIndex === BLOCKS_TAB_INDEX ? 'true' : 'false'} ...>
```

未直接实施的原因：`aria-selected` 需要随 Redux 逐项计算（3 处），属于**行为变更**而非纯样式补全；且 task-5 的验收范围未包含 ARIA。**列为待办，不擅自扩大范围。**

## 2. 保持不变的契约

- **Redux**：`reducers/editor-tab.js` 未改，仍是数字 `activeTabIndex` + `BLOCKS/COSTUMES/SOUNDS_TAB_INDEX`；`target-pane`、`stage-selector`、`project-fetcher-hoc`、`costume-tab`、`sound-tab` 全部照旧 dispatch 数字。
- **选择语义**：Costumes/Sounds 仍走 `onActivateCostumesTab` / `onActivateSoundsTab`（它们要先激活画板 / 停掉声音编辑器），Code 走 `onActivateTab(0)`。`handleTabsChange` 只把 `mdui-tabs` 的 value 翻译回索引后分派，没有把逻辑搬进组件。
- **图标资源**：三个 svg 原样保留。
- **i18n**：`gui.gui.codeTab` / `backdropsTab` / `costumesTab` / `soundsTab` 四个词条 id 全部保留，defaultMessage 未动。
## 3. 跨目录跟进：Scratch Addons 落点（task-9）

标签条换成 mdui 后，三个内置 addon 的落点失效。**`src/addons/addons/**` 由 `pull.js` 同步（`pull.js:48-62` 会 rimraf 后重新 clone），不能改**，故在**不同步的 `api.js`** 里做向后兼容别名映射。

| 插件 | 失效点 | 处置 | 结果 |
| --- | --- | --- | --- |
| `find-bar`（默认启用） | `find-bar/userscript.js:833-839` `waitForElement("ul[class*=gui_tab-list_]")` | api.js 别名映射 → 新锚点 | ✅ 预期复活（待 Lead CDP 验 `findBarMounted`） |
| `variable-manager`（默认关闭） | `variable-manager/userscript.js:406-413` 旧类名触发时机 + `api.js` `afterSoundTab` 落点 | 两者都走 api.js | ✅ 预期复活 |
| `editor-devtools`（默认启用） | `DevTools.js:714-724` 结构性依赖 | **不修，记为已知损失** | ⚠️ 见 §3.1 |

**实现（`api.js`）**：新增 `resolveAddonSelector()`，仅当选择器归一化后精确等于两个旧选择器**且新锚点存在于 DOM**时才替换为 `mdui-tabs[data-sa-tab-list]`，否则原样返回 → 向后兼容；`waitForElement` 两处查询均改用解析后的选择器，**`_seenElements` / markAsSeen 语义未动**。`afterSoundTab` 的 `from` 由 `children[2]` 改为 `querySelectorAll('mdui-tab')` 的最后一个（宿主 childNodes 还含 3 个 panel div）。

**布局副作用（已知，未处理）**：find-bar 挂载后是 `.sa-find-bar { width: 100% }`，作为锚点宿主的第 4 个 flex 项会挤压三等分 tab。旧结构里它同样是同一行的第 4 项（`<ul>` 也是 flex），所以「并排」本身不是回归；Lead 已定夺**先做纯功能复活、不加布局 hack**，待出图后按实际观感再决定是否加包裹层。

### 3.1 已知偏离：editor-devtools（待上游适配）

`DevTools.js:714-724` 的 `initInner(root)` 对旧结构有三条硬依赖：

| # | 依赖 | 现状 |
| --- | --- | --- |
| 1 | `root.childNodes[0]/[1]` 当作 code/costumes tab | 新宿主 childNodes = [3×`mdui-tab`, 3×panel]，索引**碰巧仍对** |
| 2 | `this.costTab.className` 含 `gui_is-selected`（`DevTools.js:171`） | 选中态由 mdui 写在 **shadow 内部**的 `[active]`，宿主 className 无此类名 → **恒 false** |
| 3 | `document.querySelector("div[aria-labelledby=" + this.costTab.id + "]")`（`DevTools.js:724`） | tab 的 `id` 由 react-tabs 的 `uuid()` 生成（`UncontrolledTabs.js:241-249,276-290`），**mdui-tab 无 id** → `costTabBody` 为 null |

**后果（损失形态变化，务必注意）**：别名映射让 editor-devtools **从「静默不挂载」变为「挂载且可能崩」**——
- 改前：`waitForElement` 永不命中 → `initInner()` 不执行 → 该插件的 tab 能力**静默缺失，零异常面**；
- 改后：它会拿到锚点宿主并执行 `initInner()`，上述三条依赖由「用不到」变为「可能被触达」→ `DevTools.js:617` `this.costTabBody.querySelector(...)`（`costTabBody` 为 null）在**造型切换类功能被触发时可能抛 TypeError**；`isCostumeEditor()` 恒 false。
- 即：这是**用一个静默缺失换来了一个潜在运行时异常**，属于用户可能踩到的真雷，故必须显式可见。

> **建议**：在完全规避前**默认关闭 editor-devtools**。

**为何不修**：修它等于在 api.js 里伪造 react-tabs 的 id 与类名（把已删除依赖的内部实现钉进我们的代码），且 `gui_is-selected` 那条**根本无法伪造**（读取方是 addon，写入方在 shadow 内），只能做成「半死」状态，更难排查。Lead 已定夺记为已知损失；**建议在完全规避前默认关闭 editor-devtools**。

### 3.2 其他

- **`renderPanel`（旧 `forceRenderTabPanel`）= 否**：面板内容保持「只在可见时渲染」，与改前一致。
- **同步风险**：本轮未改任何 `src/addons/addons/**`（见上），故 `pull.js` 同步不会冲掉本次兼容层。

### 3.3 折行回归（find-bar 复活后暴露，已修）

find-bar 复活后实测发现三个 tab 被压到 **56px** 并折行（1440px 与 1024px **都**发生；早先「只在 1024px」的结论是 CDP 视口模拟丢失导致的误判）。

**先被推翻的两个假设（务必不要照着它们去改代码）**：

| 假设 | 结论 | 证据 |
| --- | --- | --- |
| `find-bar/userstyle.css:51` 的 `[class*="gui_tab_"]{flex-grow:0}` 误伤我们的 tab | **不成立**。两个旧选择器都命中 **0 个元素** | Lead CDP 实测 `matchedByGuiTabUnderscore: []`、`matchedByGuiTabList: []`；本地复核：产物中 `gui_tab_` **字面量出现 0 次**，而 `[class*=]` 是子串匹配 —— 我们由 CSS Modules 生成的 7 个类名 **没有一个包含 `gui_tab_`**（中间是**连字符**或 `s`，不是下划线）。`gui_tab-icon-code_*` 形似旧类名纯属命名巧合（localIdentName = `[文件]_[本地类名]_[hash]`：文件 `gui.css` + 本地类名 `.tab-icon-code`） |
| 改类名以避开 `gui_tab_` 子串 | **没有必要**。既然没有任何元素被命中，改类名解决不了任何问题 | 同上 |

**真实机制**：`.sa-find-bar` 声明了 `width: 100%`（`userstyle.css:8`）且是宿主行的 flex 项；三个 tab 是 `flex: 1 1 0%`，`flex-shrink: 1` 允许它们被压；而中文 label 在 mdui 下 `white-space: normal`，所以它们会一直缩到 min-content 以下并折行。**旧结构下不会暴露**：那时标签行是**定宽 250px 的 `<ul>`**，`width:100%` 解析成 250px，不会与 tab 抢整行。

**修法（`gui.css`，不碰 `src/addons/**`）**：

```css
.tabs mdui-tab {
    flex-shrink: 0;      /* 让下限真正生效 */
    min-width: 5rem;     /* mdui 从未设置 min-width → 无人覆盖；flex item 不会收缩到其下 */
    white-space: nowrap; /* 真正保证「单行」：label 是投影进匿名 <slot> 的文本节点，
                            外部选不到，但 white-space 会继承穿透 slot */
}
.tabs > .sa-find-bar {   /* (0,1,0)+(0,1,0) = (0,2,0)，稳定压过 addon 单类规则 */
    flex: 0 1 auto;
    width: auto;
    min-width: 0;
    margin-left: var(--surge-space-3, 12px);
}
```

**为什么必须用特异性而不是 `!important`**：addon 样式被注入到 **`document.body` 末尾**（`src/addons/conditional-style.js:1-6` 注释明说「so that they have higher precedence than those in `<head>`」），而本文件由 webpack 注入 `<head>` —— **同特异性下 addon 胜**，故必须靠特异性。

**⚠️ 修好后自曝的第二个缺陷：`.sa-find-bar` 规则曾是 no-op（CSS Modules 作用域）**
本文件是 CSS Module，裸写 `.sa-find-bar` 会被**哈希**成本地类名，永远匹配不到 addon 用 JS 设的**字面类名** `sa-find-bar`。webpack 产物实证：
```
.gui_tabs_3Cns4 > .gui_sa-find-bar_1uEcB { ... }   ← 修复前：哈希名，命中 0 个元素（静默失效）
.gui_tabs_3Cns4 > .sa-find-bar { ... }             ← 修复后：:global(.sa-find-bar) 原样输出
```
因此规则必须写成 `.tabs > :global(.sa-find-bar)`（仓库既有先例：`blocks.css:31/98/141` 对 `.injectionDiv`/`.blocklyToolboxDiv`/`.blocklyFlyout` 同样用 `:global`）。
**这也解释了 Lead 实测到的 686px**：规则 1（`min-width` 在 `<mdui-tab>` 上，**不涉及第三方类名**）生效 → tab 保住 80px 不再折行；规则 2 是空操作 → find-bar 仍以 `width:100%`（flex-basis 942px）占位，溢出全部由它自己吸收，于是恰好是 `942 − 240(3×80) − 16(margin) = 686px`。**该数值与实测逐位吻合，即证明这条推断成立。**

**`nowrap` 那条为何不能省**：`5rem`(80px) 是下限，但英文 `Backdrops` 自然宽度约 100px > 80px；只靠 min-width，label 在 80~100px 区间仍可折行。`white-space: nowrap` 才是对「单行」的硬保证。

**为什么 `nowrap` 与语言无关（英文实测据此取消）**：mdui-tab 的 label **不是元素**，而是被投影进 shadow 内**匿名 `<slot>`** 的**文本节点**（其 render 模板：`<div class="label-container"><slot part="label" class="label"></slot></div>`）。`white-space` 是**继承属性**，我们在宿主 `mdui-tab` 上设置后，会经 slot 继承到那个文本节点 —— 而继承**不区分文本内容**：中文「代码」与英文 `Backdrops` 走的是同一个匿名文本项、同一条继承链。因此「中文已验单行」+「nowrap 在宿主上」即可推出英文同样单行，**无需切换 locale 复验**（Lead 已据此取消该项）。

**最终宽度形态（用户反馈「搜索框有点挤」后调整）**：
| 宽度 | 条带 | find-bar | 每个 tab |
| --- | --- | --- | --- |
| 1440px | 942 | ≈264 | ≈221 |
| 1024px | 598 | ≈167 | ≈138 |
```css
.tabs > :global(.sa-find-bar) { flex: 0 1 auto; width: clamp(10rem, 28%, 22rem); }
```
**为什么不用固定的 `flex: 0 1 18rem`**：固定 basis **在窄条带上不会收缩** —— 因为 tab 的 `flex-basis` 是 0，空间不足时会由 tab 全部吸收。实测推算：1024px 下 `flex-basis:18rem` 会让 tab 掉到 ≈98px，低于英文 `Backdrops` 所需的 ≈134px。改用**百分比 clamp** 后，搜索框在窄屏主动让出宽度（167px），tab 保住 138px。这一改动的动机同时来自用户反馈（搜索框过窄）与「英文标签不得折行」的硬约束。

**残留**：无。折行（CJK 实测）、宽度分配、`findBarMounted`、`:global` 编译结果均已验证。

## 4. 验收

| 项目 | 命令 | 结果 |
| --- | --- | --- |
| **验收门禁** | `npm run test:lint` | **exit 0** |
| 目标目录 lint | `node node_modules/eslint/bin/eslint.js src/components/gui --ext .js,.jsx` | exit 0 |
| **api.js + gui lint** | `node node_modules/eslint/bin/eslint.js src/addons/api.js src/components/gui --ext .js,.jsx` | **exit 0**（task-9 改动后复跑） |
| 令牌契约 | `node src/lib/mdui-theme/check-tokens.mjs` | exit 0（8 色板 / 592 令牌） |
| 单元测试 | `node node_modules/jest/bin/jest.js test/unit/addons --runInBand` | exit 0，33/33 passed |
| dev server 编译 | `GET http://127.0.0.1:8601/js/editor.js` | 200，含 `mdui-tabs` / `tab-icon-code` / `data-sa-tab-list`，无 Module build failed |
| 旧实现残留 | 产物中 `react-tabs_react-tabs__tab-list` | 已消失（react-tabs 组件与样式不再被打包进 GUI 标签页） |
| 视觉/几何 | Lead CDP + 像素 | 见 §1.2（通过） |
| 键盘导航 | Lead CDP 可信按键 | **待补测**（见 §1.3） |
| addon 复活 | Lead CDP `findBarMounted` | **待补测**（见 §3） |
