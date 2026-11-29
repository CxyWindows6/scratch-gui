# scratch-gui/src/components — AGENTS.md

> 本文件只做指针：改组件前按顺序读下面的正文。

## 阅读顺序
1. `scratch-gui/docs/ProjectOverview.md` — 当前 UI 使用 React 原生控件、react-tabs 与 react-modal；MDUI 包装层与专属主题桥已移除。
2. `scratch-gui/src/lib/themes/` — 保留 light / dark / midnight / ember 四种 GUI 主题、预设及自定义 accent、积木主题与偏好持久化。
3. `scratch-gui/docs/AGENTS.md` — 对应组件的 md3 审计索引；这些审计、根层 `docs/MaterialDesign.md` 的 MDUI 规则仅供回溯历史，非现行组件契约或门禁。

## 验证
- 构建与测试按 `scratch-gui/test/AGENTS.md` 的现行命令；根层 `docs/BuildAndVerify.md` 中的旧 MDUI 令牌检查指向已删除脚本，仅属历史门禁。
- 改完界面怎么证明生效（CDP 探针 / 截图 / 像素复核）：根层 `docs/VerificationPlaybook.md`。

## addon 与组件的接缝
- 顶部标签条使用 react-tabs 的原生 `ul` / `li`，addon 直接匹配现有 tab-list 类名；旧 MDUI 锚点兼容方案保留在 `scratch-gui/docs/addons-tablist-selector-proposal.md`，仅作历史参考。
- 当前对话框由 `scratch-gui/src/components/modal/modal.jsx` 的 react-modal 与 `scratch-gui/src/components/modal/modal.css` 实现；旧具名 slot 规则见历史 `scratch-gui/docs/md3-dialogs-audit.md`。
