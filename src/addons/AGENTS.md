# scratch-gui/src/addons — AGENTS.md

> 本文件只做指针。addon 系统的项目级背景见 `scratch-gui/docs/ProjectOverview.md`。

## 同步边界（这里唯一的硬约束）
- `scratch-gui/src/addons/pull.js` 从 `TurboWarp/addons`（分支 `tw`，`git clone --depth=1`）取回上游，然后 rimraf 重建 `scratch-gui/src/addons/addons/`、`scratch-gui/src/addons/addons-l10n/`、`scratch-gui/src/addons/addons-l10n-settings/`、`scratch-gui/src/addons/libraries/`、`scratch-gui/src/addons/generated/`，并做正则自动改写：`addon.self.dir` / `addon.self.lib` → `getResource()`、补 `EventTarget` polyfill、拷贝被 import 的 libraries、按 `normalizeManifest` 裁剪 manifest（tags 白名单、动态启用恒开、userscripts 只留 projects 匹配）。
- 所以本地适配写在同步范围之外：`scratch-gui/src/addons/api.js`（内核 + 兼容层）、`scratch-gui/src/addons/settings/`、`scratch-gui/src/addons/conditional-style.js`。重跑 `scratch-gui/src/addons/pull.js` 会把上述生成目录整体换成上游版本（这些目录在 git 里是跟踪状态，重跑后会出现大片改动）。
- 兼容层范例：标签条锚点 `resolveAddonSelector` / `getTabStrip()`（`scratch-gui/src/addons/api.js`）把 addon 的旧类名选择器映射到 `<mdui-tabs data-sa-tab-list>`，且仅在新锚点存在时替换；来历与风险评估见 `scratch-gui/docs/addons-tablist-selector-proposal.md`。
- `scratch-gui/src/addons/addons.js` 只是 `pull.js` 的输入清单（`addons` / `newAddons`），运行时读生成目录。

## generated/ 产物清单
- `addon-entries.js` — addon 运行时入口的懒加载表：按 manifest 的 `enabledByDefault` / `editorOnly` 决定 lazy-require 还是 lazy-import，以及 chunk 名（默认启用的合到 `addon-default-entry`）。
- `addon-manifests.js` — manifest 的 eager import 表（settings 页要用）。
- `l10n-entries.js`、`l10n-settings-entries.js` — 语言包的懒加载 / 懒 require 表。
- `upstream-meta.json` — 记录同步到的上游 commit（`git rev-parse --short HEAD`）。

## 样式注入顺序
- `scratch-gui/src/addons/conditional-style.js` 在模块加载时创建 `.addons-styles` 容器并 `appendChild` 到 `document.body` 末尾，文件头注释写明原因：优先级高于 `<head>` 里的样式与暗色主题（暗色主题追加在 body 开头）。
- 每个 addon 的 userstyle 是独立 `<style class="scratch-addons-style" data-precedence=N>`，启用条件变化时按 precedence 插入容器内的位置；同特异性下 addon 样式晚于应用样式。
