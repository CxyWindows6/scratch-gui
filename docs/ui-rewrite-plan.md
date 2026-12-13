# scratch-gui UI 重做计划（布局与组件视觉；保留 React 与全部业务逻辑）

## 第二轮：侧栏工作台重构（2026-12-11 盘问锁定；阶段 1–5 已落地，阶段 6 部分验收；执行记录见 §1.7–§1.9）

### 1.1 触发与证据基线

- 出发点是用户给出的构想：左侧约 20% 固定侧栏（设置/文件/编辑/插件/高级全局导航），右侧 80% 为核心工作区（积木库/画布/舞台/角色区），一切弹窗与浮层只在右区展开、左栏始终可见，布局绝对避免 Flex 塌陷（横向挤压、白条、元素重叠）。
- 现行界面以 2026-12-11 在 dev server（8601）上以 GPU 加速 Chrome 截取的真图为准（`test-evidence/ui-audit/current/shot-1920.png`、`shot-1024.png`），旧 audit 截图（`test-evidence/ui-audit/shots/` 下 final-* 系列）已过时、不再作为依据。真图实况：深色自动主题，左侧已有 92px 菜单轨（`$menu-rail-width`，`src/css/units.css`）加 88px 页签轨（`$tab-rail-width`，代码01/造型02/声音03），再往右是分类列、积木库、画布；舞台列约 496px；底部书包细条约 28px 高；左轨作品名下方有一块白色方块（疑似反馈按钮在深色主题下底色异常）。
- 塌陷证据两条：1024 真图里画布仅剩约 130px 宽（舞台列与两条左轨先吃满预算）；用户窗口截图里菜单轨被拉满全宽、积木库与画布被挤出画面。源码根因在 `src/components/gui/gui.css` 的 `.editor-wrapper`：`flex-basis: calc(1024px - $menu-rail-width - 408px - …)` 写死 1024 预算且 `flex-shrink: 0`，注释自承是防双滚动条的权宜之计。页签轨 88px 甚至不在该预算内。
- 视觉参照为用户提供的 Codex 桌面端截图（深色、图标列加侧栏合计约两成宽、分组列表、发丝线分隔、近单色加单一状态色点），用户明示要「不似 TurboWarp」：专业、可靠、安静的工作台，界面退后、内容在前。

### 1.2 Codex 排版检索记录（2026-12-11，仅检索、未取得官方排版）

- 尝试过的通道与结果：DuckDuckGo HTML 搜索返回机器人挑战页；Brave Search 返回 HTTP 429；Bing 经文本抓取在 cn/www 间重定向循环、经 Chrome 截图只截到搜索框（结果区未渲染）；`openai.com/codex/` 文本抓取仅得导航、Chrome 截图仅得加载画面；`developers.openai.com/codex/app/settings` 重定向至 `learn.chatgpt.com`，文本抓取 TLS 失败、Chrome 报证书名不匹配。
- 结论：本轮未取得 Codex 设置页与插件列表的官方排版截图或文档。本节的 Codex 参照一律以用户截图为准提取，待核对项单独标注，核对后回写本节：
  - 侧栏像素观感：图标列加文字侧栏合计约占窗宽两成，与本轮「约 20%」构想同数；侧栏比主区深一阶，发丝线分隔，无重边框。
  - 分组叙事：品牌切换行在最上，主动作次之，分组用小字距大写标签（Recents/Projects 式），次级信息灰字弱化，状态点用单一强调色。
  - 主区留白：空态居中弱提示，建议行式入口；窗口本身细边框加大圆角（Web 端以应用根容器边框实现，Electron 浮动窗质感归桌面壳）。
  - 插件列表形态已核对（2026-12-11 22:16 用户真截图存档，本节留痕）：左栏导航「插件」选中态为浅灰圆角行；主区居中大标题（「让 Codex 按你的方式工作」，文案不迁移、只取形态）；标题下工具行 = 搜索框（占主宽、提示「搜索插件」）+ 右侧两个筛选下拉（来源类「Built by OpenAI」/ 范围类「全部」）；其下全宽 Featured 大横幅卡（渐变底 + 示例提示语胶囊 + 黑色行动钮 + 右侧竖排分页点）；再下为 Featured 分区小标签 + 2 列卡片网格（图标方块 + 名称 + 一句灰字说明，右侧状态：可安装为「+」圆钮、已安装为 ✓，无拨杆开关、无设置小钮）。
  - 仍待核对：Codex 设置页子项组织与详情密度（本轮截图未含设置页）。Codex 特有控件（模型选择器、对话输入区、安装态 +/-/✓ 语义）不迁移到 Surge，状态控件按 Surge addon 启用语义适配（见 §1.3 插件页定版）。
  - 2026-12-13 已核对并归档三张官方参照图：`test-evidence/ui-audit/refs/P0-1-codex-settings.png`（分组/可搜索左导航、选中圆角行、分区卡片控制行）、`P0-2-codex-addons-in-app.png`（右区大标题、搜索双筛选、Featured 横幅、2 列卡片）、`P0-3-codex-appearance.png`（模式分段、浅色/深色分区、属性行、对比度滑杆）。设置页采用 P0-1 的信息架构；外观页只借 P0-3 布局语言，§1.4 禁自定义 accent/主题与禁纯黑纯白铁律不变。

### 1.3 锁定决策（四轮盘问，用户逐项拍板）

框架与比例：

