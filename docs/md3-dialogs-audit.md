# MD3 弹窗/对话框改造清单（task-3 / dialogs-md3）

> 范围：`src/components/modal`、`prompt`、`slider-prompt`、`alerts`、`tw-settings-modal`、`tw-fonts-modal`
> 依据：mdui v2 官方文档（dialog / button / text-field / switch / design-tokens，webfetch 取得）+
>      本地 `node_modules/mdui/components/dialog/style.js` 与 `@mdui/shared/helpers/motion.js` 实现
> 行号为本轮改动后的行号，供复核定位用。

## 0. 一句话结论

弹窗形态从「一个大 header 盒子 + host 上的定位/宽度 hack」改为 **一个 `<mdui-dialog>` 的标准 MD3 解剖**：
`headline`（headline-small）+ 默认 slot 正文（body-medium）+ `slot="action"` 动作区（text/tonal，右对齐）。
所有弹窗共用同一套骨架与同一组令牌，只有「面板宽度档位」和「内容」由各自 CSS 决定。

---

## 1. 骨架层（唯一真源）

### `src/components/modal/modal.css`
| 行号 | 内容 | MD3 条款 |
| --- | --- | --- |
| 1-60 | 契约说明：解剖图 + 「具名 slot 必须是 `<mdui-dialog>` 直接子元素」的硬约束，禁止在 host 上写定位 | MD3 dialog: container / scrim / motion |
| 70-77 | `::part(overlay)` = `rgba(scrim, 0.32)` | **MD3 遮罩 = scrim 角色 @32%**。依据 Material Web `dialog/internal/_dialog.scss`：`.scrim { background: scrim; opacity: 32% }`；mdui 出厂为同一角色 @40%。**必须用 scrim 而不是 on-surface**：深色下 on-surface 近白（palettes.css:104），会把遮罩变成「提亮」 |
| 79-86 | `::part(body)` 强制 body-medium + on-surface | MD3 dialog 正文 = body-medium |
| 88-98 | 全屏面板 100% / 直角 /（mdui 自带 level0 阴影） | MD3 full-screen dialog |
| 105-112 | `.headline` 行：leading / title / actions，8dp 间距，左对齐 | MD3 dialog header；MD3 top app bar 无居中标题 |
| 114-118 | `.headline-text`（headline-small 继承自 mdui） | MD3 headline-small（mdui `::part(headline)` 已实现，不重复声明） |
| 120-125 | `.headline-leading`（全屏返回按钮，贴左边距） | MD3 full-screen dialog：关闭/返回在 leading 处 |
| 127-129 | 有图标时标题居中 | MD3 dialog（icon + headline 变体） |
| 131-138 | `.headline-actions` 右对齐 | MD3 动作区右对齐 |
| 140-148 | `.header-image` 48dp contain（连接向导外设图标） | MD3 dialog 顶部图标槽位 |
| 150-156 | RTL 下动作按钮镜像 8dp 间距（`.modal-content[dir="rtl"] >` 直接子元素） | RTL 支持 |

### `src/components/modal/modal.jsx`
| 行号 | 内容 | MD3 条款 |
| --- | --- | --- |
| 24-47 | 文件头契约：解剖图 + 「所有关闭路径统一走 beginClose」，保留 closingRef 思路 | 动效不可被 re-render 打断 |
| 10-21 | `defineMessages` 新增 `back`（id `gui.modal.back`，与旧 FormattedMessage 同 id，静态可求值） | i18n 铁律 |
| 76-84 | headline 行组装（`hasHeadline` / `hasIcon` / 透传 `headerClassName`） | MD3 dialog header |
| 107-115 | 顶部图标改为 `<img slot="icon">`（进入 mdui 的 24dp 图标槽位） | MD3 dialog icon（可选） |
| 116-157 | `slot="headline"`：全屏时 leading 返回按钮 + 标题 + 动作区（help / close） | MD3 full-screen dialog / basic dialog |
| 70-74 | `beginClose()`：ESC / 遮罩 / close / back 全部经此 → `open=false` → mdui 播放退场动画 → `closed` → `onRequestClose` | 退场时长与曲线由 mdui 拥有（200ms + emphasized-accelerate） |
| 163-178 | `propTypes` 补 `headerClassName` | — |

