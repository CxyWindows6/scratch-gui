# Surge Editor / scratch-gui — 项目总览

> 本文件是正文，记录「读代码推不出来」的项目事实：外部约束、实测结论、踩过的坑、设计决策理由。
> 文件地图、命令表、依赖版本从源码与 `package.json` 读，不抄在这里。

## 项目身份与 fork 血统

- 本仓库是 Surge Editor 的编辑器应用本体：基于 Scratch 3.0 GUI 的 TurboWarp fork。库入口 `src/index.js`，站点入口 `src/playground/*.jsx`（editor / player / fullscreen / embed / addon-settings / credits）。
- 品牌以 `src/lib/brand.js` 为真源：`APP_NAME: 'Surge Editor'`。webpack 用这个值生成所有 html 的标题，改品牌名只改这一处（文件头的 CommonJS 注释是历史遗留，构建脚本按 CJS 读它）。
- 文件前缀的来历：`tw-*` 是 TurboWarp 上游引入的命名，`scratch-*` 来自 MIT 原生，`surge-*` 是本 fork 自留层（历史 `mdui-*` 包装层已移除）。同步上游时按前缀判断冲突归属——`tw-*` 的冲突多来自 TurboWarp 自身演进，`surge-*` 的冲突是本 fork 决策。
- 依赖走 fork：`package.json` 里 `scratch-vm` 指向 `github:CxyWindows6/scratch-vm#surge-editor`，`scratch-blocks` 指向 `#develop-builds`，`scratch-paint`、`scratch-render`、`scratch-audio` 指向各自 `#develop`，`@turbowarp/scratch-l10n` 指向 `github:CxyWindows6/scratch-l10n#new`；分支名保持浮动，实际提交由 `package-lock.json` 的 `resolved` 锁定，当前锁定值直接读该文件。`npm run update-vm` = `npm install github:CxyWindows6/scratch-vm#surge-editor --no-audit --no-fund`，同步与推送策略见根层 `docs/Repositories.md`。

## Redux 项目状态机是加载流程的真源

- 项目加载/保存/更新不是散落的 if：`src/reducers/project-state.js` 是有限状态机（`LoadingState` 的 keyMirror 集合 + `START_*`/`DONE_*` action）。要回答「现在能不能保存、能不能上传、舞台该不该显示」，读这个 reducer 与对应 selector，而不是某个 UI 组件里的临时 boolean。
- 状态示意：`scratch-gui/docs/project_state_diagram.svg`（另有 `scratch-gui/docs/project_state_example.png`）。`LoadingState.NOT_LOADED` 是冷启动态，`LOADING_VM_FILE_UPLOAD` 被当作「一种特殊的 fetch」处理——这是该文件里显式注释过的设计取舍。

## Addon 系统与 pull.js 同步边界

- `src/addons/` 是内置的 Scratch Addons 内核。`src/addons/pull.js` 从 `TurboWarp/addons`（分支 `tw`，`git clone --depth=1`）取回上游后，rimraf 重建 `addons/`、`addons-l10n/`、`addons-l10n-settings/`、`libraries/`、`generated/`，并用正则做自动改写（`addon.self.dir` → `getResource()`、补 `EventTarget` polyfill、拷贝被引用的 libraries、裁剪 manifest）。所以本地适配写在同步范围之外：`src/addons/api.js`、`src/addons/settings/`、`src/addons/conditional-style.js`。细节见 `scratch-gui/src/addons/AGENTS.md`。
- 运行时 addon 是懒加载的：`src/addons/generated/addon-entries.js` 按 manifest 的 `enabledByDefault` / `editorOnly` 决定进默认 bundle 还是独立 chunk；`src/addons/addons.js` 只作为 `pull.js` 的输入清单存在（文件头自己写明了「运行时不用」）。

## 当前 UI：React 原生控件、themes 与纸面重做

- 控件基底是 React 原生控件、react-tabs 标签页与 react-modal 弹窗。MDUI 包装层、bootstrap 与专属主题桥已移除：`package.json` 无 `mdui` 依赖，`src/lib/mdui-theme/` 与 `src/lib/mdui/` 均已删除，残留仅 `src/lib/themes/themePersistance.js` 的三个 `surge:mdui-*` 旧 localStorage 键（一次性迁移旧主题偏好）与 `src/addons/addons/editor-compact/userstyle.css` 的一条旧注释。
- 界面在 2026-12-11 经一轮纸面重做（第二轮侧栏工作台重构计划见 `scratch-gui/docs/ui-rewrite-plan.md`，2026-12-11 盘问锁定、尚未执行）：菜单与左栏层级、纸面弹窗表面与墨色主按钮、衬线标题、键盘可达的按钮与角色选择、窄点击目标，以及 `src/lib/themes/global-styles.css` 的 `prefers-reduced-motion` 全局规则。
- GUI 主题三套在 `scratch-gui/src/lib/themes/gui/`：`lumen`（浅色，默认）、`onyx`（深色）、`hearth`（深暖色），注册表与默认值在 `src/lib/themes/index.js` 的 `GUI_MAP` / `GUI_DEFAULT`。accent 有预设与自定义色，积木主题三套，偏好持久化在 `themePersistance.js`（现行键 `tw:theme`）。