- 左侧栏 fluid 约 20%（20% 加 180–400px 技术钳制带）常驻完整高度；右侧 80% 为唯一工作面；所有弹窗、浮层、页面一律在右区内发生，左栏永不被遮罩盖住、永不 inert。
- 根布局比例化：删除 `.editor-wrapper` 的 1024 写死 `flex-basis` 与 `flex-shrink: 0`；每个 Pane `min-width/min-height: 0` 且 overflow 受控；设计层面无固定像素死守（等比全缩），仅保留防崩溃技术安全底（如画布 160px 下限），安全底与设计死守分开记账。
- 1024 验算（按锁定组合）：侧栏约 205px、积木库折叠后图标轨约 52px、舞台列约 277px，画布约 490px——对比现状约 130px，塌陷根源消除。
- 环境下限（Electron 最小窗、768 平板、浏览器 125% 缩放）用户裁定先不考虑，移出本轮范围；布局本身在窄宽下仍流体降级。

代码模式（右区三栏）：

- 经典三栏平移并轨：积木库（分类列加列表）| 画布 | 舞台列（舞台在上、角色在下）；现行 92px 菜单轨与 88px 页签轨并入新侧栏体系，页签控件按下一行重排。
- 工作区模式页签定版为右区顶部横向分段条（代码 | 造型 | 声音，Codex 风胶囊分段），常驻右区顶部；积木搜索药丸位于分段条右侧（查找积木，Ctrl+F 仍可达）。此项推翻上一轮「页签进侧栏」的默认稿。
- 积木库阈值自动折叠：窗宽低于阈值收为分类图标轨，点类目在右区内开锚定浮层拾取；阈值带迟滞区防抖；折叠切换不做宽度过渡动画，切换后单次 ResizeObserver 驱动 Blockly resize（历史白条成因即连环 resize，动画期触发更甚）。
- 舞台纯流体 4:3：逻辑 480×360 不变，后备分辨率按 DPR（上限 2）渲染、CSS 按容器宽等比缩放；移除现行四档显示切换（`large` 480/`small` 240/`constrained` ×0.85/`full` ×1.0，见 `src/lib/layout-constants.js`），保留全屏钮；变量监视器跟舞台整体缩放（逻辑坐标百分比定位）。
- 角色区头紧凑两行：行一为角色名加 x/y，行二为大小、方向、显示开关，右侧并排「+角色」「+背景」内联按钮取代右下悬浮圆钮；下方角色网格内部纵滚；背景选择器维持角色区右侧窄列（未被推翻项）。

模式与浮层：

- 造型/声音整右区接管：Vectora（SVG，`static/vectora` iframe 经 `paint-editor-wrapper` 分流）与 scratch-paint（位图）及声音编辑器占满积木库加画布加舞台列全右区；舞台列隐藏期间渲染画布保持挂载（后备分辨率不变、CSS 隐藏），避免 WebGL 重初始化与尺寸归零。
- 弹窗规则定版：模态确认走右区居中小卡（上限约 480px 级），遮罩只盖右区；左栏保持可点逃生，点击全局导航在干净状态下关闭弹窗并导航、在脏表单状态下先确认放弃；保存/导出等成功反馈走右下通知堆栈（非模态、自动消）；设置与插件属大表面，走页面替换而不是模态。
- 项目状态呈现：侧栏顶部作品块（作品名输入、已保存状态点、查看作品页面）；加载态走右区骨架屏，侧栏可见可点；状态真源 `src/reducers/project-state.js` 不动，仅呈现位置变化。
- 首次打开定版为右区欢迎整页（标题加新建/打开/示例入口），访问标记写入 localStorage（键名施工时定、格式对齐现有 `tw:*` 键风格），访问过不再显示；教程入口移侧栏页脚「帮助」行（默认稿）。

侧栏内部（从上到下）：

- 品牌行；作品块（上一行）；全局导航五项（设置/文件/编辑/插件/高级），其中文件与编辑为侧栏内展开子列表（accordion，新建/打开/保存到电脑/导出等即时动作不出侧栏）；背包底部停靠面板（收起为一行头、展开占侧栏下部约四成并内部滚动，条件渲染规则与现状 `backpackVisible` 对齐）；页脚文字行（帮助、反馈、版本——现状左轨下白色方块随此归位消灭，反馈按钮在深色下底色异常记为已知缺陷、新样式禁止复现）。
- 窄宽策略：侧栏标签两行换行保全字（用户在图标 only 与省略号截断之外选定此项），行高随折行加倍，纵向预算在施工期以背包停靠区可折叠高度吸收。

页面级规格：

- 设置页：右区双栏（左子导航：语言/界面主题/积木颜色；右详情单列），主题项为自动（深色→A 冷灰、浅色→lumen）/lumen/A 冷灰/B 暖橙；「菜单栏对齐」设置删除（新布局左栏固定，该选项无存在理由）；高级按设置页同构分组开关列表处理（默认稿）。
- 插件页（2026-12-11 22:16 按用户真截图定版，见 §1.2）：进右区整页，侧栏「插件」导航进入。形态 = 顶部搜索加筛选下拉工具行 + Featured 大横幅位（导流/精选扩展，是否保留施工期定）+ 2 列卡片网格（图标加名称加一句灰字说明）。状态控件不照抄 Codex 安装态：Surge 内置 addon 保留现语义——启用开关，启用后卡内自动展开设置区（现无齿轮小按钮，不新增）；横幅行动钮文案与「在对话中试用」类入口不迁移。插件页内嵌进右区的前置改造（settings.jsx 模块顶层副作用、location.hash 深链、body 键盘聚焦、settings.css 全局 body 选择器需作用域化、onExportSettings 必传、render-interface 的 window.open 深链去留）已由备料审计列明，阶段 3 施工时逐项处理；分类列底部按钮打开的是 VM 扩展库而非插件页（现有语义不混淆）。分类列底部旧扩展橙钮去留与侧栏新入口并存关系仍在阶段 3 施工时写死（本轮截图不涉及 Surge 内部入口，不在此猜定）。
- 文件/编辑：accordion 子列表（见侧栏内部）；最近作品整页管理未采纳。

### 1.4 主题铁律（定死，无例外）