**动效事实（读 mdui 源码确认，未覆盖）**
- 进场：`--mdui-motion-duration-medium4` = 400ms + `emphasized-decelerate`；退场：`short4` = 200ms + `emphasized-accelerate`。
- mdui 在首次渲染即 open 时动画时长为 0，所以 `open` 仍由 `requestAnimationFrame` 打开（原逻辑保留）。

---

## 2. 三个真实弹窗（同骨架、同排版、同动作区）

### `src/components/prompt/prompt.jsx` / `prompt.css`（变量/列表提示）
| 位置 | 内容 | MD3 条款 |
| --- | --- | --- |
| jsx 72-91 | 文本框上的**重复 label 盒子已删除**（原来 label 显示两遍） | MD3 text field：浮动标签即标签 |
| jsx 103-129 | 作用域单选去掉 `optionsRow` 包装，直接 `mdui-radio-group` | MD3 radio（由 group 托管选中） |
| jsx 63-67, 186-209 | Cancel/OK 移出 `.body`、成为 `<Modal>` 的**直接子元素**（否则 slot 不成立）；OK 由 `filled` 改 `tonal` | **MD3 dialog 动作区 = text/tonal，右对齐，8dp 基线间距** |
| css 15-18 | 面板 360dp 档位 + 视口 clamp | MD3 dialog 宽度档位（280-560dp 范围内） |
| css 22-27 | body 由「padding:0 重置」改为 4dp 网格纵向堆叠 | MD3 spacing scale |
| css 36-47 | 说明文字 = body-small + on-surface-variant | MD3 dialog supporting text |

### `src/components/slider-prompt/slider-prompt.jsx` / `.css`（滑杆范围）
| 位置 | 内容 | MD3 条款 |
| --- | --- | --- |
| jsx 74-113 | 第二个文本框的重复 label 盒子删除，两字段同构 | MD3 text field |
| jsx 65-69, 114-140 | Cancel/OK 移出 `.body`、成为 `<Modal>` 的直接子元素；OK = tonal | MD3 dialog actions |
| css 10-13 | 360dp 档位 | 同上 |
| css 30-37 | 校验失败态：outlined 容器 2dp error 描边 + label 变 error | MD3 text field error state |
| css 39-45 | 字段下方错误文案 = body-small + error role | MD3 supporting text (error) |

### `src/components/tw-settings-modal/settings-modal.jsx` / `.css`（高级设置，改造最深）
| 位置 | 内容 | MD3 条款 |
| --- | --- | --- |
| jsx 12-18, 26 | 复选框链路换成 **MduiSwitch**；Stage Size 输入走 `BufferedInputHOC(MduiTextField)`（保持「失焦/回车才提交」语义） | MD3 switch / MD3 text field |
| jsx 87-97 | 行结构 = MD3 列表项：primary 行（标签 + 帮助图标按钮） | MD3 list item |
| jsx 126-163 | BooleanSetting：switch + `aria-labelledby` 关联标签（mdui-switch 内部 input 在 shadow root，不能包 label） | MD3 switch + 无障碍 |
| jsx 415-457 | Custom Stage Size：两个 88dp MD3 数字框，`role="group"` + `aria-labelledby`（**未新增 i18n 词条**） | MD3 text field (number) |
| jsx 470-497 | Store 按钮 = tonal + 下方 body-medium 支持文本 | MD3 button（tonal 中高优先级） |
| jsx 521-530 | 分区标题改用 `MduiDivider` | MD3 divider / section header |
| css 13-30 | 面板 **560px**（MD3 basic dialog 上限）+ ≤600px 高时收窄 | MD3 dialog max width |
| css 42-65 | 分区标题 = title-small + outline-variant 分隔线 | MD3 list section header |
| css 67-105 | 行状态层：hover 8% / focus-within 12%（`--surge-state-layer-*`），选中行用 primary-container 45% | **MD3 state layer（不是改背景色）** |
| css 108-145 | 主行 48dp 最小高度、标签 body-large、switch 贴尾、help 图标贴尾 | MD3 list item / touch target |
| css 147-170 | 帮助正文 = body-medium on-surface-variant；警告块 = error-container / on-error-container | MD3 dialog body / error container |
| css 171-204 | 数字框 88dp；Store 按钮右对齐 + 说明文本 | MD3 button alignment |
| css 206-213 | 保留旧表格选择器（当前 markup 已无表格，纯防回归） | — |

