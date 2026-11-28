# task-2｜菜单栏 MD3 化：改动前 vs MD3 规范 逐条对照

> 范围：`scratch-gui/src/components/menu-bar/**`（未越界；units.css / gui.css / account-nav.css 均未由本任务修改）
> 依据：mdui v2 官方文档（top-app-bar / menu / button-icon / design-tokens，已 webfetch）+ 本地 mdui 2.1.5 组件样式源码逐条核对
> token 契约：`src/lib/mdui-theme/tokens.css`（task-1，md3-foundation）

## 一、规范逐条对照

| # | 维度 | MD3 规范 | 改动前 | 改动后 | 证据 |
|---|---|---|---|---|---|
| 1 | 顶栏容器高度 | 64dp（small top app bar） | 48px（`$menu-bar-height: 3rem`，units.css:8） | 64px | `menu-bar.css:36` `height: var(--surge-menu-bar-height)` |
| 2 | 顶栏水平内边距 | 4dp leading/trailing inset | 无容器内边距（0） | 4px | `menu-bar.css:41` `padding: 0 var(--surge-top-app-bar-padding)` |
| 3 | 顶栏被压缩 | 固定高度不可被内容挤压 | 无保护（flex 列子项，理论可被压缩） | `flex-shrink: 0` 锁死 | `menu-bar.css:38`；父容器 `gui.css:5-9 .page-wrapper{display:flex;flex-direction:column}` |
| 4 | 容器表面色 | surface-container | 字面量硬编码 `#4c97ff` → 再覆盖 `rgb(var(--mdui-color-surface-container, 243,237,247))` | `var(--menu-bar-background, rgb(var(--surge-surface-chrome)))` | `menu-bar.css:50` |
| 5 | 容器前景色 | on-surface | `$menu-bar-foreground` 后覆盖 mdui 变量 | `var(--menu-bar-foreground, rgb(var(--surge-on-chrome)))` | `menu-bar.css:52` |
| 6 | 顶栏高度层级 | 静止 level1；滚动/提升 level2 | level1（但 fallback 里写死了两段黑色阴影） | `var(--surge-elevation-level1)`（阴影色随色板） | `menu-bar.css:55` |
| 7 | 菜单圆角 | 8dp | 4dp（mdui 默认 extra-small） | 8dp | `menu-bar.css:87` `--shape-corner: var(--surge-shape-corner-small)` |
| 8 | 菜单高度层级 | level2 | level2（mdui 默认，隐式） | 显式声明 level2 | `menu-bar.css:88` `box-shadow: var(--surge-elevation-level2)` |
| 9 | 菜单项排版 | label-large（14/20，tracking 0.1px，weight 500） | 曾用 `--mdui-typescale-label-large-weight: 400` 把字重压到 400，且方向错误 | 交回 mdui 原生 label-large（mdui menu-item 已正确使用该 typescale） | 旧 `menu-bar.css:59-61` 规则已删除 |
| 10 | 排版完整性 | 一个 MD3 样式 = size + line-height + weight + tracking 四项 | 基线只声明 font-size + font-weight | 四项齐全 | `menu-bar.css:44-48` |
| 11 | 分隔线 | 1dp，outline-variant | 依赖 scratch Divider 自有样式 | `rgb(var(--surge-divider))`，容器内为 24dp 竖线 | `menu-bar.css:92-97` + `105-106` |
| 12 | 状态层 hover | on-surface 8% | `background-color: rgba(...,0.08)` 数值内联 | `background-image: linear-gradient(rgba(var(--surge-color-on-surface), var(--surge-state-layer-hover)) ×2)` | `menu-bar.css:137-143` |
| 13 | 图标按钮语义色 | on-surface-variant（trailing action role） | 先写 scratch 变量再覆盖 mdui 变量 | 直接 `rgb(var(--surge-color-on-surface-variant))` | `menu-bar.css:168`、`175` |
| 14 | 主操作按钮 | filled + on-primary + 全圆角 | 硬编码 `#6750a4` 紫（mdui 默认色，非 Surge 橙） | `rgb(var(--surge-color-primary))` / `-on-primary` / `--surge-radius-control` | `menu-bar.css:183-190` |
| 15 | 按钮内层排版 | label-large 落在 label 元素上 | 未处理：mdui 的 `<slot class="label">` 带 0.5rem 内边距，且宿主字体不会传导进去 | JSX 显式包裹 + `.save-now-label` 声明 label-large 四属性 | `tw-save-status.jsx:13-17,41-56`；`save-status.css:25-33` |
| 16 | 作品标题输入 | 内联输入：无边框常态 + hover 1dp outline + focus 2dp primary | hover/focus 仅改背景色，无 outline；字号 0.8125rem（非 MD3 档位） | hover `inset 0 0 0 1px outline`；focus `inset 0 0 0 2px primary`；字号归位 label-large 0.875rem | `project-title-input.css:48-56`、`58-66` |
| 17 | 输入框过渡 | 动效 token 化 | `0.2s ease` | `var(--surge-motion-duration-short4) var(--surge-motion-easing-standard)` | `project-title-input.css:43-45` |
| 18 | 菜单图标列对齐 | 24dp 图标列 | 色板 22px，与 24px 图标列错位半像素 | 1em（随 mdui icon slot 的 1.5rem=24px 自动对齐） | `settings-menu.css:51-58` |
| 19 | 菜单选中态 | 单选菜单：primary 状态层 + 尾部选中图标 | 「模式」菜单手写 `{'✓'}` + `.inactive{opacity:0}` 假选中 | `selects="single"` + `selectedIcon="check"` + `value` 驱动 | `menu-bar.jsx:987-1005` |
| 20 | 语义正确性（顺带修复的既存缺陷） | 无选中项时不选中任何行 | 时间旅行处于 NOW/2020 之外的 5 种模式时，仍显示「普通模式」为选中 | `getActiveMode()` 返回 `''`，正确呈无选中 | `menu-bar.jsx:422-431` |
| 21 | 色板跟随 | 换色板/暗色全站生效 | 内联 fallback 会静默劫持暗色/非默认色板 | 零内联 fallback，全部走 --surge-* | 自写校验脚本：31 个引用 0 未定义 / 0 fallback / 0 hex / 0 直读 --mdui-* |
| 22 | 响应式折叠 | ≤1124px 视觉隐藏标签 | 已符合（原有实现正确） | 保持不变 | `menu-bar.css:275-293`、`settings-menu.css:28-43` |

