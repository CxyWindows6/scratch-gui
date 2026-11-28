# scratch-gui/src — AGENTS.md

> 本文件只做指针。项目级正文见 `scratch-gui/docs/ProjectOverview.md`，跨仓正文见根层 `docs/`。

## 写代码时永远成立的约束
- i18n 消息静态可求值：`<FormattedMessage>` 的 `id` / `defaultMessage` / `description` 写成字面量；需要复用时用 `defineMessages({key: {...}})` 再按 `{...messages.key}` 展开。babel 的 `react-intl` 插件在编译期提取（`scratch-gui/.babelrc` 与 `scratch-gui/webpack.config.js` 的 babel-loader `options.plugins` 两处都挂了 `messagesDir`），模板字符串与变量会让提取落空。链路见根层 `docs/TranslationPipeline.md`。
- CSS 默认是 CSS Modules（`camelCase: true`，`localIdentName: [name]_[local]_[hash:base64:5]`）。给第三方 DOM 或字面类名写样式时用 `:global(...)` 包住，先例：`scratch-gui/src/components/blocks/blocks.css`、`scratch-gui/src/components/action-menu/action-menu.css`。
- 共享契约 CSS 由 `scratch-gui/webpack.config.js` 里单独一条非 modules 规则声明：`scratch-gui/src/lib/mdui-theme`、`scratch-gui/src/lib/mdui/hit-area.css` 与 `node_modules` 下的 mdui / @material-symbols。这些文件里的类名是全局名；新增同类共享契约 CSS 时，include 与 exclude 两处成对维护（webpack 4 会叠加所有匹配规则）。
- mdui / lit / @material 系依赖留在 babel-loader 的 include 名单里：webpack 4 的 acorn 6.4 解析不了 ES2021 的 `??=`（`@lit/reactive-element` 在用），移出名单会让构建直接 parse error。
- 改 UI 读根层 `docs/MaterialDesign.md`（mdui 行为事实、具名 slot、`:global`、addon 样式注入、「写了但没生效」缺陷类）；令牌契约正文是 `scratch-gui/src/lib/mdui-theme/README.md`。

## 生成物与输入
- `scratch-gui/build/` 是站点产物，`scratch-gui/dist/` 是 UMD 库产物（`BUILD_MODE=dist` 或 `NODE_ENV=production` 才产出）；`scratch-gui/src/addons/generated/` 由 `scratch-gui/src/addons/pull.js` 生成。行为改动落在源码与 webpack 输入上。
- `tw-*` 前缀文件是 TurboWarp 特有命名，同步上游时按前缀判断冲突归属（见 `scratch-gui/docs/ProjectOverview.md`）。

## 本目录下的 AGENTS.md
Open the AGENTS.md contained **directly** in that directory — not a parent's.
- `scratch-gui/src/components/` — 改组件前读哪些 md3 审计正文与令牌脚本。
- `scratch-gui/src/addons/` — addon 同步边界、样式注入顺序、生成物清单。