### `src/components/tw-fonts-modal/*`（字体管理）
| 位置 | 内容 | MD3 条款 |
| --- | --- | --- |
| fonts-modal.css 11-16 | 面板 560dp（MD3 dialog 上限值本身） | MD3 dialog max width |
| fonts-modal.css 18-23 | body 24dp 纵向节奏 | MD3 spacing |
| fonts-modal.css 26-32 | 帮助文案统一 `.section-help` = body-medium on-surface-variant | MD3 dialog body |
| fonts-modal.css 46-57 | 两个入口按钮做成 tonal 卡片：16dp 圆角、24dp 内边距 | MD3 tonal button / card |
| fonts-modal.css 118-135 | 本地字体候选浮层：menu surface + level2 elevation + 8dp 圆角 | MD3 menu（elevation level2） |
| fonts-modal.css 137-153 | 候选项 hover = 8% 状态层 | MD3 state layer |
| fonts-modal.css 186-200 | fallback 字体 chip：32dp 高、label-large、8dp 圆角，选中态由 filled variant 表达 | MD3 chip / segmented 视觉 |
| fonts-modal.css 220-290 | 已装字体行 = surface-container-high + 12dp 圆角 + 48dp 最小高；名称 title-large | MD3 list item |
| fonts-modal.css 258-286 | 导出/删除 svg 由「黑色位图」改为 **mask + currentColor**，随 on-surface-variant 走明暗 | 深色模式可读性 |
| font-name.jsx 131 | 补 `name` 属性（表单/自动填充语义） | — |
| manage-font.jsx 75-100 | 图标按钮加 mask 修饰类 | — |

---

## 3. 警报/内联提示（非模态，但同词汇表）

### `src/components/alerts/alert.css`
| 行号 | 内容 | MD3 条款 |
| --- | --- | --- |
| 17-30 | 横幅容器：8dp 圆角、8/12dp 内边距、flex gap | MD3 shape / spacing |
| 32-51 | warn = error-container / success = secondary-container / info = surface-container-highest | MD3 container roles |
| 68-79 | 文案 = body-medium | MD3 body-medium |
| 90-97 | 行内动作按钮压到 32dp、label-large | MD3 button 密度（横幅内） |
| 104-110 | 关闭图标按钮 32dp 方形容器 | MD3 icon button |

### `src/components/alerts/inline-message.css`
| 行号 | 内容 | MD3 条款 |
| --- | --- | --- |
| 8-26 | 字体改回全局 Roboto（原来是 Helvetica 遗留栈）、body-small、on-surface-variant | MD3 typescale / typeface |
| 29-34 | warn = error-container / on-error-container + 8dp 圆角 | MD3 error role |

---

## 4. 验收与自检

| 项目 | 命令 | 结果 |
| --- | --- | --- |
| **验收门禁** | `npm run test:lint` | **exit 0**（仓库根两个一次性脚本 `capture-tests.js`/`run-verify.js` 已由 Lead 加入 `.eslintignore`，门禁转绿） |
| 作用域 lint | `node node_modules/eslint/bin/eslint.js src --ext .js,.jsx` | **exit 0** |
| 令牌契约 | `node src/lib/mdui-theme/check-tokens.mjs` | **exit 0**（8 色板 / 592 色令牌） |
| 单元测试 | `node node_modules/jest/bin/jest.js test/unit/addons --runInBand` | **exit 0**，1 suite / 33 tests passed |
| dev server 编译 | `GET http://127.0.0.1:8601/js/editor.js` | 200，新代码字符串（`headline-leading` / `surge-surface-card` / `surge-color-scrim, 0, 0, 0), 0.32`）已进产物，无 `Module build failed` |
| 遗留令牌 | 作用域内 `$ui-*` / `$looks-*` / `--ui-*` 扫描 | 0 命中 |
| styles ↔ CSS 类 | 作用域内 `styles.*` 与 CSS 类交叉校验 | 全部可解析，无孤儿类 |

## 4.2 Lead 出图验收（CDP 实测 + 像素复核，通过）

Lead 用 CDP 探针 + 像素对本轮产出做了终验，**task-3 通过**：

