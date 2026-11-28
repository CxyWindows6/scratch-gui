# scratch-gui/src/components — AGENTS.md

> 本文件只做指针：改组件前按顺序读下面的正文。

## 阅读顺序
1. 根层 `docs/MaterialDesign.md` — mdui 行为事实（具名 slot、文案投影、tabs 无键盘/ARIA、遮罩用 scrim）、令牌契约入口、CSS Modules `:global`、addon 样式注入顺序、「写了但没生效」缺陷类与护栏。
2. `scratch-gui/src/lib/mdui-theme/README.md` — 令牌契约正文：`--surge-*` 是应用 API、`--mdui-*` 属于库、色板/明暗双轴、bridge 设计、品牌色事故复盘。
3. 对应组件的 md3 审计正文（索引在 `scratch-gui/docs/AGENTS.md`）：modal / prompt / alerts / 设置与字体弹窗 → `scratch-gui/docs/md3-dialogs-audit.md`；顶部标签页 → `scratch-gui/docs/md3-tabs-audit.md`；菜单栏 → `scratch-gui/docs/md3-task-2-menu-bar.md`；sprite-info / stage-selector / asset-panel / stage-header → `scratch-gui/docs/md3-task-6-panels.md`。
4. 具体 mdui 组件 API（属性/事件/slot/CSS part）：`scratch-gui/.dsh/skills/mdui/SKILL.md` 是索引，细节 webfetch 官方 `.md` 页面，以抓到的官方文档为准。

## 令牌门禁（纯 node，无浏览器）
- 改 `--surge-*`、`tokens.css`、`palettes.css`、`overrides.css` 任一处后，在 `scratch-gui` 下跑 `node src/lib/mdui-theme/check-tokens.mjs`。
- 它编排契约断言并调用 `scratch-gui/src/lib/mdui-theme/check-cascade.mjs`（真实级联解析，含 `setColorScheme()` 注入样式的对照）与 `scratch-gui/src/lib/mdui-theme/check-a11y.mjs`（48dp 命中区算术、reduced-motion 收敛）。值写对但输给更晚/更具体的规则，属于它专门抓的一类。
- 改品牌色走 one-seed：改 `check-tokens.mjs` 里的 `SEEDS` → `--write` 重新生成 → 再跑校验；完整步骤在令牌契约正文里。
- 改完界面怎么证明生效（CDP 探针 / 截图 / 像素复核）：根层 `docs/VerificationPlaybook.md`。

## addon 与组件的接缝
- 顶部标签条的 addon 挂载锚点是 `<mdui-tabs data-sa-tab-list>`，兼容层在 `scratch-gui/src/addons/api.js`（`resolveAddonSelector` / `getTabStrip()`）；来历见 `scratch-gui/docs/addons-tablist-selector-proposal.md`。
- 对话框解剖与具名 slot 的硬约束写在 `scratch-gui/src/components/modal/modal.css` 文件头，逐条对照见 `scratch-gui/docs/md3-dialogs-audit.md`。
