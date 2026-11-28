# 跨目录最小改动方案：Scratch Addons 标签页落点兼容（已实施）

> 提出者：dialogs-md3（task-5）｜状态：**已实施（见 docs/md3-tabs-audit.md §3）** —— 本文件保留为当时的方案与风险评估记录，结论以 §3 为准。
> 背景：task-5 把顶部标签页从 `react-tabs` 换成 `<mdui-tabs>`（`gui.jsx:382-453`），旧类名
> `react-tabs_react-tabs__tab-list` 不再存在，两个 addon 落点失效。

## 1. 失效点（两处，不是一个）

| # | 位置 | 现写法 | 后果 |
| --- | --- | --- | --- |
| A | `src/addons/api.js:336-341` `SHARED_SPACES.afterSoundTab` | `element: () => q("[class^='react-tabs_react-tabs__tab-list']")`<br>`from: () => [q(...).children[2]]` | `appendToSharedSpace` 取不到 `spaceElement` → 直接 `return false`（`api.js:405`）。当前**唯一调用方**是 `variable-manager`（`variable-manager/userscript.js:412`），该插件 `enabledByDefault: false`，所以线上表现为「插件开了但 Tab 不出现」，不报错。 |
| B | `find-bar/userscript.js:833-839` | `await addon.tab.waitForElement("ul[class*=gui_tab-list_]")` 后 `findBar.createDom(root)` | `waitForElement` 永不 resolve → `createDom` 永不执行 → **find-bar（查找积木）整个插件挂掉**。这才是真正的回归：`find-bar` 在 `addons.js` 的默认启用清单里。 |

> 补充事实：`variable-manager/userscript.js:406-413` 也用同一类名 `waitForElement`，但它的 `while(true)` 只包住 `appendToSharedSpace`，且插件默认关闭 —— 影响面小于 B。
>
> **事后更正（实施后回填）**：本文件 §1 只列了两处失效点，实际还有第三处 —— `editor-devtools/DevTools.js:24-38` 用同一选择器挂载，且它的 `initInner()` 另有结构性依赖（见 md3-tabs-audit.md §3.1），最终按已知损失处理。当时漏查了它。

## 2. 为什么这两处必须一起修

A 修好、B 不修 → find-bar 仍然死；B 修好、A 不修 → variable-manager 的 Tab 仍然进不来。
两处指向的是**同一个 DOM 位置**（标签条），所以选择器应该共用同一个稳定锚点，而不是各写各的。

## 3. 建议的锚点：`data-sa-tab-list`（而不是保留旧类名）

**方案：在 `gui.jsx` 的 `<MduiTabs>` 上加一个稳定的 data 属性，两个 addon 落点都改为查它。**

```diff
  src/components/gui/gui.jsx
   <MduiTabs
       fullWidth
       variant="primary"
+      data-sa-tab-list=""
       className={styles.tabs}
```

```diff
  src/addons/api.js  (SHARED_SPACES.afterSoundTab)
- element: () => q("[class^='react-tabs_react-tabs__tab-list']"),
- from: () => [q("[class^='react-tabs_react-tabs__tab-list']").children[2]],
+ element: () => q("[data-sa-tab-list]"),
+ from: () => [q("[data-sa-tab-list]").querySelectorAll("mdui-tab")[2]],
   until: () => [q('.sa-find-bar')]
```

```diff
  src/addons/addons/find-bar/userscript.js:834
- const root = await addon.tab.waitForElement("ul[class*=gui_tab-list_]", {
+ const root = await addon.tab.waitForElement("[data-sa-tab-list]", {
```

### 为什么选 data 属性，而不是「保留旧类名当别名」

1. **旧类名是 react-tabs 的内部产物**。它由 `react-tabs/style/react-tabs.css` 的 CSS Modules 哈希生成；我们已不再依赖 react-tabs，保留它意味着为了第三方插件把一个**已删除依赖的内部类名**钉进自己的 DOM，属于反向耦合。
2. **旧类名挂在 `<ul>` 上，而 MD3 结构里没有可挂的 `<ul>`**。<mdui-tabs> 的标签条在 Shadow DOM 的 `::part(container)` 里，宿主本身是 custom element；要伪造 `ul[class*=gui_tab-list_]` 就得在 `<mdui-tabs>` 上写一个语义错误的类名（说是 ul 实际不是），比 data 属性更容易误导下一个人。
3. **`data-*` 是 Scratch Addons 生态既有惯例**。本仓库已经在用同一模式：`api.js:409` `element.dataset.saSharedSpaceOrder = order`，即 addon 落点已经依赖 `data-sa-*` 约定；新增 `data-sa-tab-list` 与之一致，且一眼能看出「这是给 addon 用的锚点」。
4. **旧类名还有一处结构性依赖**：`from: () => [...].children[2]` 取的是「第 3 个 child」。MD3 换掉之后，标签条的 child 变成了 `<mdui-tab>` 元素，索引语义仍成立，但用 `querySelectorAll("mdui-tab")[2]` 表达更明确（也避免把 shade 内部的 indicator div 算进去）。

### 兼容性说明（谁还会碰旧类名）

`src/addons/addons/variable-manager/userscript.js:48` 会给**自建的** `<li>` 加 `react-tabs_react-tabs__tab` / `gui_tab` 类名来做样式。该 `<li>` 是插件自己插入的节点，**不属于我们的 DOM 契约**，可以原样保留（它自己给自己样式，不影响主界面）；但它的 `waitForElement`（:407）仍查旧类名，需要与上面第 3 节一致地改为 `[data-sa-tab-list]`，否则插件永远不插入。

> 注意：`src/addons/addons/**` 由 `pull.js` 从上游同步，手改有被覆盖风险（这是 task-8 已经确立的原则）。因此**如果批准**，B 与 variable-manager 的改法应与 task-8 的做法一致：优先改 `api.js`（本项目自有的胶水层，不在同步范围），addon 自身的 `userscript.js` 只有在无法通过 `api.js` 兜底时才动，并在文档里记偏离。

## 4. 改动清单（最小）

| 文件 | 改动 | 是否在同步范围 |
| --- | --- | --- |
| `src/components/gui/gui.jsx` | `<MduiTabs>` 加 `data-sa-tab-list=""` | 否（本项目） |
| `src/addons/api.js:336-341` | 选择器换成 `[data-sa-tab-list]` + `querySelectorAll("mdui-tab")[2]` | 否（本项目） |
| `src/addons/addons/find-bar/userscript.js:834` | 选择器换成 `[data-sa-tab-list]` | **是**（上游同步，需记偏离） |
| `src/addons/addons/variable-manager/userscript.js:407` | 同上 | **是**（上游同步，需记偏离） |

**风险**：只有 find-bar 那一行是「插件整体能否工作」的开关，其余是「插件开启后能否落位」。

**验收方式**：设置里打开 find-bar（默认已开）→ 编辑器内应出现查找框；手动打开 variable-manager → 标签条右侧应出现「变量」页签。两者都不需要重编译主界面以外的部分。

## 5. 我不擅自做的原因

上述文件全部落在 `src/addons/`，不属于 task-5 的 write scope（`src/components/gui`），且其中两个文件处于 `pull.js` 同步范围。按协作纪律，跨目录需求先报 Lead，故此处只给方案。
