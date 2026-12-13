# 交接：Vectora 接管 Scratch 矢量服装编辑

> 本文是**交接正文**：改动是什么、已验证行为、未完成项、必须知道的坑、接手第一步。
> 集成细节（同步链路、保真策略）见同目录 `vectora-integration.md`。

## 一、这是什么改动

scratch-gui 原本用 scratch-paint 编辑所有服装。本次把**矢量（SVG）服装**的编辑整体换成仓库里的 Vectora 矢量编辑器（`static/vectora/index.html`，约 5400 行单文件应用），**原位嵌入服装面板**；位图服装仍走 scratch-paint。

- 入口分流：`src/containers/paint-editor-wrapper.jsx`，`imageFormat === 'svg'` 时渲染 `VectoraEditor`。
- 桥接组件：`src/containers/vectora-editor.jsx`（约 635 行）+ `vectora-editor.css`。
- Vectora 资产：`static/vectora/index.html`，构建后位于 `/vectora/index.html`。

## 二、当前状态

三仓均已提交并推送，gui 的 `package-lock.json` 锁定 l10n `45f818dd` 与 paint `550c2c9`。证据截图在 `scratch-gui/test-evidence/`（`vectora-*.png`、`bitmap-editor-*.png`），位图外壳的深/浅截图与验证状态见 `vectora-integration.md`「位图编辑器外壳」一节。

### 验证过的行为

- 造型面板内嵌 Vectora，选中 SVG 造型即进入；切换造型会重新导入。
- Vectora 里绘制 → 180ms 防抖导出 → `vm.updateSvg` → 服装 `assetId` 变化、舞台/缩略图刷新。
- 撤销 → VM 资产回退（实测 `assetId` 变化且新增图形消失）。
- 旋转中心读取服装属性并保持不变，不随内容包围盒漂移；画布上有十字标记。
- 浅色/深色跟随 Scratch 主题 token（`--looks-secondary`、`--assets-background` 等）。
- 中文 chrome：菜单、命令、工具名、描边/不透明度、状态栏、右键菜单、选区计数、画布提示。
- V 品牌标志在 Scratch 模式隐藏；File/Window/Help 等冲突菜单隐藏。
- 位图入口已恢复：Vectora 画布左下角有「转换为位图」（复用 `paint.paintEditor.bitmap` 译文），
  按 2 倍分辨率栅格化并就地改写服装；换格式后编辑器会自动在 Vectora / scratch-paint 之间切换
  （`PaintEditorWrapper.shouldComponentUpdate` 已纳入 `imageFormat`）。位图侧的「转换为矢量图」反之进入 Vectora。
- 位图壳 Vectora 化：构建与位图界面深/浅截图证据见 `vectora-integration.md`「位图编辑器外壳」一节。
- 证据截图：`scratch-gui/test-evidence/vectora-08-final-light.png`、`vectora-09-final-dark.png`、`vectora-03-edit.png`、`vectora-06-undo.png`、`vectora-04-bitmap.png`。

## 三、未完成项（接手后优先做）

1. **SVG 保真是“只读保留”**。`prepareSvg` 把 `<defs>`、`filter/mask/clipPath/pattern/foreignObject`、`<style>` 从转换树摘出，导出时原样拼回。这些元素不能在 Vectora 里编辑；文本排版、CSS 级联、复杂遮罩仍是近似。
2. **l10n 校验仍红**。`cd scratch-l10n && npm run validate:interface` 报 `zh-cn has a different number of message keys 592 !== 530`：既有 62 条 `tw.*` / `surge.*` 词条只在中文里，属于本次改动前就存在的不一致，未处理。
3. **`npm run i18n:src` 提取失败（既有问题）**：`gui.menuBar.downloadToComputer` 在 `menu-bar.jsx` 与 `tw-save-status.jsx` 各定义一次，`build-i18n-src` 直接抛 duplicate。新增文案的提取文件能正常生成，但整条命令 exit 1。
4. **Vectora 里仍有少量英文**：坐标轴标尺、`Enter`/`Esc` 之类的说明文本、诊断弹窗等低频位置。

## 四、必须知道的坑

### 1. 线上能显示中文，不代表 l10n 通了

线上构建（Cloudflare Pages，`deploy-pages.yml`）跑 `npm ci`，再 `npm install github:CxyWindows6/scratch-vm#surge-editor --force`。**Vectora 的中文来自源码里的 `localizeChrome()`，不是来自 l10n**。l10n 只负责 React 包装层的 5 条：loading / errorTitle / importNotes / frameTitle / rotationCenter。所以即使 l10n 没同步，界面看起来也“基本中文”，只有这 5 条会回退英文。

### 2. `npm update @turbowarp/scratch-l10n --force` 在本机失败

原因：npm 11 在准备 git 依赖时会执行 `npm install --force`，被 `EALLOWSCRIPTS`（`--allow-scripts is not allowed in project-scoped installs`）拦住。**这是本机 npm 版本怪癖，不是仓库配置问题，CI 不受影响。**

替代做法：手工把 `package-lock.json` 里该依赖的 `resolved` SHA 改成 `45f818dd…`（已随提交入库，CI 按新 SHA 拉取），本地另把 `scratch-l10n/locales/editor-msgs.js` 复制进 `scratch-gui/node_modules/@turbowarp/scratch-l10n/locales/` 让构建与 lock 一致。本机删 `node_modules` 重装仍会撞 `EALLOWSCRIPTS`，更稳的做法是等 npm 修，或在 `package.json` 加 `allowScripts` 字段。

### 3. 构建耗时

`npm run build` 约 4–6 分钟，建议后台跑（`run_in_background`），不要用前台超时。

### 4. 验证要看对 chunk

l10n 消息在 `build/js/vendors~editor~embed~fullscreen~player.js`，不在 `build/js/editor.js`。用 `grep -rl '正在加载 Vectora' build/js` 才找得到。

### 5. iframe 同源

`static/vectora/index.html` 与编辑器同源，React 侧可直接访问 `iframe.contentWindow.vectora` / `.V` 做桥接；跨域部署（CDN 分域）会断，需改 postMessage。当前实现依赖同源。

## 五、接手后建议的第一步

```powershell
cd "C:\Users\MSDN\Desktop\code\Surge Editor\scratch-gui"
npm run build            # 后台跑，约 5 分钟
# 起静态服务
python -m http.server 8601 --directory build
# 用现成探针截图（Chrome 需先开 --remote-debugging-port=9334）
# 探针位于工作区根 test-evidence/ui-audit/（相对 scratch-gui 为 ../test-evidence/ui-audit/）
node ../test-evidence/ui-audit/cdp-shot.mjs --port 9334 \
  --url http://127.0.0.1:8601/editor.html --wait 8000 --color-scheme dark \
  --eval-file ../test-evidence/ui-audit/evals/vectora-open-costume.js --sleep 4000 \
  --shot out.png
```

探针说明（均位于工作区根 `test-evidence/ui-audit/evals/`，运行脚本为同目录 `cdp-shot.mjs`）：`vectora-open-costume.js` 点开“造型”标签；`vectora-probe.js` / `vectora-final-probe.js` 读 iframe 内部状态；`vectora-clear-theme.js` 清 localStorage 后重载，用于切换深浅色。
