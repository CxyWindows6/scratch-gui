# Surge Editor / scratch-gui — 项目总览

> 本文件是正文，记录「读代码推不出来」的项目事实：外部约束、实测结论、踩过的坑、设计决策理由。
> 文件地图、命令表、依赖版本从源码与 `package.json` 读，不抄在这里。

## 项目身份与 fork 血统

- 本仓库是 Surge Editor 的编辑器应用本体：基于 Scratch 3.0 GUI 的 TurboWarp fork。库入口 `src/index.js`，站点入口 `src/playground/*.jsx`（editor / player / fullscreen / embed / addon-settings / credits）。
- 品牌以 `src/lib/brand.js` 为真源：`APP_NAME: 'Surge Editor'`。webpack 用这个值生成所有 html 的标题，改品牌名只改这一处（文件头的 CommonJS 注释是历史遗留，构建脚本按 CJS 读它）。
- 文件前缀的来历：`tw-*` 是 TurboWarp 上游引入的命名，`scratch-*` 来自 MIT 原生，`surge-*` 是本 fork 自留层（历史 `mdui-*` 包装层已移除）。同步上游时按前缀判断冲突归属——`tw-*` 的冲突多来自 TurboWarp 自身演进，`surge-*` 的冲突是本 fork 决策。
- 依赖走 fork：`package.json` 里 `scratch-vm`、`scratch-blocks`、`scratch-paint`、`scratch-render`、`scratch-audio` 指向 `github:CxyWindows6/*#<分支>`，`@turbowarp/scratch-l10n` 指向 l10n fork。同步与推送策略见根层 `docs/Repositories.md`。

## Redux 项目状态机是加载流程的真源

- 项目加载/保存/更新不是散落的 if：`src/reducers/project-state.js` 是有限状态机（`LoadingState` 的 keyMirror 集合 + `START_*`/`DONE_*` action）。要回答「现在能不能保存、能不能上传、舞台该不该显示」，读这个 reducer 与对应 selector，而不是某个 UI 组件里的临时 boolean。
- 状态示意：`scratch-gui/docs/project_state_diagram.svg`（另有 `scratch-gui/docs/project_state_example.png`）。`LoadingState.NOT_LOADED` 是冷启动态，`LOADING_VM_FILE_UPLOAD` 被当作「一种特殊的 fetch」处理——这是该文件里显式注释过的设计取舍。

## Addon 系统与 pull.js 同步边界

- `src/addons/` 是内置的 Scratch Addons 内核。`src/addons/pull.js` 从 `TurboWarp/addons`（分支 `tw`，`git clone --depth=1`）取回上游后，rimraf 重建 `addons/`、`addons-l10n/`、`addons-l10n-settings/`、`libraries/`、`generated/`，并用正则做自动改写（`addon.self.dir` → `getResource()`、补 `EventTarget` polyfill、拷贝被引用的 libraries、裁剪 manifest）。所以本地适配写在同步范围之外：`src/addons/api.js`、`src/addons/settings/`、`src/addons/conditional-style.js`。细节见 `scratch-gui/src/addons/AGENTS.md`。
- 运行时 addon 是懒加载的：`src/addons/generated/addon-entries.js` 按 manifest 的 `enabledByDefault` / `editorOnly` 决定进默认 bundle 还是独立 chunk；`src/addons/addons.js` 只作为 `pull.js` 的输入清单存在（文件头自己写明了「运行时不用」）。

## 当前 UI：React 原生控件与 themes

- 当前 UI 使用现有 React 原生控件、react-tabs 标签页和 react-modal 弹窗；MDUI 包装层、bootstrap 与专属主题桥已移除。
- 主题继续由 `scratch-gui/src/lib/themes/` 管理：light / dark / midnight / ember 四种 GUI 主题、预设及自定义 accent、积木主题与偏好持久化均保留。
- `scratch-gui/docs/md3-*` 保留「弹窗体系 / 标签页 / 菜单栏 / 面板」改造的历史审计正文，索引在 `scratch-gui/docs/AGENTS.md`。这些审计与根层 `docs/MaterialDesign.md` 的 MDUI 约束仅作历史参考，其中的旧令牌脚本、覆盖率与缺陷计数均非现行门禁。

## 测试栈事实

- 2026-11 同步上游后测试栈是 Node 内置 `node:test`：`test/register-hooks.mjs` 加载钩子，`npm run test:unit` 跑 `test/**/*.test.mjs`，断言用 `node:assert`。用例包括 `test/addons-settings.test.mjs`，以及原生菜单、自定义颜色和主题持久化的 `test/native-ui-regressions.test.mjs`。
- 上游同一批提交删除了 Jest/Enzyme/Selenium 整套测试基础设施与 97 个旧测试文件（含 `test/helpers/intl-helpers.jsx`、`test/__mocks__`、`test/fixtures` 里的旧资源）。依赖里不再有 `jest`、`enzyme`、`enzyme-adapter-react-16`、`react-test-renderer`、`react-test-renderer`、`selenium-webdriver`、`chromedriver`。
- 组件级测试若要恢复，需要按新栈重新引入依赖并重写，不要再假设 enzyme 的 `shallow`/`mount` 约定存在。
- 门禁细节见 `scratch-gui/test/AGENTS.md` 与根层 `docs/BuildAndVerify.md`。

## 发布与分支

- 语义化发布用 `scratch-semantic-release-config`（`release.config.js`）：`develop` 是默认 channel，`beta` 是 prerelease，`hotfix/<name>` 是 hotfix channel。提交信息遵循 conventional commits（commitlint，见 `commitlint.config.js`）。
- 本 fork 的 `main` 保持真祖先历史：自 `844fc57`（sync Surge Editor fork onto upstream/develop）起，在 upstream/develop 之上叠加自定义提交，因此 `git merge upstream/develop` 可持续、不会产生分叉历史。`backup/pre-sync-main` 是迁移前的单提交快照分支，留作对照。
- 仓库级 git 配置里有 SSH→HTTPS 重写（`url.https://github.com/.insteadof` 两条）：本机没有 SSH key，而 `npm install` 取 `github:` 依赖走 git 协议，删掉这两条会让依赖安装失败。
- 本 checkout 是 shallow clone（`.git/shallow` 有边界提交，远端各分支多为 grafted）：`main` 的祖先链完整，查其他远端分支的历史时按「只有边界之后的提交」来读。
- 已禁用推到上游：`upstream` 的 pushurl 指向 `https://invalid.invalid/dsh-no-push`（双保险，详见根层 `docs/Repositories.md`）。

## 其他正文的位置

- 译文全链路（fork 包构建产物入库、used-ids 白名单坑、运行时合并链）：根层 `docs/TranslationPipeline.md`。本仓库只消费 `@turbowarp/scratch-l10n`，`src/reducers/locales.js` 从这里取 `editor-msgs` 并叠加 `src/lib/tw-translations/` 的历史 `tw.*` 词条。
- 构建/测试命令与产物区别（`build/` 站点 vs `dist/` UMD 库）：根层 `docs/BuildAndVerify.md`。
- Windows 宿主实测约束（pwsh、CRLF、定时器合并、磁盘、管道 EPERM）：根层 `docs/WindowsHost.md`。
- 部署/CI/gh-pages：`scratch-gui/.dsh/skills/env-network/SKILL.md`。