- **任何主题配色禁用纯黑与纯白**：三套主题（lumen、A 冷灰、B 暖橙）的表面、文字、边框、遮罩一律留气口——最深表面不取 `#000`、最浅文字与表面不取 `#fff`（含三短 hex 形式），以近黑/近白的带色中性色替代（施工期在令牌表逐键定值并留审计断言）；Codex 参照图的近单色同样落在带色深灰上、无一处纯黑纯白。豁免范围只有内容色：舞台渲染画布与积木语义色是项目内容、不是主题配色，输出不改色。
- **自定义 accent 废弃**：设置删除「主题色」自定义入口（自定义色板、预设色卡均移除），存量用户自定义值迁移回当前主题预设；A 蓝/B 橙预设强调色作为主题内置令牌仅用于强调元素（主按钮、选中态、焦点环、链接）；积木颜色三套积木主题保留不变。`tw:theme` 的 GUI 主题选择持久化保留，仅其 accent 自定义通道关闭。
- 双主题落位：A 冷灰替换 onyx（中性灰双层、冷静蓝强调、发丝线、圆角 10–14px 语言）、B 暖橙替换 hearth（暖灰双层、Surge 橙强调），lumen 浅色保留；自动模式深色侧指向 A（锁定）。
- addon 兼容保到尽量完整：新 DOM 保留 addon 实际匹配的关键类名钩子（react-tabs 原生 `tab-list` 等，`src/components/AGENTS.md` 明示 addon 直接匹配现有类名），位置变化引发的样式差收口于本地适配边界（`src/addons/api.js`、`src/addons/conditional-style.js`，同步范围之外）；generated 内置 addon 清单回归列为验收门禁。结构与外观按本节重排，功能与挂载身份尽量不变。

### 1.5 执行计划（阶段 1/2 已执行，执行记录见 §1.7/§1.8；阶段 3–6 未开始）

- 阶段 1 布局骨架：`gui.jsx`/`gui.css` 根结构重排（新侧栏组件收编现菜单轨加作品块，删除 1024 写死预算与 `flex-shrink: 0`），全 Pane `min-w/min-h: 0` 审计；盘点 addon 类名钩子清单并冻结兼容面。
- 阶段 2 右区工作台：顶部分段条加搜索药丸、积木库阈值折叠与锚定浮层、流体舞台（后备分辨率/DPR/监视器百分比定位/点选坐标换算）、角色区两行头加内联新增钮、窄标签两行换行。
- 阶段 3 模式与浮层体系：造型/声音整右区接管（Vectora/paint/声音，舞台画布保持挂载）、右区限定模态 portal 与脏表单逃生确认、右下通知堆栈、设置双栏页、插件页（形态已按 §1.2 真截图定版）、背包侧栏停靠与跨区拖放回归。
- 阶段 4 主题落地：A/B 双套令牌按 §1.4 铁律落盘（禁纯黑纯白断言）、删除自定义 accent 入口与存量迁移、删除「菜单栏对齐」设置项。
- 阶段 5 首次引导：欢迎整页与 localStorage 首访标记（后续打开行为规则施工时定一条并写回本节）。
- 阶段 6 验收：`npm run test:unit` 原生 UI 回归门禁；dev server 上以 GPU Chrome 在 1920/1440/1280/1024 三档截图存证并做变窗扫测（专猎白条、重叠、画布负宽，含用户塌陷截图场景的回归对照）；积木库折叠切换、Vectora 开关、弹窗逃生丢弃确认、背包跨区拖放四个交互态以 CDP 探针复核（证据通道见 `test-evidence/AGENTS.md`）。

### 1.6 搁置与待核对（不阻塞阶段 1–3 的骨架部分）

- 环境下限（Electron 最小窗、768 平板、125% 缩放）用户裁定先不考虑，本轮无验收门禁；阶段 6 只保留 1024 逻辑宽观察档。
- Codex 设置页子项组织等官方截图或文档到手后回写 §1.2 后再钉死；插件列表形态已于 2026-12-11 按用户真截图核对定版（§1.2/§1.3），阶段 3 插件页的形态进入条件自此解除（施工时序仍服从阶段 1→2→3，未提前）。分类列底部扩展旧钮去留属 Surge 内部入口裁定，阶段 3 定。
- 背景选择器窄列、帮助文案与导学内容、首访标记键名格式，均为施工期小裁定，不改变本节已锁结构。

### 1.7 阶段 1 执行记录：布局骨架（2026-12-11 已落地，停在阶段 1，未进阶段 2）

> 范围仅 §1.5 阶段 1：根结构重排、删除 1024 写死预算、全 Pane `min-width/min-height: 0` 审计、addon 类名钩子盘点冻结。阶段 2–6 只记保留项，不记为已完成。门禁：`npm run test:unit` 50/50 通过（含新增阶段 1 骨架断言）；`node scripts/check-agents.mjs` 全过。GPU 截图（bitmap-chrome + cdp-shot，--wait 15000，存 `test-evidence/ui-audit/shots/phase1-gpu-{1920,1024}.png`）：侧栏两档恰 20.0%（384/1920、205/1024）；舞台 canvas 两档完整在屏（1920：480×360；1024：约束档 408×306）；反馈钮白条消失；无控制台错误、无 Module build failed。1024 档画布工作区仍窄（Blockly 全宽 305px）——流体舞台与积木库折叠归阶段 2，§1.3「画布约 490px」验算在阶段 2 后复核。

#### 改动文件清单（阶段 1 源码四件 + 测试一件）

