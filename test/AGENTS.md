# scratch-gui/test — AGENTS.md

> 本文件只做指针。完整命令表与门禁含义见根层 `docs/BuildAndVerify.md`。

## 测试栈事实
- 测试跑在 Node 内置的 `node:test` 上：`register-hooks.mjs` 预加载钩子，`npm run test:unit` = `node --import ./test/register-hooks.mjs --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test "test/**/*.test.mjs"`。
- 现存用例文件：`addons-settings.test.mjs`（覆盖 `scratch-gui/src/addons/settings-store.js` 与 addon 清单的行为）、`native-ui-regressions.test.mjs`（覆盖原生菜单、自定义颜色与主题持久化的行为）。
- 断言用 `node:assert`（`assert.strictEqual`、`assert.deepStrictEqual`、`assert.throws`）。
- 上游提交 `54043cc`（2026-10-31）删除旧测试基础设施后，测试栈以 `node:test` + `node:assert` 为准；本目录保留的用例为两份 `*.test.mjs`，共 49 个用例（2026-12-10 实跑通过）。写组件级测试时按 `node:test` + `node:assert` 组织。

## 门禁
- `npm run test:unit` 跑 `node:test` 套件。
- `npm run test:lint` = `eslint . --ext .js,.jsx`；`package.json` 的 `overrides` 把 `eslint-module-utils` 钉在 2.12.0，因为 2.13+ 需要 ESLint 9，会让 ESLint 8 在 `import/namespace` 规则上报 `Missing required argument: node`。
- 完整链 `npm test` = lint → unit；CI（`scratch-gui/.github/workflows/node.js.yml`）做 `npm ci` → `npm run build` → `npm run test:unit`。
- 部署 workflow（`scratch-gui/.github/workflows/deploy-pages.yml`，push `main` 触发）：`npm ci` → 刷新 scratch-vm 到 `surge-editor` 分支最新提交并校验 `_drawAfterStep` 标记 → `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 NODE_ENV=production npm run build` → 写入 `vm-version.txt` → 同一份 `build/` 经 Cloudflare Pages 与 Workers 双路部署。
- Windows 上用 pwsh 跑这些命令；宿主实测约束见根层 `docs/WindowsHost.md`。

## 相关指针
- 项目身份与测试栈背景：`scratch-gui/docs/ProjectOverview.md`。
- 本目录文件清单：`register-hooks.mjs`、`addons-settings.test.mjs`、`native-ui-regressions.test.mjs` 与本 AGENTS，共四个文件；替身与夹具直接写在用例文件内（`addons-settings.test.mjs` 的 LocalStorageShim、`native-ui-regressions.test.mjs` 的内存存储与源码编译助手）。
