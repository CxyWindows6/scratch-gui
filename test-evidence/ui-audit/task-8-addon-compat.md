# task-8｜addon 兼容防御：验证方法

> 状态注记（2026-12-10 核）：本文记录 MDUI 时期 menu-bar 的属性防御结论，正文的 `--surge-menu-bar-height` 变量名、64px 结论与行号保留为当时史实。2026-12-05 恢复 TurboWarp 官方 UI（`290912f`）后，`src/components/menu-bar/menu-bar.css` 已回到原生口径（`height`/`min-height` 使用 `$menu-bar-height`，定义于 `src/css/units.css`，值为 3rem）；复核 addon 兼容时以当前组件源码重新取证，本文仅作方法回溯。离线脚本仍在 `test-evidence/ui-audit/verify-addon-compat.js`（git 跟踪）。

## 结论
`editor-compact` 与 `custom-menu-bar` 通过属性选择器（`[class*="menu-bar_menu-bar"]`）反向命中本组件，**特异性无法取胜**，因此防御做在**属性**而非选择器上。

## 为什么选择器路线走不通（实测数据）
| 规则 | 选择器 | 特异性 |
|---|---|---|
| addon | `[class*="gui_menu-bar-position"][class*="menu-bar_menu-bar"][class*="box_box"]` | **(0,3,0)** |
| 本文件 | `.menu-bar_menu-bar_1gLUp`（CSS Module 编译结果） | **(0,1,0)** |

CSS Module 编译后每个局部类都是**单个类**，本文件任何写法都追不上 (0,3,0)。测试脚本已断言「`.menu-bar` 的所有规则都在 (0,1,0)」，把这个前提固化下来。

## 防御方式：属性对，而非选择器
按 CSS 2.1 §10.7，元素 used height = `max(height, min-height)`，**与两条声明各自的特异性、书写顺序均无关**。所以给 addon 会写的每个 `height` 都配一个 `min-height`：

| 元素 | addon 写入 | 本文件配套 | 最终 |
|---|---|---|---|
| `.menu-bar` | `height: 2rem` (32px) | `min-height: var(--surge-menu-bar-height)` | **64px** |
| `.menu-bar-item` | `height: 2rem` (32px) | `min-height: 2.5rem` | **40px** |
| `.menu-bar-button` | `height: 1.5rem` (24px) | `min-height: 2.25rem` | **36px** |
| `.feedback-button` | `height: 1.5rem` (24px) | `min-height: 2.25rem` | **36px** |

## 验证方式

### 1. 离线（已执行，可复现）
```
cd scratch-gui
node test-evidence/ui-audit/verify-addon-compat.js    # → ALL CHECKS PASSED, EXIT=0
```
覆盖两半：
- **A 选择器半**：用 postcss 解析 addon 样式表，确认它**确实**命中本组件且**确实**写 `height`（避免"假想敌"式防御）；
- **B 级联半**：解析 menu-bar.css，对两条竞争声明套用 §10.7 求 used height，确认结果 = 64px。

**它覆盖不到什么**（明确声明，避免过度声称）：没有真实布局与绘制，是对该条级联的**受检模型**，不是浏览器。

### 2. 端到端（需 Lead 的 CDP 通道）
本 agent 无浏览器（无 playwright / jsdom），截图通道归 Lead。请在 dev server 上执行：

```js
// 步骤 1：注入 editor-compact 的关键规则，模拟插件开启
const s = document.createElement('style');
s.id = 'sim-editor-compact';
s.textContent = `
  [class*="gui_menu-bar-position"][class*="menu-bar_menu-bar"][class*="box_box"],
  [class*="menu-bar_menu-bar-item"] { height: 2rem; }
  [class*="menu-bar_menu-bar-button"],
  [class*="menu-bar_feedback-button_"] { height: 1.5rem; }
`;
document.head.appendChild(s);

// 步骤 2：量测（期望 h = 64）
const bar = document.querySelector('[class*="menu-bar_menu-bar"]');
console.log('bar height =', bar.getBoundingClientRect().height);           // 期望 64
console.log('item height =', document.querySelector('[class*="menu-bar_menu-bar-item"]')
    .getBoundingClientRect().height);                                      // 期望 >= 40

// 步骤 3：清理
document.getElementById('sim-editor-compact').remove();
```

**注意**：真正的 `editor-compact` 是 `enabledByDefault: false`，默认不加载；上面是直接注入它那两条规则来隔离验证，不需要真的去开插件。

## 类名审计（custom-menu-bar 依赖核对）
menu-labels.css / menu-icons.css 依赖的类名，逐个核对是否仍在产出：

| addon 依赖的类名 | 现状 | 结论 |
|---|---|---|
| `menu-bar_collapsible-label_` | 存在（4 处） | ✅ 正常 |
| `settings-menu_dropdown-label_` | 存在 | ✅ 正常 |
| `menu-bar_file-group_` | 存在 | ✅ 正常 |
| `menu-bar_main-menu` | 存在 | ✅ 正常 |
| `menu-bar_account-info-group_` | 存在 | ✅ 正常 |
| `menu-bar_hoverable` | **不存在** | ⚠️ addon 规则失效（空操作） |
| `menu-bar_tutorials-label` | **不存在** | ⚠️ addon 规则失效（空操作） |
| `menu-bar_feedback-link_` | **不存在** | ⚠️ addon 规则失效（空操作） |

后三项是**上游在本任务之前就已移除的类**（`hoverable` 在本任务开始时的源码里就只有 CSS 定义、无 JSX 应用；`tutorials-label` 同理；`feedback-link` 对应的控件早已从 `<a>` 换成 mdui-button）。因此这些 addon 规则在改动前后**都是空操作**，本次改动**没有引入新回归**。已在 menu-bar.css 头部记录，供后续统一清理。

## 未修改的文件（遵守禁令）
- `src/addons/**`：**完全未改动**（pull.js 自动同步目录，手改会被覆盖）。
- 未新增任何更高特异性的选择器（如 `:root` 前缀或 `:where()` 反向技巧）——属性对方案已足够，且不引入脆弱性。