| 文件 | 改动 |
| --- | --- |
| `src/components/gui/gui.jsx` | 新增 `.sidebar` Box 包裹既有 `MenuBar`（`className={styles.menuBarPosition}` 仍挂本体）；删除根 Box 内联 `minWidth/minHeight`；右区仍为既有 `.body-wrapper` 子树（类名保留给 addon，注释明示其右区工作面身份）。 |
| `src/components/gui/gui.css` | 新增 `.sidebar` 流体钳制条；`.page-wrapper` 补 `width:100%` 与双零 min；`.editor-wrapper` 改流体余量 Pane；`.menu-bar-position` 改填满侧栏；多 Pane 补 min 0（见下）。 |
| `src/components/menu-bar/menu-bar.css` | 根 `.menu-bar` 补 `min-width:0`，`flex-shrink:0→1`，随侧栏收缩、不再顶出溢出；内部条目 min 不变。 |
| `src/components/asset-panel/asset-panel.css`、`asset-panel/selector.css`、`sound-editor/sound-editor.css`、`target-pane/target-pane.css` | 骨架下一级 Pane 根补 min 双 0（审计定级 A1 `.wrapper`、A2 `.detail-area`、A3 `.editor-container`、A4 selector `.wrapper`、B1 `.target-pane`）：造型/声音两页签共用 asset-panel 链，缺 min 时子内容 min-content 顶高整 Pane 地板。selector 150px 宽与 stage-selector 72px/`flex-shrink:0` 本阶段不动（阶段 2/3）。 |
| `src/css/units.css` | 退役 `$menu-rail-width:5.75rem`（92px 固定菜单轨令牌，全仓已无引用），新增 `$sidebar-min-width:180px`、`$sidebar-max-width:400px` 为钳制带两端。 |
| `test/native-ui-regressions.test.mjs` | 新增阶段 1 骨架用例：钳制令牌存在、1024 预算与内联下限已删、editor Pane 无收缩锁、九个根 Pane min 0、九个根 Pane 与 A/B 级链根（asset-panel/sound-editor/target-pane）min 0、冻结钩子类名仍在 gui.jsx/gui.css。 |

#### 删除的写死点

- `gui.jsx` 根内联最小尺寸：删 `minWidth:1024+max(0,customStageSize.width-480)` 与 `minHeight:640+max(0,customStageSize.height-360)`，根不再以 1024×640 硬下限强制溢出与双横滚动条。
- `gui.css .editor-wrapper` 的 1024 预算：删 `flex-basis:calc(1024px-$menu-rail-width-408px-(($space+border)*2))` 与 `flex-shrink: 0` 声明，改 `flex-basis:0;flex-grow:1;flex-shrink:1;min-*:0` 吃舞台列旁余量；§1.1 的 1024 画布约 130px 塌陷根源由此移除，§1.3「画布约 490px」验算值待阶段 6 GPU 截图实测复核。
- `$menu-rail-width` 令牌删除：宽度真源收敛为 `.sidebar{flex-basis:clamp($sidebar-min-width,20%,$sidebar-max-width);flex-shrink:1}`。
- `.menu-bar-position` 固定轨宽删除：删 `flex:none;width:$menu-rail-width`，改 `flex:1 1 auto;width:100%;min-*:0` 填满新侧栏；类名本身保留（见冻结表）。
- 各 Pane 防收缩锁改零：`.tab-list`（`flex-shrink:0→1` 并补 min 0）、`.stage-and-target-wrapper` 补 `flex-shrink:1`/min 0；`.page-wrapper/.body-wrapper/.flex-wrapper/.tabs/.tab-panel/.blocks-wrapper/.target-wrapper` 补齐 min 0，允许等比收缩不横向顶出。`.stage-and-target-wrapper` 关于「1024 预算配平 padding」的注释同步删除。
- 舞台列基底（第一轮 GPU 截图探针抓到的回归）：初版给 `.stage-and-target-wrapper` 定 `flex-basis:0` + min 0 后，舞台列被压成 0 宽、舞台 canvas 推出视口（1920 档仅 7px 在屏内），定版改 `flex: 0 1 auto`（内容宽基底 + 可缩 + min 0），editor Pane（basis 0/grow 1）吃余量；流体舞台本体仍归阶段 2。
- 反馈钮白底：`.feedback-button{background-color:white}` 纯白硬编码使深色侧栏出现白色方块（§1.1 已记缺陷），阶段 1 改主题表面令牌 `$ui-tertiary` 消白条，页脚归位重排仍归阶段 3。
- 死令牌清理：删 `$full-size:1095px`（全仓零消费）；`$full-size-paint:1249px` 保留（selector.css 唯一消费，阶段 2/3 重定断点）。
- 跨仓延期登记：desktop 仓 `src-renderer-webpack/editor/gui/gui.css` 的 `#app{min-width:1024px;min-height:640px}` 会在桌面版渲染层重加根下限；桌面壳当前消费上游 scratch-gui 而非本地，且 Electron 最小窗已按 §1.6 移出本轮范围，故显式登记延期至桌面壳跟随本地 gui 依赖时同批清，不静默保留。
- 尚未删除的写死值（勿误记为已流体化）：`$tab-rail-width:5.5rem`（88px 页签竖轨）、舞台列自然宽、四档舞台尺寸与 `MediaQuery` 未约束宽计算、`.extension-button-container` 3.75rem×3.25rem，均留待阶段 2/3。

#### 保留给阶段 2/3 的项（阶段 1 未做）

阶段 2（右区工作台）：页签竖轨改右区顶部横向胶囊分段条 + 右侧积木搜索药丸（Ctrl+F 可达）；积木库阈值自动折叠图标轨 + 右区内锚定浮层（迟滞带、无宽度动画、单次 ResizeObserver 驱动 Blockly resize）；舞台纯流体 4:3（逻辑 480×360、后备分辨率按 DPR≤2、监视器百分比定位、坐标换算、删四档切换保留全屏）；角色区两行头 +「+角色」「+背景」内联钮；窄侧栏标签两行换行；画布技术安全底（如 160px）与设计死守分开记账（阶段 1 只落 min 0、未落该底）。

