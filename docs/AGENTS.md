# scratch-gui/docs — AGENTS.md

> 本文件只做指针：docs/ 下每份正文是什么、谁读、何时读。

## 项目正文（先读这份）
- `scratch-gui/docs/ProjectOverview.md` — 项目身份与 fork 血统、`tw-*` 前缀来历、Redux 项目加载状态机是真源、addon 同步边界、当前 React UI 与 themes 体系、发布分支规则、测试栈事实、gui 特有 git 事实。做任何非琐碎改动前读。
- `scratch-gui/docs/vectora-integration.md` — SVG 服装编辑替换为内嵌 Vectora 的边界、VM 同步、保真与 i18n 链路、push 清单。改服装编辑器或同步译文前读。
- `scratch-gui/docs/vectora-handover.md` — 交接正文：已完成/已验证、未完成项、本机 npm 与 l10n 的坑、push 状态、接手第一步。接手这个改动先读。
- `scratch-gui/docs/ui-rewrite-plan.md` — 侧栏工作台重构计划（第二轮，2026-12-11 盘问锁定）：约 20% 侧栏拓扑、页面级规格、A/B 双主题令牌与纯黑纯白禁用铁律、六阶段执行计划；阶段 1 已落地，执行记录见其 §1.7。
- `scratch-gui/docs/ui-rewrite-handoff.md` — UI 重做交接正文：已锁规格速览、阶段 1 与插件独立页的已完成/未完成边界、脏树与运行时警告、下一步施工顺序、请用户准备的参照图片清单（P0/P1/P2）。接手布局重写或插件内嵌前先读。


## 图表
- `scratch-gui/docs/project_state_diagram.svg`、`scratch-gui/docs/project_state_example.png` — 项目加载状态机示意，读 `project-state.js` 时对照。
