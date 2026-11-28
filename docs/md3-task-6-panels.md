# task-6｜角色/舞台信息面板 MD3 化：逐条对照与结论

> write scope：`sprite-info/`、`stage-selector/`、`asset-panel/`、`stage-header/`（另按 Lead 指令在 `menu-bar/menu-bar.css` 补注释，无逻辑改动）
> token 契约：`src/lib/mdui-theme/tokens.css`
> 依据：MD3 规范 + mdui 官方文档 + 本地 mdui 2.1.5 源码逐条核对

## 一、verifier 报告的差距 → 处理结果

| # | 差距 | 原值 | 现值 | 位置 |
|---|---|---|---|---|
| 1 | 字号脱离字阶 | `0.85rem` (13.6px) | **body-medium** 14px 四件套 | `asset-panel.css:22-25` |
| 2 | 字号脱离字阶 | `0.8125rem` (13px) | **label-medium** 12px 四件套 | `sprite-info.css:127-131` |
| 3 | 字号低于 MD3 下限 | `0.625rem` (10px) | **label-medium** 12px | `stage-selector.css:63-68` |
| 4 | 字号低于 MD3 下限 | `0.6rem` (9.6px) | **label-small** 11px（MD3 下限） | `stage-selector.css:92-102` |
| 5 | 字重语义错误 | `bold`(700) | token 的 500（label）/ 400（body） | 各处 |
| 6 | 裸色（全站唯一非色板值） | `#7fff1e` 霓虹绿 | `rgb(var(--surge-color-primary))` | `stage-selector.css:146-153` |
| 7 | 圆角不统一 | 1rem/0.5rem/10px 选中态跳变 | `--surge-radius-panel`(16) + `corner-extra-small`(4) | 各文件 |
| 8 | 选中态外发光 | `0 0 0 4px rgba(primary,.2)` 光晕 | 2dp primary 实心环 | `stage-selector.css:36-38` |
| 9 | 裸动效值 | `all 0.25s ease` ×4 | `--surge-motion-duration-short4` + `easing-standard` | 各文件 |

补充自查（自动化扫描 5 个目录 181 处 `--surge-*` 引用）：**0 未定义、0 残留内联回退、0 硬编码 hex、0 字号低于 11px**。

## 二、Lead/verifier 三条复核项的结论

### 1. hover 用描边 → **已改为 MD3 状态层**（采纳）
`stage-selector.css:40-52`。理由与 verifier 一致：描边环会在「已选中(primary 环)」与「未选中 hover(outline-variant 环)」之间沿同一条边闪两种颜色；状态层是叠色，在两种状态下都成立。

### 2. surface 层级口径 → **判定为反的，已改**（不是有意为之）
对照 orange 浅色实际色值（我用脚本从 `palettes.css` 实测，非目测）：

| role | 浅色 RGB |
|---|---|
| surface-container-low | 254, 241, 237 |
| surface-container | 248, 235, 231 |
| surface-container-high | 243, 229, 226 |

确认 Lead/verifier 引用的数字**精确无误**，`low` 确实比 `container` 亮一档，因此父子关系下「内层更亮」与 MD3「越靠近用户越亮」相反。契约的 Surface role ladder 把「侧面板/检查器」与「素材列表」**都**归到 `--surge-surface-panel`。故统一为同一 role：
- `asset-panel.css:27` → `--surge-surface-panel`
- `selector.css:12` → `--surge-surface-panel`（原本就是，保持不变）
- 口径已写入 `asset-panel.css:4-20` 注释

**附带发现并修复**：我上一轮把 `sprite-info.css` 写成了 `--surge-surface-panel`，但它的父容器 `sprite-selector`（不在 scope 内，仍直接引 `--mdui-color-surface-container`）用的是 container —— 我等于**自己引入**了一处内外不一致。已改回 `--surge-surface-chrome`（= surface-container，与父容器同色），并在注释说明。这是本次唯一一处我自己造成的层级错误，特此记录。

