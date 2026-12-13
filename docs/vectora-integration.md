# Vectora 矢量服装编辑器集成

> 2026-12-09 更新。矢量（SVG）服装编辑由内嵌 Vectora 接管；位图仍由 scratch-paint 编辑，
> 但壳层已按同一套 Vectora 排版语言重做（左工具栏 + 顶部控制条 + 右侧属性），并继承同一套 Scratch 主题 token。
> 2026-12-10 复核：位图壳改动已随 scratch-paint `550c2c9` 推至 `origin/develop`，并由 scratch-gui `e4a4572` 锁定进 lockfile；下文「位图编辑器外壳」与「Push 清单」按已完成状态更新。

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

## 位图编辑器外壳（Vectora 化，2026-12-09）

位图（png/jpg）服装仍由 scratch-paint 编辑，但壳层布局已对齐 Vectora：

- **左侧 48px 图标工具栏**：位图为 选择/笔刷/橡皮/填充/矩形/椭圆/直线/文字 八个模式按钮
  （`bit-select`、`bit-brush`、…容器原样复用，仅 `tool-select-base.css` 改为窄栏尺寸，选中态用 `--looks-secondary`）。
- **顶部 40px 细控制条**：造型名输入 + 撤销/重做（FixedTools）｜填充色块（矢量另有描边色块与描边宽度）+ 不透明度滑块｜缩放三键 + 主题切换 + 「转换为矢量/位图」。
- **右侧 168px 属性区**：按模式承载细节控件（ModeTools）——位图选择模式的复制/粘贴/删除/水平垂直翻转，笔刷/橡皮尺寸，矩形/椭圆的填充/描边切换与描边粗细，文字的字体下拉；窄面板（≤560px）自动隐藏。
- **主题 token**：壳层颜色全部走 `--looks-secondary`（强调）、`--assets-background`（画布/输入框底）、`--text-primary`、`--ui-secondary`（面板）、`--ui-tertiary`（边框/分隔），深浅主题（lumen/onyx/hearth）均正确；`var()` 回退值只在 scratch-paint 独立使用时生效。画布元素背景（`paper-canvas.css`）也改为 `--assets-background` token。
- **不透明度滑块**（新增 `fill-opacity-indicator` 容器/组件）：改的是当前填充色的 alpha，语义与取色器一致——立即应用到选区（`applyColorToSelection`），拖动结束提交一条撤销步（`onUpdateImage()`）；不触碰任何绘图工具逻辑。
- **未动**：paper.js 工具逻辑、选区/图层语义（scratch-paint 本无用户图层）、撤销重做栈、缩放/滚动（ScrollableCanvas）、取色器与吸管、转换为矢量/位图链路。

改动文件（scratch-paint 仓库，已提交 `550c2c9`）：`src/components/paint-editor/paint-editor.jsx`、
`paint-editor.css`、`src/components/{color-button,fixed-tools,mode-tools,tool-select-base}/*.css`、
`src/containers/paper-canvas.css`、新增 `src/components/fill-opacity-indicator/`、`src/containers/fill-opacity-indicator.jsx`。
scratch-gui 构建经 `package.json` 的 `github:CxyWindows6/scratch-paint#develop` 与 lock 锁定的 `550c2c9` 进入（browser 字段指向包内 src）；本地先行验证仍可经 `node_modules/scratch-paint/src` 同步副本。

验证：`scratch-gui npm run build` 与 `npm run test:unit`（49/49）通过；位图界面深/浅截图在
`scratch-gui/test-evidence/bitmap-editor-light.png` / `bitmap-editor-dark.png`，探针在工作区根
`test-evidence/ui-audit/evals/bitmap-*.js`（GPU 加速 headless Chrome + CDP 截取）。

## 验证

- 构建：`cd scratch-gui && npm run build`。
- 截图证据（已入库跟踪）：`scratch-gui/test-evidence/vectora-08-final-light.png`（浅色）、`vectora-09-final-dark.png`（深色）、`vectora-10-convert-bitmap.png`（转位图）、`vectora-03-edit.png`（编辑回写）、`vectora-06-undo.png`（撤销回写）。
- 已实测：造型面板内嵌、Vectora 绘制→VM 资产 ID 变化、撤销→VM 资产回退、旋转中心不变、深浅主题、中文 chrome、V 标志移除。
- 已知限制：Vectora 不支持完整 SVG/CSS（滤镜、遮罩、图案、文本排版细节）；这些构造按上面的只读合并策略保留。位图编辑器保留 scratch-paint，未重写像素工具。

## Push 清单

1. 已完成：`scratch-paint` `550c2c9` 已推 `origin/develop` 并与本地 HEAD 一致；GUI 侧 lock 已锁定该提交（`e4a4572`，2026-12-09）。
2. 已完成：`scratch-gui` `1ec342c`（Vectora 接入，含 `vectora-editor.jsx`/`vectora-editor.css`/`paint-editor-wrapper.jsx`/`static/vectora/index.html`）及后续本地化、转位图恢复与位图壳记录提交已推 `origin/main`（HEAD `e4a4572`，2026-12-09）。
3. 已完成：`scratch-l10n` `45f818dd` 已推 `origin/new`（含 `editor/interface/{en,zh-cn,zh-tw}.json`、`scripts/tw-all-used-ids.json` 与重建产物），GUI lock 已由 `0b32fbf` 锁定该提交。
4. 顺序：先推 `scratch-l10n` 的 `new`，再回 `scratch-gui` 跑 `npm update @turbowarp/scratch-l10n --force` 更新 lockfile，最后推 `scratch-gui`。
5. 证据截图已随 `8f38886` 入库（`test-evidence/vectora-*.png` 与两张 `bitmap-editor-*.png`）；探针位于工作区根 `test-evidence/ui-audit/`；`translations/messages/src/` 保持本地提取产物属性，按现有仓库习惯不入库。
