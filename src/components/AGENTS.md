# scratch-gui/src/components — AGENTS.md

> 本文件只做指针：改组件前按顺序读下面的正文。

## 阅读顺序
1. `scratch-gui/docs/ProjectOverview.md` — 当前 UI 使用 React 原生控件、react-tabs 与 react-modal；MDUI 包装层与专属主题桥已移除。
2. `scratch-gui/src/lib/themes/` — 保留 lumen / onyx / hearth 三种 GUI 主题、预设及自定义 accent、积木主题与偏好持久化。
3. `scratch-gui/docs/AGENTS.md` — 本仓 docs 索引（ProjectOverview、Vectora 两份、ui-rewrite-plan）。

## 验证
- 构建与测试按 `scratch-gui/test/AGENTS.md` 的现行命令；根层 `docs/BuildAndVerify.md` 的 GUI 主题门禁现行条目是 `test:unit` 中的原生 UI 回归测试，旧 MDUI 令牌检查已随删除的脚本退场。
- 改完界面怎么证明生效（CDP 探针 / 截图 / 像素复核）：根层 `docs/VerificationPlaybook.md`。

## addon 与组件的接缝
- 顶部标签条使用 react-tabs 的原生 `ul` / `li`，addon 直接匹配现有 tab-list 类名。
- 当前对话框由 `scratch-gui/src/components/modal/modal.jsx` 的 react-modal 与 `scratch-gui/src/components/modal/modal.css` 实现。