| 项 | 实测值 | MD3 条款 | 判定 |
| --- | --- | --- | --- |
| 面板尺寸 | `panel = 560 × 652` | MD3 basic dialog ≤ 560dp | ✅ |
| 圆角 | `radius = 28px` | MD3 dialog container = 28dp | ✅ |
| 遮罩 | `overlay = rgba(0, 0, 0, 0.32)` | MD3 scrim @32% | ✅ **阻断 2 修复的像素级确认**，深色下不再「提亮」 |
| 高程 | `shadow = 双层 level3` | MD3 dialog elevation level3 | ✅ |
| 表面色 | `surface = rgb(243, 229, 226)` | MD3 dialog = `surface-container-high` | ✅ 与 `palettes.css` 的 `orange` 色板 `--mdui-color-surface-container-high-light: 243, 229, 226` 逐值一致（说明品牌色板真的生效了，不是 mdui 默认紫） |
| 内容 | 截图可见 MD3 switch（选中态橙色填充）、行 hover 状态层、分区标题「特色」「移除限制」+ divider、右上角关闭键 | MD3 list item / section header / switch | ✅ |

> 另经 Lead 复核：设置菜单 8px 圆角、图标列对齐、二级菜单（积木颜色展开）位置均正确。
> 说明：截图同时确认了**动作区修复**——变量提示弹窗的 Cancel/OK 已贴到面板右下角（`slot="action"` 成为直接子元素后才有的 MD3 动作栏）。

## 4.1 复核修复记录（verifier-md3 独立复核 → 已修）

| # | 缺陷 | 证据 | 修复 |
| --- | --- | --- | --- |
| 1 | **阻断级**：`slot="action"` 从未生效，动作栏容器根本不生成 | mdui 判定命名插槽用 `host.querySelector(':scope > [slot=…]')`（`node_modules/@mdui/shared/controllers/has-slot.js:43-45`）＝**必须是 `<mdui-dialog>` 直接子元素**；而当时按钮嵌在 `<Box>`（`box.jsx:51-75` 渲染成 `div`）里 | prompt.jsx：两个按钮移出 `.body`，成为 `<Modal>` 直接子元素（186-209 行）；slider-prompt.jsx 同样处理（114-140 行）；modal.css 契约注释新增「HARD CONSTRAINT：具名 slot 必须是直接子元素」并给出正确/错误骨架 |
| 2 | 遮罩色角色错误（深色下语义反转） | `--mdui-color-on-surface-dark` = 237,224,220（近白） | 改为 `rgba(var(--surge-color-scrim, 0, 0, 0), 0.32)`（每套色板的 scrim 都是 `0, 0, 0`，见 palettes.css） |
| 3 | 设置弹窗 720px 超 MD3 basic dialog 上限 | mdui panel `max-width: 35rem` = 560dp；Material Web dialog `max-width: min(560px, calc(100% - 48px))` | 改回 **560px**（保留 ≤600px 高的收窄分支）。不上 full-screen：MD3 的 full-screen 变体是「独立任务流」形态，会改变编辑器现有交互模型，超出本次样板范围 |
| 4 | 注释失真：OK 写成 filled（实为 tonal）；遮罩依据写成 MDC | 自述与代码不符 | prompt.css / prompt.jsx 注释改为 tonal；modal.css 依据改为 Material Web `_dialog.scss` + MD3 dialog spec |

修复后复跑：`npx eslint src --ext .js,.jsx` exit 0；`check-tokens.mjs` exit 0；dev server 产物含 `surge-color-scrim, 0, 0, 0), 0.32` 且无 Module build failed。

## 5. 未纳入本轮（明确记录，避免误判为「漏改」）

0. **顶部标签页（task-5）**：不在本文件范围，见 `docs/md3-tabs-audit.md`。

1. **mdui 组件自身的动效/遮罩**：进场 400ms + emphasized-decelerate、退场 200ms + emphasized-accelerate、面板 28dp 圆角、elevation level3 均由 mdui 内部实现，未做覆盖——覆盖会与「退场不能被 re-render 打断」的既有修复相互干扰，也会越界到 md3-foundation 的令牌归属。
2. **其他 Modal 调用方**（connection-modal / record-modal / custom-procedures / username / invalid-project / unknown-platform / restore-point / security-manager / custom-extension / browser-modal / telemetry / library / webgl）：它们共享本次重写的骨架，**自动获得**新解剖与令牌；其内部内容改造不在 task-3 的文件作用域内，未触碰。
3. **原生 `confirm()` → `mdui.confirm()`**：`manage-font.jsx` 的删除确认仍走原生 `confirm`；替换属于跨目录行为变更（且原生 confirm 是同步阻塞语义，替换后需重排调用点），未擅自扩大范围。
4. **in-editor 快照/对比截图**：可视通道由 Lead 统一执行，本清单不含截图证据。