### 3. menu-bar addon 防御的真实机制 → **已在注释中更正**（verifier 说得对）
`menu-bar.css:41-52` 新增说明：addon 的 `[class*="menu-bar_menu-bar-item"]{height:2rem}` 命中的是**外层 slot div**（`.menu-bar-item`），而 40dp/36px 来自**内部嵌套的 mdui host 元素**（addon 从未选中它们）。因此「item 保 40px」与「`.menu-bar-item` 的 min-height 兜底」是**两件互相独立的事**——前者靠嵌套结构，后者只防止外层 slot 自身塌陷。原注释会导致错误推导，已修正。

## 三、行为未回归的核对（逐条）

| 行为 | 核对方式 | 结论 |
|---|---|---|
| 数字输入 x/y/大小/方向 | 仅改 CSS `::part` 视觉；`forms/input.jsx` / `buffered-input-hoc.jsx` / `direction-picker/**` **一行未动** | 无改动 |
| 方向选择器（Dial + 旋转样式） | `direction-picker/` 不在 scope，未触碰 | 无改动 |
| 显示/隐藏开关 | `ToggleButtons` 组件未改；仅其 `toggle-buttons.css` 不在本次 scope | 无改动 |
| 大小/方向双向同步 | 纯由容器/hoc 驱动，未触碰 | 无改动 |
| 输入框尺寸 | `.sprite-info mdui-text-field` 保持 `height: 1.75rem` / `width: 8rem` / `.larger-input` `4rem` | 数值未变 |
| i18n 词条 id | 未新增、未删除、未修改 | 无改动 |

**关于「数字输入框仍是 Scratch 老方框」**：实测 `forms/input.jsx` **早在本次任务前就已渲染 `MduiTextField`**（`variant="outlined"`），sprite-info 复用它。所以这一项不是"未完成"，而是我按 MD3 inline-field 口径统一了它的外观（容器色调 + hover 1dp outline + focus 2dp primary + error/disabled 态）。另外确认特异性：`forms/input.css` 的 `.small::part(input)`(0,1,1) 仍声明 10px，但被我的 `.sprite-info mdui-text-field::part(input)`(0,1,2) 压过 —— **这是我必须自己覆盖的原因**，也是为什么该规则写成组合选择器而非单类。

## 四、门禁实测

```
node node_modules/eslint/bin/eslint.js src/components/sprite-info src/components/stage-selector \
  src/components/asset-panel src/components/stage-header src/components/menu-bar --ext .js,.jsx
  → TARGET_LINT_EXIT=0

node node_modules/eslint/bin/eslint.js . --ext .js,.jsx
  → FULL_LINT_EXIT=0

node src/lib/mdui-theme/check-tokens.mjs
  → CHECK_EXIT=0（8 palettes / 592 colour tokens / default "orange"）

node test-evidence/ui-audit/verify-addon-compat.js
  → ALL CHECKS PASSED, ADDON_COMPAT_EXIT=0
```

编译产物核对（抓 `http://127.0.0.1:8601/js/editor.js`）：
- `stage-selector_stage-selector_*` 含 hover 状态层 ✅
- is-selected 2dp primary 环 ✅
- `asset-panel_wrapper_*` / `selector_wrapper_*` 均为 `--surge-surface-panel` ✅
- `#7fff1e` **仅存在于我的说明注释中**（已用「剥离注释后再搜索」验证，无 live 声明）✅
- 两个 `glowing` keyframes（`sprite-selector_*` 与 `stage-selector_*`）均为 token 基色 ✅

## 五、未处理 / 上报事项

1. **脏底（噪点纹理）** —— 根因确认：`src/components/gui/gui.css:15` `.body-wrapper { background-image: var(--noise-texture) }`，变量定义在 `src/css/typography.css:3`。gui.css **不在我的 write scope**，未改动。建议：MD3 surface 不应叠装饰纹理，删掉该行即可（一行）。请 Lead 处理或另派。
2. **`.icon-wrapper` 由 34px 缩到 28px**（承载 x/y 字形，非交互装饰）。这是我有意的紧凑化，与 MD3 的 24dp 图标 + 4dp 内衬网格一致；它不是命中区元素，故不涉及 48dp 规则。
3. **`sprite-selector.css` 仍直接引 `--mdui-color-surface-container`**（未走 `--surge-*` 契约）。该文件不在 task-6 scope，我未改动，仅在 `sprite-info.css` 注释中标注两者同色。建议纳入后续统一。
