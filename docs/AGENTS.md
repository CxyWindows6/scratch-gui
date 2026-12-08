# scratch-gui/docs — AGENTS.md

> 本文件只做指针：docs/ 下每份正文是什么、谁读、何时读。

## 项目正文（先读这份）
- `scratch-gui/docs/ProjectOverview.md` — 项目身份与 fork 血统、`tw-*` 前缀来历、Redux 项目加载状态机是真源、addon 同步边界、当前 React UI 与 themes 体系、发布分支规则、测试栈事实、gui 特有 git 事实。做任何非琐碎改动前读。
- `scratch-gui/docs/vectora-integration.md` — SVG 服装编辑替换为内嵌 Vectora 的边界、VM 同步、保真与 i18n 链路、push 清单。改服装编辑器或同步译文前读。
- `scratch-gui/docs/vectora-handover.md` — 交接正文：已完成/已验证、未完成项、本机 npm 与 l10n 的坑、push 状态、接手第一步。接手这个改动先读。

## MD3 改造审计（仅历史参考，非现行门禁）
- `scratch-gui/docs/md3-final-report.md` — 弹窗体系与标签页 MD3 化的终稿：改动文件清单、MD3 条款依据、遗留项。想知道「当初为什么这样改」从这里进。
- `scratch-gui/docs/md3-dialogs-audit.md` — modal / prompt / slider-prompt / alerts / tw-settings-modal / tw-fonts-modal 的逐条对照。回溯这些组件的 MD3 改造时读。
- `scratch-gui/docs/md3-tabs-audit.md` — gui.jsx 顶部标签页改造的逐条对照，含 flex 折行回归的根因与修法。回溯 `scratch-gui/src/components/gui/` 的 MD3 改造时读。
- `scratch-gui/docs/addons-tablist-selector-proposal.md` — 标签条 addon 落点方案与风险评估（当时已实施，MDUI 兼容层现已移除）。回溯旧选择器方案时读。
- `scratch-gui/docs/md3-task-2-menu-bar.md` — 菜单栏 MD3 逐条对照（顶栏高度、菜单、状态层、标题输入）。回溯 `scratch-gui/src/components/menu-bar/` 的 MD3 改造时读。
- `scratch-gui/docs/md3-task-6-panels.md` — sprite-info / stage-selector / asset-panel / stage-header 的差距判定与处理。回溯这四个面板的 MD3 改造时读。

## 图表
- `scratch-gui/docs/project_state_diagram.svg`、`scratch-gui/docs/project_state_example.png` — 项目加载状态机示意，读 `project-state.js` 时对照。
