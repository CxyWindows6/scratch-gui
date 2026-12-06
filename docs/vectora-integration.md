# Vectora 矢量服装编辑器集成

> 2026-12-06 重构。矢量（SVG）服装编辑由内嵌 Vectora 接管；位图仍由 scratch-paint 编辑，但继承同一套 Scratch 主题 token 与紧凑面板语言。

## 边界

- 入口：`src/containers/paint-editor-wrapper.jsx`。
- `imageFormat === 'svg'`：渲染 `src/containers/vectora-editor.jsx`。
- 其他格式（png/jpg 等）：继续渲染 `scratch-paint`，不改变像素编辑能力。
- Vectora 静态资产：`static/vectora/index.html`，构建后位于 `/vectora/index.html`。

## 同步链路

1. `PaintEditorWrapper` 用 `sanitizeSvg.sanitizeSvgText` 清洗服装 SVG。
2. `VectoraEditor` 在 iframe 内调用 `V.importSVG`，把 SVG 转为 Vectora 文档；画板固定为 `0 0 width height`，背景透明。
3. Vectora 的 `store` 在 `commit` / `history` 时防抖 180ms，调用 `V.svgExport(..., {transparent, width, height, viewBox})`。
4. 导出结果经 `fontInlineFn` 内联 Scratch 字体后，通过 `vm.updateSvg(costumeIndex, svg, rotationCenterX, rotationCenterY)` 写回 VM。
5. 旋转中心从服装属性读取并保持不变；不随内容包围盒变化，避免 Scratch 角色位置漂移。

## 保真

`prepareSvg` 在导入前把 `filter` / `mask` / `clip-path` 等 Vectora 不支持的构造从转换树中摘出，原样保留在导出的 SVG 末尾；同时保留 `filter/mask/clipPath/pattern/foreignObject` 定义与 `<style>`。这是“尽量保留、不可编辑”的合并策略，不是完整 SVG/CSS 保真。

## 主题与 i18n

- `VectoraEditor` 从父文档读取 Scratch CSS 变量（`--looks-secondary`、`--text-primary`、`--assets-background` 等），写入 iframe 的 `--accent` / `--panel` / `--bg` 等，浅色/深色与编辑器一致。
- Scratch 自定义字体以 `@font-face` Blob URL 注入 iframe；导出时仍走 `inlineSvgFonts`。
- React 文案使用 `defineMessages`，ID 为 `gui.vectoraEditor.*`；en / zh-cn / zh-tw 词条在 `scratch-l10n/editor/interface/`，白名单在 `scratch-l10n/scripts/tw-all-used-ids.json`。
- Vectora 内置 chrome 在 zh 语言下由 `localizeChrome()` 翻译菜单、命令、工具名和顶部标签；V 品牌标志在 Scratch 模式隐藏。

## 验证

- 构建：`cd scratch-gui && npm run build`。
- 截图证据：`scratch-gui/test-evidence/vectora-07-final-light.png`（浅色）、`vectora-03-edit.png`（编辑回写）、`vectora-06-undo.png`（撤销回写）。
- 已实测：造型面板内嵌、Vectora 绘制→VM 资产 ID 变化、撤销→VM 资产回退、旋转中心不变、深浅主题、中文 chrome、V 标志移除。
- 已知限制：Vectora 不支持完整 SVG/CSS（滤镜、遮罩、图案、文本排版细节）；这些构造按上面的只读合并策略保留。位图编辑器保留 scratch-paint，未重写像素工具。

## Push 清单

1. `scratch-gui`：`src/containers/vectora-editor.jsx`、`vectora-editor.css`、`paint-editor-wrapper.jsx`、`static/vectora/index.html`、本文件与 `docs/AGENTS.md` 指针。
2. `scratch-l10n`：`editor/interface/{en,zh-cn,zh-tw}.json`、`scripts/tw-all-used-ids.json`、重建后的 `locales/*-msgs.js` 与 `dist/*`。
3. 顺序：先推 `scratch-l10n` 的 `new`，再回 `scratch-gui` 跑 `npm update @turbowarp/scratch-l10n --force` 更新 lockfile，最后推 `scratch-gui`。
4. 不要提交 `test-evidence/*.png` 之外的临时探针；`translations/messages/src/` 是本地提取产物，按现有仓库习惯不入库。