阶段 3（模式与浮层体系）：侧栏内部重排（品牌行/作品块、设置/文件/编辑/插件/高级五项导航与文件编辑 accordion、背包底部停靠约四成内部滚动、页脚帮助/反馈/版本行，左轨白色方块随此消灭）；造型/声音整右区接管且舞台画布保持挂载；右区限定模态小卡 + 左栏逃生确认 + 右下通知堆栈；设置双栏页；插件页（形态已于 2026-12-11 按用户真截图定版见 §1.3；当日已提前施工独立页 `addons.html` 的 Codex 化：大标题「让Surge Editor以你的方式工作」双语键、搜索+分组/状态双筛选、Featured 轮播横幅（提示胶囊+深色 CTA+竖排圆点）、Featured 平铺网格、开关移卡片右侧，编辑器内右区内嵌接线随布局重写）；背包跨区拖放回归。阶段 4（主题令牌/删自定义 accent/删菜单栏对齐）、阶段 5（欢迎整页首访）、阶段 6（截图扫测/CDP 复核）同样未在本节宣称完成。

#### addon 钩子冻结表（阶段 1 盘点，类名/元素身份不得变）

| 冻结钩子 | 锚定元素 | 已知消费者 | 阶段 1 处置 |
| --- | --- | --- | --- |
| `gui_tab-list_` + react-tabs 原生 `tab-list` | Tabs 内 react-tabs 原生 `ul`（代码/造型/声音三页签），阶段 2 改横向分段仍须保 `ul/li` 身份与子序 | find-bar（`waitForElement ul[class*=gui_tab-list_]` + 尾注 `width:100%`，本地以 `.tabs .tab-list` 提特异性抵御见 gui.css）、editor-devtools、editor-stage-left、editor-compact；`src/addons/api.js` 用 `[class^='react-tabs_react-tabs__tab-list']` 取 `children[2]` 为插入点 | 类与元素全保留；选择器面不动 |
| `gui_flex-wrapper` | `.body-wrapper` 内行向容器（editor-wrapper + 舞台列） | hide-stage、editor-stage-left、editor-devtools 与 find-bar（均 `closest(div[class*=gui_flex-wrapper])`） | 保留，仅补 min 0，overflow 不变 |
| `gui_editor-wrapper` | 积木库+画布 Pane（`flex-wrapper>editor-wrapper>tabs` 面包屑） | folders（`closest('[class*="gui_editor-wrapper"]')`） | 保留类名与层级，数值改流体 |
| `gui_body-wrapper_` | 右区根，与 `.sidebar` 同级 | hide-stage（`querySelector "[class*='gui_body-wrapper_']"`）、editor-compact、gamepad/debugger | 保留类名；新侧栏不得成为其父级 |
| `gui_blocks-wrapper_` | tab-panel 内的积木画布容器 | swap-local-global、hide-flyout（`querySelector '[class*="gui_blocks-wrapper_"]'`） | 保留，仅补 min 0；阶段 2 折叠浮层不得另起第二画布容器冒名 |
| `gui_extension-button-container_` | 分类列底部「加扩展」钮容器（绝对定位贴积木区底） | columns、editor-compact、editor-stage-left、hide-flyout | 保留类与定位语义，尺寸暂不改；插件页定稿前不得移位 |
| `gui_menu-bar-position` + `menu-bar_menu-bar` + `box_box` 复合 | MenuBar 根元素同身三类 | editor-compact（userstyle 复合选择器定置菜单栏）；menu-bar.css 的 editor-compact 防御规则依赖此复合 | 只外包 `.sidebar`，三类共挂本体不变 |
| `menu-bar_file-group` / `menu-bar_main-menu` | MenuBar 内文件组 / 主菜单容器 | file-group：mediarecorder（`waitForElement 'div[class*="menu-bar_file-group"]>div:last-child:not(.sa-record)'`）、editor-compact、custom-menu-bar；main-menu：block-count（`waitForElement "[class^='menu-bar_main-menu']"`） | MenuBar 内部阶段 1 未动；阶段 3 accordion 化须先回写本表并过 generated 回归 |

冻结规则：上表钩子的改名、换元素、拆复合任一发生，须先回写本表并同步本地适配边界（`src/addons/api.js`、`src/addons/conditional-style.js`，均在 pull 同步范围之外），再以 generated 内置 addon 清单回归为验收门禁（§1.4）。横切不变式（盘点确认、阶段 1 全部保持）：祖先链 `body > pageWrapper > (sidebar ‖ bodyWrapper) > flexWrapper > (editorWrapper ‖ stageAndTargetWrapper)`；同元素多类共存（tab 四类、MenuBar 根三类）；`[class^=…]` 锚点类排类表首位（`gui_tabs`、`gui_blocks-wrapper_`、react-tabs tab-list 首类）；页签 `ul/li` 语义与子序（`children[2]` 为 Sounds）；`sa-body-editor` 留 `document.body`。新 `.sidebar` 仅为本地布局类，暂不作 addon 钩子承诺。最高风险：阶段 2 动 `tab-list` 横向化与 api.js 的 `children[2]` 插入点，施工前逐 addon 复核。本节状态止于骨架落地，未含阶段 6 截图/扫测/CDP 结论。

### 1.8 阶段 2 执行记录：切片 A–E（2026-12-12）

> 范围 §1.5 阶段 2 全部：页签横向分段条（切片 A）、积木库阈值折叠（B）、流体舞台（C）、角色区两行头（D）、窄侧栏标签换行（E）。切片 A 的切换滑动动画为用户 2026-12-12 追加要求。

#### 结构（`gui.jsx`）

