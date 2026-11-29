# scratch-gui/src — AGENTS.md

> 本文件只做指针。项目级正文见 `scratch-gui/docs/ProjectOverview.md`，跨仓正文见根层 `docs/`。

## 写代码时永远成立的约束
- i18n 消息静态可求值：`<FormattedMessage>` 的 `id` / `defaultMessage` / `description` 写成字面量；需要复用时用 `defineMessages({key: {...}})` 再按 `{...messages.key}` 展开。babel 的 `react-intl` 插件在编译期提取（`scratch-gui/.babelrc` 与 `scratch-gui/webpack.config.js` 的 babel-loader `options.plugins` 两处都挂了 `messagesDir`），模板字符串与变量会让提取落空。链路见根层 `docs/TranslationPipeline.md`。
- CSS 默认是 CSS Modules（`camelCase: true`，`localIdentName: [name]_[local]_[hash:base64:5]`）。给第三方 DOM 或字面类名写样式时用 `:global(...)` 包住，先例：`scratch-gui/src/components/blocks/blocks.css`、`scratch-gui/src/components/action-menu/action-menu.css`。
- MDUI 包装层、专属主题桥及其 webpack 特例已移除；当前使用 React 原生控件、react-tabs / react-modal 与 `scratch-gui/src/lib/themes/`，以 `scratch-gui/webpack.config.js` 的现有加载规则为准。
- 当前 UI 与主题事实见 `scratch-gui/docs/ProjectOverview.md`；根层 `docs/MaterialDesign.md` 与本仓库 md3 审计中的 MDUI 规则及旧令牌门禁仅作历史参考。

## 生成物与输入
- `scratch-gui/build/` 是站点产物，`scratch-gui/dist/` 是 UMD 库产物（`BUILD_MODE=dist` 或 `NODE_ENV=production` 才产出）；`scratch-gui/src/addons/generated/` 由 `scratch-gui/src/addons/pull.js` 生成。行为改动落在源码与 webpack 输入上。
- `tw-*` 前缀文件是 TurboWarp 特有命名，同步上游时按前缀判断冲突归属（见 `scratch-gui/docs/ProjectOverview.md`）。

## 本目录下的 AGENTS.md
Open the AGENTS.md contained **directly** in that directory — not a parent's.
- `scratch-gui/src/components/` — 当前组件与主题入口、验证指引及历史 md3 审计索引。
- `scratch-gui/src/addons/` — addon 同步边界、样式注入顺序、生成物清单。