## 服装编辑器：Vectora 与 scratch-paint

- 矢量（SVG）服装由内嵌 Vectora 接管（2026-12-06 起，提交 `1ec342c`）：入口分流在 `src/containers/paint-editor-wrapper.jsx`（`imageFormat === 'svg'` 渲染 `src/containers/vectora-editor.jsx`），静态资产为 `static/vectora/index.html`。位图服装仍由 `scratch-paint` 编辑，2026-12-09 起壳层按同一 Vectora 排版重做（paint `550c2c9`，gui 锁定见上）。集成边界、保真策略与接手坑见 `scratch-gui/docs/vectora-integration.md` 与 `scratch-gui/docs/vectora-handover.md`。

## 测试栈事实

- 上游提交 `54043cc`（2026-10-31）删除 Jest/Enzyme/Selenium 整套测试基础设施后，测试栈是 Node 内置 `node:test`：`test/register-hooks.mjs` 加载钩子，`npm run test:unit` 跑 `test/**/*.test.mjs`，断言用 `node:assert`。用例文件共两份：`test/addons-settings.test.mjs`（settings store 与 addon 清单），以及原生菜单、自定义颜色和主题持久化的 `test/native-ui-regressions.test.mjs`。`test/` 目录当前只含这两份用例、注册钩子与 AGENTS，共四个文件。
- 依赖里不再有 `jest`、`enzyme`、`enzyme-adapter-react-16`、`react-test-renderer`、`selenium-webdriver`、`chromedriver`。
- 组件级测试若要恢复，需要按新栈重新引入依赖并重写，不要再假设 enzyme 的 `shallow`/`mount` 约定存在。
- 门禁细节见 `scratch-gui/test/AGENTS.md` 与根层 `docs/BuildAndVerify.md`。

## 发布与分支

- 语义化发布用 `scratch-semantic-release-config`（`release.config.js`）：`develop` 是默认 channel，`beta` 是 prerelease，hotfix 通道在该文件里以 `hotfix/REPLACE` 占位名登记、建 hotfix 分支时按模板替换后缀。提交信息遵循 conventional commits（commitlint，见 `commitlint.config.js`）。
- 本 fork 的 `main` 保持真祖先历史：自 `844fc57`（sync Surge Editor fork onto upstream/develop）起，在 upstream/develop 之上叠加自定义提交，因此 `git merge upstream/develop` 可持续、不会产生分叉历史。`backup/pre-sync-main` 是迁移前的单提交快照分支，留作对照。
- 仓库级 git 配置里有 SSH→HTTPS 重写（`url.https://github.com/.insteadof` 两条）：本机没有 SSH key，而 `npm install` 取 `github:` 依赖走 git 协议，删掉这两条会让依赖安装失败。
- 本 checkout 是 shallow clone（`.git/shallow` 有边界提交，远端各分支多为 grafted）：`main` 的祖先链完整，查其他远端分支的历史时按「只有边界之后的提交」来读。
- 已禁用推到上游：`upstream` 的 pushurl 指向 `https://invalid.invalid/dsh-no-push`（双保险，详见根层 `docs/Repositories.md`）。

## 其他正文的位置

- 译文全链路（fork 包构建产物入库、used-ids 白名单坑、运行时合并链）：根层 `docs/TranslationPipeline.md`。本仓库只消费 `@turbowarp/scratch-l10n`，`src/reducers/locales.js` 从这里取 `editor-msgs` 并叠加 `src/lib/tw-translations/` 的历史 `tw.*` 词条。
- 构建/测试命令与产物区别（`build/` 站点 vs `dist/` UMD 库）：根层 `docs/BuildAndVerify.md`。
- Windows 宿主实测约束（pwsh、CRLF、定时器合并、磁盘、管道 EPERM）：根层 `docs/WindowsHost.md`。
- 部署/CI/gh-pages：`scratch-gui/.dsh/skills/env-network/SKILL.md`。