- `Tabs` 根从 `.editor-wrapper` 内部上移到 `.body-wrapper` 的直接子级并包住整个右区；首个孩子是 `TabList`（顶部条），随后才是 `.flex-wrapper`（editor + 舞台列）。`flex-wrapper` / `editor-wrapper` / `stage-and-target-wrapper` 类名与祖先关系不变，addon 的 `closest()` 不受影响。
- `TabList` 仍是 react-tabs 原生 `ul`，三个 `Tab` 仍是其直接 `li` 子级；子序 `[代码, 造型, 声音]` 不变。滑块指示器 `<span>` 渲染在三个 `li` **之后**，因此 `ul.children[2]` 仍是 Sounds，`api.js` 的 `afterSoundTab` 插入点不破；find-bar addon 自己追加的 `.sa-find-bar` div 仍在末位。
- 指示器几何由 `gui.jsx` 实测选中 `li` 的 `getBoundingClientRect()` 得到（`left/width/height`），写入 CSS 自定义属性；`ResizeObserver` 监听 `ul` 尺寸变化重测；`activeTabIndex`、`targetIsStage`（Costumes/Backdrops 文案变化）、`intl.locale`（译文宽度变化）都触发重测。react-tabs 的 `TabList` 是类组件、不转发 `ref`，故用 `id="workspace-tab-list"` 定位 ul。
- 搜索药丸不是新控件：它就是 find-bar addon（`enabledByDefault: true`）注入到 `ul` 末尾的 `.sa-find-bar`；本地只在 `gui.css` 用 `:global()` 覆盖对齐/尺寸。

#### 样式（`gui.css` / `units.css`）

- `.tab-list` 改为横向工具栏行：`position: relative`、`width: 100%`、`height: $workspace-header-height`（新令牌 3rem）、`flex-direction: row`、`border-bottom: 1px solid $ui-black-transparent`；删除竖轨宽度、`::before` 章节数字与 `align-items: stretch`。
- `.tab` 改胶囊：`border-radius: 999px`、行向图标+文字、`border: 1px solid transparent`；hover 用 `$ui-black-transparent` 半透明底；选中态本身不再画底，改由 `.tab-indicator` 画胶囊（`$ui-secondary` 底 + `border $ui-black-transparent` + `0 1px 2px $shadow`）。
- 选中滑动：`.tab-indicator--ready` 上 `transition: transform/width $duration-indicator $ease-standard`（180ms，计划既有令牌）；首次测量前不加 transition，避免入场飞入。面板切换附 120ms 透明度淡入（`tab-panel-fade-in`），不触发布局/Blockly resize。
- `.tab-list :global(.sa-find-bar/.sa-find-wrapper/.sa-find-input)`：药丸靠 `margin-inline-start: auto` 贴右、输入高 2rem、`border-radius: 999px`、`$ui-secondary` 底与发丝线；`:global()` 是必须的——gui.css 是 CSS Modules，不加会被哈希化而匹配不到 addon 类。
- `$tab-rail-width` 退役（全仓零消费），新增 `$workspace-header-height: 3rem`。

#### 验证（2026-12-12）

- `npm run test:unit` 51/51（新增 Stage 2 用例：竖轨令牌已删、横向 ul、指示器变量与 180ms 过渡、`:global` 药丸覆盖、指示器在三个 `li` 之后、Tabs 包 flex-wrapper）；`npx eslint src/components/gui/gui.jsx` 干净。
- GPU Chrome + cdp-shot（port 9335，1920×1080 / 1024×768）：
  - 动画实测：`before x=12` → 60ms `x=19.3` → 400ms `x=95.6`（代码→造型），`transitionDuration: 0.18s, 0.18s`，`aria-selected` 正确切换；
  - 1024：侧栏 205px，右区 819px，`ul` 无溢出（scrollW=clientW=819），搜索药丸 x=728/w=197，Blockly 工作区 393px（阶段 1 为 305px，88px 竖轨让位）；三档 `tabRects` 均 80×33；
  - 1920：搜索药丸贴右（x=1624/w=197），tabs 仍靠左；`ul` 子序 `LI,LI,LI,SPAN,DIV(sa-find-bar)`；无错误边界。
  - 证据：`test-evidence/ui-audit/shots/phase2a-tabs-1920.png`（造型选中）、`phase2a-tabs-1920-default.png`（代码默认）、`phase2a-tabs-1024.png`；探针在 `test-evidence/ui-audit/evals/phase2a-{layout,indicator,smoke}.js`。
- 插件独立页最终版重截并覆盖归档：`plugin-page-1920.png` / `plugin-page-1024.png`（大标题、副标题、搜索+双筛选、Featured 横幅胶囊+CTA+竖点、精选 2 列网格、右侧开关；1024 两列各 487px）。旧版截图（22:27/22:28 只有网格）已被覆盖。
- 已知缺口（按计划留给后续切片）：1024 画布仍 393px，未到 §1.3 验算的约 490px——需切片 B（积木库折叠为图标轨）与切片 C（流体舞台）共同达成；find-bar 在 1024 下宽度被压到 197px（placeholder 仍完整），若后续更窄再评估。

#### 切片 B：积木库阈值折叠（同日）

