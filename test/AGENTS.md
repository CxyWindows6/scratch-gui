# scratch-gui/test — AGENTS.md

> 本文件只做指针。完整命令表与门禁含义见根层 `docs/BuildAndVerify.md`。

## 测试栈事实
- 测试跑在 Node 内置的 `node:test` 上：`register-hooks.mjs` 预加载钩子，`npm run test:unit` = `node --import ./test/register-hooks.mjs --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test "test/**/*.test.mjs"`。
- 现存用例文件：`addons-settings.test.mjs`（覆盖 `scratch-gui/src/addons/settings-store.js` 与 addon 清单的行为）、`native-ui-regressions.test.mjs`（覆盖原生菜单、自定义颜色与主题持久化的行为）。
- 断言用 `node:assert`（`assert.strictEqual`、`assert.deepStrictEqual`、`assert.throws`）。
- 2026-11 同步上游时，测试栈从 Jest 29 + Enzyme 3 迁到 `node:test`；旧快照与浏览器集成测试随上游提交退场。写组件级测试时按 `node:test` + `node:assert` 组织。

## 门禁
- `npm run test:unit` 跑 `node:test` 套件。
- `npm run test:lint` = `eslint . --ext .js,.jsx`；`package.json` 的 `overrides` 把 `eslint-module-utils` 钉在 2.12.0，因为 2.13+ 需要 ESLint 9，会让 ESLint 8 在 `import/namespace` 规则上报 `Missing required argument: node`。
- 完整链 `npm test` = lint → unit；CI（`scratch-gui/.github/workflows/node.js.yml`）做 `npm ci` → `npm run build` → `npm run test:unit`。
- 构建按部署 workflow：`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 NODE_ENV=production npm run build`（NODE_ENV 决定产物命名与 React 生产版）。
- Windows 上用 pwsh 跑这些命令；宿主实测约束见根层 `docs/WindowsHost.md`。

## 相关指针
- 项目身份与测试栈背景：`scratch-gui/docs/ProjectOverview.md`。
- 测试替身与夹具：`fixtures/`（`fake-renderer.js`、`make-test-storage.js`、`readProjectFile.js`）。