## 二、功能保留清单（逐项核对，均未改动）

- 文件 / 编辑 / 插件（addons）/ 高级（settings-modal）/ 模式 菜单：保留
- Settings 菜单 + 语言子菜单 + 主题三级子菜单（`tw-surge-theme.jsx` / `tw-theme-accent.jsx` / `tw-theme-blocks.jsx` / `tw-menu-bar-alignment.jsx`）：保留
- 作品标题输入（`project-title-input.jsx`）：**未改动**，仅其 CSS 视觉；布局属性（width:100% / flex-grow / title-field-growable）逐条保持原值
- 保存状态（`tw-save-status.jsx`）：保留（仅把文案包一层 span 做排版）
- 编译器警告菜单、About 菜单、Remix / 分享 / 社区 / See Inside / Feedback 按钮：保留
- 菜单开合动效：保留（`menu-bar-inner` 的 translateX 过渡仍在，缓动换成 MD3 emphasized token）
- i18n：**未新增、未删除、未改 id/description**；`defineMessages`/`FormattedMessage` 全部保持静态可求值

## 三、验证方式与结果

| 验证 | 命令 | 结果 |
|---|---|---|
| token 契约 | `node src/lib/mdui-theme/check-tokens.mjs` | exit 0 — 8 palettes / 592 colour tokens / default "orange" |
| 语法与规范 | `node node_modules/eslint/bin/eslint.js src/components/menu-bar --ext .js,.jsx` | exit 0，零输出 |
| token 引用自查 | 自写脚本交叉比对 tokens.css | 31 个 --surge-* 引用，0 未定义 / 0 fallback / 0 hex / 0 绕过契约 |
| 编译产物 | 抓 `http://127.0.0.1:8601/js/editor.js` | 新规则全部在产物中；`.menu-bar_menu-bar_1gLUp{...height:var(--surge-menu-bar-height);flex-shrink:0...}` 与 `.menu-bar_menu-bar_1gLUp mdui-menu{--shape-corner:var(--surge-shape-corner-small)})` 逐字确认 |
| 全仓门禁 | `node node_modules/eslint/bin/eslint.js . --ext .js,.jsx` | **exit 1（26 errors）**，其中 25 个不在本任务范围（仓库根 `capture-tests.js`/`run-verify.js`，mtime 2026-08-25），本任务引入的 1 个已修复 |

## 四、Lead 截图实测结论（CDP，已眼见为实）

| 项 | 实测 | 结论 |
|---|---|---|
| 菜单栏高度 | `getBoundingClientRect() = {x:0,y:0,w:1422,h:64}` | ✅ 64px，未被上级 flex 压回 |
| 控件垂直居中 | 控件项 `{x:4,y:12,w:122,h:40}` | ✅ 上下各 12px，居中 |
| 下拉菜单圆角 | 8px | ✅ 与实现一致 |
| 菜单栏阴影 | level1 | ✅ |
| 主色 | 珊瑚红/粉（非 Surge 橙） | ⚠️ 色板判定路径问题，**归 task-1**，非本任务 |
| 深色模式样本 | 两张 png 逐字节相同（均 128754 B） | ⚠️ 样本无效，Lead 改用媒体模拟重拍 |

## 五、Lead 裁决记录

**48dp 触达区：选「明确接受 40dp」，本轮不放大。** 理由：桌面编辑器以鼠标为主，64dp 顶栏内保持 40dp 视觉密度正确；强行放大到 48dp 会把顶栏挤满，收益低于代价。该偏离已按要求写入 `menu-bar.css` 头部注释（含「为何不是一行改动」的技术细节），verifier 可直接引用。全站命中区另立 task-7（md3-foundation）。

## 六、遗留风险与待决项

1. **48dp 触达区**：已按 Lead 裁决记为**已知且接受的偏离**，非缺陷。详见 `menu-bar.css` 头部。
2. **compact-editor addon 兼容**：已在 task-8 内做防御（属性对方案，`min-height` 兜底 `height`），addon 开启时菜单栏仍为 64px。见 `test-evidence/ui-audit/task-8-addon-compat.md`。
3. **全仓 lint 门禁**：根目录两个临时 playwright 脚本已被写入 `.eslintignore`（非本任务修改），`node node_modules/eslint/bin/eslint.js . --ext .js,.jsx` → **exit 0**。
4. **高度联动已闭环**：`account-nav.css` 由 md3-foundation 按 Lead 裁定改为 `var(--surge-menu-bar-height, 4rem)`，与菜单栏同源，不会错位。
5. **死类名**：`menu-bar_hoverable` / `menu-bar_tutorials-label` / `menu-bar_feedback-link_` 三个被 addon 依赖的类名在本任务前就已不存在，相关 addon 规则为空操作（非本次回归）。已在 `menu-bar.css` 头部备案，未擅自恢复。
6. **视觉交互态**：下拉展开、二级菜单展开的截图仍待 Lead 补充（本轮只覆盖静态首页）。