- 新增 `src/lib/block-library-fold.js`：阈值 `1360/1400`（进场/退场，迟滞带 40px）、图标轨 `52px`；`shouldFoldBlockLibrary` 为纯函数；`installBlockLibraryMetricsPatch` 一次性包装 `Blockly.WorkspaceSvg.getTopLevelWorkspaceMetrics_`，对带 `surgeBlockLibraryFold` 标记的工作区把 flyout 的 250px 从保留宽度里收回到画布、`absoluteLeft/toolboxWidth` 收为 52；`applyBlockLibraryFold` 在真实状态变化时只调用一次 `workspace.resize()`。
- 关键坑：`Blockly.WorkspaceSvg` 构造函数把 `options.getMetrics || 静态函数` 捕获为实例属性，补丁必须在 `inject` 之前安装；安装后再显式 `workspace.getMetrics = ...` 兜底（否则折叠后 viewWidth 仍扣 310，实测 91px）。
- `src/containers/blocks.jsx`：mount 时安装补丁 → inject → 应用初始折叠；`ResizeObserver` 观察 `document.documentElement`，只在跨迟滞带时 `setState` + 单次 apply；unmount 断开。`shouldComponentUpdate` 纳入折叠态。
- `src/components/blocks/blocks.jsx` / `blocks.css`：`blockLibraryFolded` 变成 `.folded` 根类；`@media` 不需要——CSS 只做图标轨：`.scratchCategoryMenu 52px`、隐藏 `.scratchCategoryMenuItemLabel`、气泡居中、无宽度过渡。
- 验证：`npm run test:unit` 52/52（新增 Stage 2 fold 用例：迟滞边界、补丁前后 viewWidth/absoluteLeft、单次 resize、CSS 52px 无过渡）；变窗扫测 `1920,1360,1359,1390,1400,1440,1024,1920` 全部 `horizontalOverflow:false`、无错误边界；折叠态 1024 `menu 52 / flyout x=258 / viewWidth 341 (=393-52)`，展开态 1920 `menu 60 / viewWidth 728 (=1038-310)`；1359 折、1390 保持折、1400 展开证明迟滞。证据 `test-evidence/ui-audit/shots/phase2b-fold-1024.png`、`phase2b-expanded-1920.png`、`phase2b-sweep-*.png`，探针 `evals/phase2b-fold.js`，扫测器 `test-evidence/ui-audit/cdp-resize-sweep.mjs`。
- 说明：1024 下 `viewWidth 341` 是切片 C 之前的值；C 把编辑器区做到约 542px 后应约 490px。折叠态 flyout 默认随首个分类打开并覆盖画布，点击画布外关闭，符合“点类目在右区内开锚定浮层”的锁定语义。

#### 切片 C：舞台纯流体 4:3（同日）

- `src/lib/screen-utils.js`：删除 `resolveStageSize`/`getMinWidth`；新增 `getFluidStageDimensions(availableWidth, customStageSize)`（减 2px 边框、按项目宽高比出高）、`getFullScreenStageDimensions`（原全屏视口逻辑）、`getRendererResizeDimensions`（按 `min(dpr,2)/dpr` 预缩放，让 scratch-render 的后备分辨率封顶 2x）。
- `src/lib/layout-constants.js`：删除 `STAGE_SIZE_MODES`/`FIXED_WIDTH`/`UNCONSTRAINED_NON_STAGE_WIDTH`/尺寸元数据；保留 `STAGE_DISPLAY_SIZES` 作为 Blocks/TargetPane/SpriteInfo 的 prop 契约（固定传 `full`）。`stageSize` reducer 保留 `'full'`，因为 `addons/api.js` 的 `sa-small-stage` 与 hide-stage 仍读该状态。
- `src/components/stage-wrapper/stage-wrapper.jsx`：`ResizeObserver` 只测 `.stage-canvas-wrapper.clientWidth`（高度变化不触发，避免自循环），把 `availableWidth` 传给 Stage；未测量/隐藏期间 Stage 仍挂载。
- `src/containers/stage.jsx`：非全屏用测量宽算尺寸、全屏用视口尺寸；`resizeRenderer()` 在 rect 为 0（hide-stage 折叠）时保持上次后备尺寸，正常时走 DPR 封顶 helper。`src/components/stage/stage.jsx` 只接收 `stageDimensions`，删除四档/`transformStyle`/minWidth。
- 舞台列（`gui.css`）：`flex: 0 1 auto; width: 34%`（1024 右区 819×34% = 278.5），另加 `:global(.sa-stage-hidden) .stage-and-target-wrapper { width: 0 }` 让 hide-stage 真正把空间还给编辑器。
- `stage-header`：编辑态只留全屏钮；为 hide-stage 保留 `stage-size-toggle-group > toggle-buttons_row` 与 small/large/full 三个惰性槽（CSS 默认 `display:none`，`.sa-stage-hidden` 时露出最后槽作为 addon 的恢复出口）。
- 监视器：`monitor-list` 用 `stageDimensions` 做 `stageSizeToTransform`（480×360 逻辑面按 scale 缩放）；`containers/monitor.jsx` 拖拽位移按 `getBoundingClientRect().width / offsetWidth` 折算回逻辑坐标。

验证（2026-12-12）：
- `npm run test:unit` 53/53（新增 slice C 用例：常量/解析器已删、34% 舞台列、ResizeObserver 测量、DPR 1/2/3 的 resize 请求、全屏 1028 高、hide-stage 槽保留）；eslint 干净。
- GPU（9336）：1920 舞台列 522.2、编辑器 1013.8、舞台 canvas 504×378；1024 舞台列 278.5（目标 277）、编辑器 540.7（目标 542）、Blockly 画布 487.7（目标 490）、canvas 261×196，均完整在屏、无错误边界。证据 `phase2c-stage-{1920,1024}.png`。
- 监视器：1024 下 `.monitor-overlay` 480×360、`matrix(0.54375,0,0,0.544444,0,0)`；5px 逻辑偏移实渲染 2.72px，拖动位移已折算。
- DPR：2x 屏 CSS 261×196 / 后备 522×392；3x 屏仍 522×392。运行时 1024→1920→1024 变窗尺寸正确；全屏 955×716 后可退回。
- addon：hide-stage 实测（隐藏时舞台列 0、编辑器 819.2、canvas 挂载且后备 261×196、恢复槽可点回 278.5）；editor-compact、editor-stage-left、debugger 实测通过（详情见子智能体回报）。
- 主线补验：`embed.html` 1920×1080 舞台 1371×1028、无纵向溢出；`index.html` 落地页舞台容器仍 480 级，未受流体化影响。
- 已知风险：1024 下 `sprite-info` 暂时 `scrollWidth 272 > clientWidth 263`（最右控件超视口 1.5px），留给切片 D 两行紧凑头；DPR>2 时 scratch-render `_updateOverlays` 仍按 `canvas.width/devicePixelRatio` 计算，视频/3D 覆盖层会偏小，属上游限制，GUI 层无法修。

