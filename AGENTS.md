# scratch-gui — AGENTS.md

> 本文件只做指针。正文在 `scratch-gui/docs/` 与根层 `docs/` 下，按需读。

## 本仓库是什么
Surge Editor 的编辑器应用本体：Scratch 3.0 GUI 的 TurboWarp fork（React 16 + webpack 4）。项目身份、fork 血统、状态机、addon 边界见 `scratch-gui/docs/ProjectOverview.md`。

## 常驻规则（永远成立）
- 当前 UI 使用 React 原生控件、react-tabs / react-modal 与 `scratch-gui/src/lib/themes/`；MDUI 包装层与专属主题桥已移除。根层 `docs/MaterialDesign.md` 的 MDUI 约束仅作历史参考，现行事实见 `scratch-gui/docs/ProjectOverview.md`。
- 构建/测试命令与门禁见根层 `docs/BuildAndVerify.md`；部署/发布/gh-pages 见 `scratch-gui/.dsh/skills/env-network/SKILL.md`。
- 上游同步、远程与推送策略见根层 `docs/Repositories.md`（本 fork 只推 origin main）。
- 译文链路见根层 `docs/TranslationPipeline.md`；本仓库消费 fork 包 `@turbowarp/scratch-l10n`。
- Windows 宿主实测约束见根层 `docs/WindowsHost.md`。
- 长跑的 dev server 用后台任务起，收尾按端口清理进程，做法见 `scratch-gui/.dsh/skills/env-workflow/SKILL.md`。
- 源码改动落在 `scratch-gui/src/`、`scratch-gui/webpack.config.js`、`scratch-gui/static/`、`scratch-gui/test/`；`scratch-gui/build/` 与 `scratch-gui/dist/` 是 webpack 产物，`scratch-gui/src/addons/generated/` 是 `scratch-gui/src/addons/pull.js` 产物。

## 目录指针
- 本仓库 docs 索引：`scratch-gui/docs/AGENTS.md` —— 先看它，再决定读哪份正文。

## 本目录下的 AGENTS.md
Open the AGENTS.md contained **directly** in that directory — not a parent's.
- `scratch-gui/docs/` — docs 索引（每份正文是什么、何时读）。
- `scratch-gui/src/` — 源码层约束（其下再列 `scratch-gui/src/components/`、`scratch-gui/src/addons/`）。
- `scratch-gui/test/` — 测试栈事实与门禁。