#### 切片 D/E：角色区两行头与窄侧栏标签（同日）

- 角色区头（`sprite-info`）：改为两行 grid——行一名称 + x/y，行二显示开关 + 大小 + 方向；整头 `position: absolute` 锚定在 `target-pane`（新增 `position: relative`），跨角色列与右侧 72px 背景窄列。`target-pane.jsx` 用 `ResizeObserver` 把头部实际高度写入 `--target-pane-header-height`，作为角色列 `padding-top` 预留（默认 5.5rem 兜底），背景选择器仍为右侧窄列。
- 内联新增钮：新组件 `sprite-selector/add-asset-button.jsx` 渲染「+角色」「+背景」；主按钮点开小菜单，保留原 ActionMenu 的四个动作（库/绘制/随机/上传），复用现有 intl 键（`gui.SpriteInfo.sprite`、`gui.stageSelector.backdrops` 等）。原 `sprite-selector`/`stage-selector` 的右下悬浮 ActionMenu 删除；backdrop 动作逻辑上移到 `containers/target-pane.jsx`，隐藏 file input 改由 sprite-selector 持有。
- 角色网格：`sprite-selector` 改 flex column，`.scroll-wrapper` 内部 `overflow-y:auto`，删除 `height: calc(100% - $sprite-info-height)`。
- 侧栏标签（E，`menu-bar.css`）：`.menu-bar-item` 补 `height:auto; white-space:normal`；`.collapsible-label` 允许多行（`overflow-wrap:anywhere`）；用更高特异性覆盖 `settings-menu.css` 在 ≤1124px 隐藏设置标签的规则。未改 `menu-bar.jsx`。
- 验证（整合后）：`npm run test:unit` 53/53；全改动 21 个 JS/JSX eslint 干净。
  - 最终 GPU：`phase2-final-1920.png` / `phase2-final-1024.png`（`evals/phase2-integration.js`）。1024：侧栏 205、右区 819、顶栏 48、编辑器 541、Blockly viewWidth 489（目标 490）、舞台列 279（目标 277）、canvas 261×196、角色头 263×87、+角色/+背景 41×22 在头内、无横向溢出；1920：编辑器 1014、舞台列 522、canvas 504×378、角色头 506×87，无溢出。
  - 变窗扫测（`cdp-resize-sweep.mjs`，1920/1440/1280/1024/1920）：0 错误、0 横向溢出；舞台 504×378 → 374×281 → 330×248 → 261×196 → 504×378，1280/1024 折叠、1920/1440 展开；证据 `phase2-final-sweep-*.png`。
  - 子智能体实测：+角色→绘制 targets 2→3、+背景→绘制 backdrop 1→2；12 个角色时角色网格 `scrollHeight 444 > clientHeight 361`；侧栏五标签 1024 下 `scrollWidth=clientWidth` 且完整可见；`editor-stage-left` 启用后背景列在左、角色列在右、头部仍全跨。
- addon 回归缺口（记录，不静默）：按锁定规格移除两个悬浮 ActionMenu 后，非默认开启的 `paint-by-default`（无 `action-menu_main-button_`）与 `better-img-uploads`（无 `action-menu_more-buttons_` 锚点）不再生效；`sprite-properties`、`editor-compact` 对 `sprite-info` 固定高度的假设与新紧凑头不完全一致（均非默认开启，未做启用回归）。这是“取代右下悬浮圆钮”的直接结果，功能入口仍由新头部的四动作菜单保留。
- 语言密度备注：英文 1024 下 `+Backdrops` 较宽，名称输入被压到约 35px（中文约 59px），无溢出；若后续做窄语言细化可改窄宽纵向堆叠。

### 1.9 阶段 3–6 执行记录（2026-12-13）

- 阶段 3：新增 `workspace-page` Redux 状态；右区保持 Tabs/Blockly/Stage 挂载，设置/插件/欢迎以覆盖层切换；侧栏重排为品牌、作品块、五项导航、背包停靠、页脚；造型/声音全右区接管且舞台列仅隐藏不移除；modal/confirm portal 收口到右区 host；通知移右下；设置页与插件内嵌落地，插件搜索取消 20 条截断，BroadcastChannel 发布/接收分离。
- 阶段 4：保留 `lumen/onyx/hearth` 存储 ID，界面标签为 Lumen/A 冷灰/B 暖橙，自动深侧指向 A；GUI token 禁用纯黑纯白并采用用户指定浅色 `#fcfcfb/#f5f5f3`、暗色 `#0b0b0a/#151515/#1a1a19/#20201e`；自定义 accent 与菜单栏对齐入口/状态/持久化移除；新增 `tw:ui-contrast`；暗色字重令牌 360/460/660。
- 阶段 5：新增问卷式欢迎页，询问经验、用途、外观、密度；只应用主题、默认页签与首条提示；`tw:welcome-seen` 在完成、跳过、新建、打开、示例时写入；直接项目链接不显示欢迎。
- 用户追加细化：去装饰边框、1%–3% 微明度分层；输入焦点改双层 box-shadow；侧栏宽度在原约 20% 基础上减少 50px（钳制 130–350px）。
- 验证口径：收尾时 `test:unit` 62/62、全量 lint、webpack build 均曾通过；GPU Chrome 截取 `phase3-welcome-1920.png` 与 `phase3-settings-1920.png`。用户随后明确确认剩余验收已由其本人验证通过，阶段 6 按用户验收结论收口；`i18n:src` 在修复重复 ID 后遇文件占用，未完成最终复跑，作为已知非门禁缺口保留记录。




