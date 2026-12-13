# UI 重做交接文档（给下一个模型）

- 日期：2026-12-11 夜（2026-12-12 更新：阶段 2 切片 A–E 已落地）
- 工作区：`C:\Users\MSDN\Desktop\code\Surge Editor`（多仓库，根目录无版本控制）
- 编辑器仓：`scratch-gui/`（本轮全部改动只在这里；不要动 `scratch-vm/`、`scratch-l10n/`）
- 上位计划：`scratch-gui/docs/ui-rewrite-plan.md`（§1.2 证据、§1.3 锁定决策、§1.4 主题铁律、§1.5 六阶段、§1.7 阶段 1 执行记录、§1.8 阶段 2 执行记录 A–E + addon 钩子冻结表）
- 状态一句话：阶段 1–5 已落地；阶段 3 侧栏/右区页面/浮层/插件内嵌、阶段 4 主题、阶段 5 问卷式欢迎页均已实现。阶段 6 的剩余验收已由用户本人验证通过，详细口径见计划 §1.9。

## 0. 接手顺序（先读什么）

1. 本文件。
2. `scratch-gui/docs/ui-rewrite-plan.md` §1.2–§1.8（不要跳：锁定决策、冻结表、阶段 1/2 执行记录都在里面）。
3. `scratch-gui/docs/ProjectOverview.md`（项目身份、React UI 与 themes 体系、addon 边界、测试栈）。
4. 按任务查根层 `docs/`：构建/测试看 `docs/BuildAndVerify.md`，截图证据看 `docs/VerificationPlaybook.md`，文案看 `docs/TranslationPipeline.md`，命令异常看 `docs/WindowsHost.md`。
5. 再看 `git -C scratch-gui status`：工作树很脏（见 §6 的脏树警告），先分清哪些是本轮改动、哪些是先前遗留，禁止盲目回滚或整体提交。

权威优先级：用户原话 > 本交接 > 计划正文（§1.3 已锁规格勿重议）> 代码注释。计划文件头部标题里“未执行”字样已过时，以 §1.7 执行记录为准。

## 1. 已锁定规格（四轮盘问拍板，不要重议）

### 1.1 框架与比例

- 左侧栏 fluid 约 20%（20% + 180–400px 钳制带），常驻完整高度；右侧 80% 是唯一工作面。
- 所有弹窗、浮层、页面只在右区展开；左栏永远可见、永远可点，不被遮罩盖住、不 inert。
- 根布局比例化：删除 `.editor-wrapper` 的 1024 写死 `flex-basis` 与 `flex-shrink: 0`（阶段 1 已删）；设计层面无固定像素死守（等比全缩），仅保留防崩溃技术安全底（如画布 160px 下限），安全底与设计死守分开记账。
- 环境下限（Electron 最小窗、768 平板、125% 缩放）已裁定移出本轮范围，不设验收门禁。

### 1.2 右区三栏与各部件

- 经典三栏平移并轨：积木库（分类列+列表）| 画布 | 舞台列（舞台在上、角色在下）。现行 92px 菜单轨与 88px 页签轨并入新侧栏体系（菜单轨已并，页签轨见下）。
- 页签改为右区顶部横向分段条（代码 | 造型 | 声音，Codex 风胶囊分段），常驻右区顶部；积木搜索药丸在分段条右侧，Ctrl+F 仍可达。
- 积木库阈值自动折叠：低于阈值收为分类图标轨，点类目在右区内开锚定浮层拾取；阈值带迟滞防抖；折叠不做宽度过渡动画；切换后单次 ResizeObserver 驱动 Blockly resize（连环 resize 是历史白条成因）。
- 舞台纯流体 4:3：逻辑 480×360 不变，后备分辨率按 DPR（上限 2）渲染、CSS 按容器宽等比缩放；移除现行四档显示切换（large/small/constrained/full），保留全屏钮；变量监视器跟舞台整体缩放（逻辑坐标百分比定位）。
- 造型/声音整右区接管：Vectora（SVG iframe）、scratch-paint（位图）、声音编辑器占满全右区；舞台列隐藏期间渲染画布保持挂载（CSS 隐藏、后备分辨率不变），禁止卸载导致 WebGL 重初始化/尺寸归零。
- 角色区头紧凑两行：行一角色名+x/y，行二大小/方向/显示开关，右侧并排「+角色」「+背景」内联钮（取代右下悬浮圆钮）；下方网格内部纵滚；背景选择器维持角色区右侧窄列。

### 1.3 弹窗、页面与项目状态

- 模态确认走右区居中小卡（上限约 480px 级），遮罩只盖右区；左栏可点逃生：干净状态关弹窗并导航，脏表单先确认放弃。
- 保存/导出等成功反馈走右下通知堆栈（非模态、自动消）。设置与插件是大表面，走页面替换，不走模态。
- 项目块在侧栏顶（作品名输入、已保存状态点、查看作品页面）；加载态走右区骨架屏，侧栏可见可点。项目状态真源 `src/reducers/project-state.js` 不动，只改呈现位置。
- 首次打开为右区欢迎整页（标题+新建/打开/示例），标记写 localStorage（键名施工时定，对齐 `tw:*` 键风格），访问过不再显示；教程入口移侧栏页脚「帮助」行。

### 1.4 侧栏内部（从上到下，阶段 3）

- 品牌行；作品块；全局导航五项（设置/文件/编辑/插件/高级），文件与编辑为侧栏内展开子列表（accordion，新建/打开/保存到电脑/导出等即时动作不出侧栏）。
- 背包收侧栏底部停靠：收起一行头，展开占侧栏下部约四成并内部滚动；条件渲染与现状 `backpackVisible` 对齐。
- 页脚文字行：帮助、反馈、版本。现状左轨白色方块随此归位消灭；反馈钮深色底色异常是已知缺陷，新样式禁止复现（阶段 1 已先修颜色，归位重排在阶段 3）。
- 窄宽策略：侧栏标签两行换行保全字（不用 icon-only、不用省略号截断），行高随折行加倍，纵向预算靠背包停靠区可折叠高度吸收。

### 1.5 页面级规格

- 设置页：右区双栏（左子导航：语言/界面主题/积木颜色；右详情单列）。主题项：自动（深色→A 冷灰、浅色→lumen）/ lumen / A 冷灰 / B 暖橙。「菜单栏对齐」设置删除（新布局左栏固定）。高级按设置页同构分组开关列表处理（默认稿）。
- 插件页：进右区整页，侧栏「插件」导航进入。形态见 §3.2（独立页与编辑器内嵌均已完成）。
- 文件/编辑：accordion 子列表；最近作品整页管理未采纳。

### 1.6 主题铁律（定死，无例外）

- 任何主题配色禁用纯黑与纯白：表面/文字/边框/遮罩一律用带色近黑/近白中性色（含三短 hex 形式禁止）。豁免只有内容色：舞台渲染画布与积木语义色是项目内容，不改色。
- 自定义 accent 废弃：设置删「主题色」自定义入口，存量自定义值迁移回当前主题预设；A 蓝/B 橙预设强调色作为主题内置令牌只用于强调元素。`tw:theme` 持久化保留，仅关闭 accent 自定义通道。
- 双主题落位：A 冷灰替换 onyx，B 暖橙替换 hearth，lumen 浅色保留；自动深色侧指向 A。

### 1.7 addon 兼容（冻结面）

- 新 DOM 保留 addon 实际匹配的关键类名钩子；冻结清单与消费者在计划 §1.7 冻结表，施工前先读表。
- 位置变化引发的样式差，只收口在本地适配边界：`scratch-gui/src/addons/api.js`、`src/addons/conditional-style.js`（两者在 pull 同步范围外）。不要去改 generated 内置 addon 源码。
- generated 内置 addon 清单回归是验收门禁。最高风险：阶段 2 把 `tab-list` 横向化会碰 `api.js` 的 `children[2]` 插入点，施工前逐 addon 复核。
- 分类列底部橙钮打开的是 VM 扩展库（`onExtensionButtonClick` → ExtensionLibrary），与插件页无关；其去留阶段 3 裁定，不要误接成插件页入口。

## 2. 构建与命令（都在对应仓库目录内执行）

- 起 dev server（`scratch-gui/` 内）：`npm start`（端口 8601）。长跑用后台任务起，收尾只杀自己起的 pid，做法见 `scratch-gui/.dsh/skills/env-workflow/SKILL.md`。
- 单元门禁（每阶段必跑）：`npm run test:unit`（`scratch-gui/` 内）。
- eslint（改动文件）：`npx eslint <file>`；只对自己改的文件用 `--fix`，且跑完核 diff，别让 fixer 顺手改无关行。
- 文档校验（改完任何 AGENTS.md 或 docs 正文后）：在工作区根目录 `node scripts/check-agents.mjs`。
- 不要手改生成物：`build/`、`dist/`、`src/addons/generated/`（由 `src/addons/pull.js` 产生）。

## 3. 已完成工作

### 3.1 阶段 1 布局骨架（已落地、已验证，停在阶段 1）

范围仅计划 §1.5 阶段 1，不含阶段 2–6。改动文件：

| 文件 | 改动 |
| --- | --- |
| `scratch-gui/src/components/gui/gui.jsx` | 新增 `.sidebar` Box 包裹既有 MenuBar（`menuBarPosition` 类仍挂本体）；删根 Box 内联 1024×640 下限；右区仍是 `.body-wrapper` 子树（类名保留给 addon） |
| `scratch-gui/src/components/gui/gui.css` | `.sidebar` 流体钳制条；删 `.editor-wrapper` 的 1024 `flex-basis` 与收缩锁；九根 Pane 补 min 0 |
| `scratch-gui/src/components/menu-bar/menu-bar.css` | 可收缩、随侧栏伸缩；修反馈钮纯白底（改 `$ui-tertiary`） |
| `scratch-gui/src/css/units.css` | 退役 `$menu-rail-width`/`$full-size` 死令牌；新增 `$sidebar-min-width:180px`、`$sidebar-max-width:400px` |
| `src/components/asset-panel/asset-panel.css`、`asset-panel/selector.css`、`sound-editor/sound-editor.css`、`target-pane/target-pane.css` | 链根 Pane 补 min 0（审计 A1–A4/B1） |
| `scratch-gui/test/native-ui-regressions.test.mjs` | 新增阶段 1 骨架断言（钳制令牌、1024 预算已删、Pane min 0、冻结钩子类名仍在） |
| `scratch-gui/docs/ui-rewrite-plan.md` | 第二轮计划正文（当前为未跟踪文件，见 §6） |

验证：`test:unit` 50/50；GPU 截图 `test-evidence/ui-audit/shots/phase1-gpu-1920.png`、`phase1-gpu-1024.png`——侧栏两档恰 20.0%，舞台 canvas 完整在屏，白条消失，无控制台错误。已知缺口：1024 档画布仍窄（Blockly 约 305px)，490px 验算要等阶段 2 流体舞台 + 积木库折叠后复核，勿提前宣称达标。

关键回归教训：给 `.stage-and-target-wrapper` 定 `flex-basis:0` 会把舞台列压成 0 宽（探针抓到 canvas 只剩 7px 在屏内）；定版是 `flex: 0 1 auto`。改舞台列宽度分配前先想这条。

### 3.2 插件页 Codex 化（独立页与编辑器内嵌均已完成）

2026-12-11 夜用户拍板“先把插件页重写成 Codex 样子，做完休息；布局重写明天”。落地范围是独立页 `addons.html`（`src/playground/addon-settings.jsx` 入口 → `src/addons/settings/settings.jsx`/`settings.css`），不是编辑器内嵌页。改动文件仅四件：

- `scratch-gui/src/addons/settings/settings.jsx`
- `scratch-gui/src/addons/settings/settings.css`
- `scratch-gui/src/addons/settings/en.json`（新增键）
- `scratch-gui/src/addons/settings/translations.json`（仅 zh-cn/zh-tw 外科式插入同批键）

已实现形态（与计划 §1.3 定版对齐，并按用户 22:26 给的目标截图细化）：

- 居中大标题「让Surge Editor以你的方式工作」：键 `pageHeading`，文案含 `{APP_NAME}` 占位、JSX 里 `replace('{APP_NAME}', APP_NAME)`；英文 “Make {APP_NAME} work your way”；中文在 zh-cn/zh-tw。其余语言文件无此键、回落英文（合并逻辑是英文打底 + locale 覆盖，缺键不缺失）。
- 副标题 `pageSubheading`；英文走 en.json，中文走本地表。
- 工具行：搜索框（占满页眉行，placeholder 已改 `searchPlugins` = “Search addons”/“搜索插件”）+ 两个下拉：分组筛选（全部/最新（n）/其他（n）/危险（n），复用 `groupNew/groupOthers/groupDanger` 并替换 `{number}`）+ 状态筛选（全部/已启用/已禁用，新键 `statusFilter/statusEnabled/statusDisabled`）。
- Featured 轮播横幅：取 `tags` 含 `recommended` 且不含 `danger` 的扩展列表做轮播（圆点手选切换，无自动轮播定时器），渲染条件 = 无搜索且双筛选都为“全部”。中央提示胶囊 = 图标 + “名称——一句说明”（单行省略号截取）；下方深色 CTA 钮文案 `featuredEnable`（“Try in editor”/“在编辑中试用”），点击走 `SettingsStore.setAddonEnabled(id, true)` 真启用（与卡片开关同一条路径，靠 store 事件刷新状态）；已启用时钮禁用显示 `featuredEnabled`。竖排圆点在横幅右侧，选中态用 `$text-primary`。
- Featured 平铺网格（默认态）：不再渲染可折叠分组（旧 `AddonGroup` 组件已删、其唯一用图标 `expand.svg` 的 import 已删），改一整张网格：顺序为 最新组 → 其他组 → 危险组（危险垫底），上方小标题 `featured`（“Featured”/“精选”）。分组筛选命中时渲染该组平铺（无标题）；搜索命中沿用既有加权搜索且保留 `slice(0, 20)` 截断（未放开，见 §5 未决项）。状态筛选对搜索/分组/默认三路统一生效。
- 卡片：2 列网格（≤900px 单列），卡片边框/圆角精修；启用开关从标题左侧移到卡片右侧操作区（重置钮仍在开关旁，仅启用且有设置项时出现）；标题加粗；未启用时说明文字改为整行换行显示（不再单行省略号）；启用后卡内自动展开详情与设置控件的现语义保持不变（不新增齿轮钮——现实现本无此钮）。
- 页脚保留：Reset All / Export / Import、unsupported 列表、版本字（点击切 debug 显示 id）。Dirty「Reload now」广播重载语义未改。
- 搜索现成能力未动：页眉搜索框、`search.js` 加权引擎、挂载自动聚焦、Ctrl/Cmd+F、打字跳转、hash 深链定位（`getInitialSearch` 把 addonId 换显示名）。

配色：新增样式只用主题令牌（含胶囊/CTA 的 `$text-primary` ↔ `$ui-primary` 反转用法），没有新增硬编码纯黑/纯白色值；但令牌值本身的禁纯黑纯白审计属阶段 4，不要提前宣称全仓合规。

阶段 3 内嵌已完成：模块顶层副作用移至独立页入口；内嵌不读/改编辑器 hash、不抢 body 键盘；CSS 已作用域化；导出复用 `downloadBlob`；`render-interface` 在编辑器内 dispatch 内部页面；BroadcastChannel 发布/接收分离；内嵌 Reload 先经右区确认；旧书签 `addons.html#id` 保持兼容。

验证状态（诚实口径）：`test:unit` 通过、eslint 干净。2026-12-12 已把最终版形态用 GPU Chrome 重截并覆盖 `test-evidence/ui-audit/shots/plugin-page-1920.png` / `plugin-page-1024.png`：大标题「让Surge Editor以你的方式工作」+ 副标题 + 搜索+双筛选（分组/状态）+ Featured 横幅胶囊/CTA/竖排点 + 精选 2 列网格 + 右侧开关；探针 `evals/plugin-page-final.js` 确认 heading/2 selects/81 卡片/24 个 featured 点/无错误边界。

### 3.3 文档

- `scratch-gui/docs/ui-rewrite-plan.md`：§1.2 已回写插件页真截图证据与“仍待核对”项；§1.3 插件页定版；§1.6 形态进入条件已解除；§1.7 阶段 1 执行记录与冻结表；§1.8 阶段 2 执行记录（切片 A–E）；阶段 3 保留项一句带过插件页独立页施工。
- 本交接文档：`scratch-gui/docs/ui-rewrite-handoff.md`。

### 3.4 阶段 2：右区工作台（2026-12-12 已落地，A–E 全切片）

计划 §1.8 有逐片细节；这里只留接手要点。

- 改动文件：`src/components/gui/gui.jsx`、`gui.css`、`src/css/units.css`、`src/containers/blocks.jsx`、`src/components/blocks/{blocks.jsx,blocks.css}`、新增 `src/lib/block-library-fold.js`、`src/lib/{layout-constants,screen-utils}.js`、`src/containers/{stage,stage-wrapper,stage-header,monitor,target-pane,stage-selector}.jsx`、`src/components/{stage,stage-wrapper,stage-header,monitor-list,monitor,target-pane,sprite-info,sprite-selector,stage-selector}/*`、新增 `sprite-selector/add-asset-button.{jsx,css}`、`src/components/menu-bar/menu-bar.css`。
- 页签：Tabs 根包住整个右区；`ul.tab-list` 横向胶囊条（保 `gui_tab-list_` 与 `li` 子序，`children[2]` 仍是 Sounds）；指示器 `<span>` 渲染在三个 `li` 之后，180ms 滑动（`$duration-indicator`）+ 面板 120ms 淡入；find-bar addon（默认开启）的搜索药丸在 `ul` 末位，靠 `gui.css` 的 `:global(.sa-find-*)` 右对齐。
- 积木库：窗宽 <1360 折为 52px 图标轨（>1400 展开，迟滞带）；flyout 变为锚定浮层覆盖画布；`block-library-fold.js` 一次性包装 `WorkspaceSvg.getTopLevelWorkspaceMetrics_` 把 250px 还给画布——补丁必须在 `inject` 前安装（WorkspaceSvg 构造时把 `options.getMetrics` 捕获为实例属性）。每次真实折叠只 `workspace.resize()` 一次；`ResizeObserver` 观察 `document.documentElement`。
- 舞台：纯流体 4:3，`getFluidStageDimensions` 从 `.stage-canvas-wrapper` 实测宽算尺寸；DPR 后备分辨率封顶 2x（`getRendererResizeDimensions`）；四档切换删除，`stage-header` 只留全屏钮，但保留 hide-stage 需要的 toggle 行与三个惰性槽（`.sa-stage-hidden` 时露出恢复槽）。舞台列 `width:34%`，hide-stage 时归零。监视器随舞台 `scale()` 缩放、拖拽位移折算回逻辑坐标。
- 角色区：两行紧凑头（名称+x/y；显示+大小+方向），整头绝对定位跨角色列+背景窄列，高度经 ResizeObserver 写入 `--target-pane-header-height`；「+角色」「+背景」内联钮（`add-asset-button`，四动作菜单）取代原右下悬浮 ActionMenu；角色网格内部纵滚；背景选择器仍是右侧 72px 窄列。
- 窄侧栏：`menu-bar.css` 标签 `white-space: normal`，覆盖 `settings-menu.css` 在 ≤1124px 隐藏设置标签的规则；1024 下五标签完整。
- 门禁与证据：`test:unit` 53/53（新增 A/B/C 三组阶段 2 断言）；全改动 21 个 JS/JSX eslint 干净；`phase2-final-{1920,1024}.png` + `phase2-final-sweep-*.png`；1024 实测编辑器 541、Blockly viewWidth 489、舞台列 279、canvas 261×196，1920 编辑器 1014、舞台列 522、canvas 504×378，全程无横向溢出/错误边界。
- 兼容缺口（已记录，见计划 §1.8）：移除两个悬浮 ActionMenu 后，非默认开启的 `paint-by-default`、`better-img-uploads` 失去锚点；`sprite-properties`、`editor-compact` 的固定高度假设未启用回归。

## 4. 没做完 / 不要误认为已完成（按阶段）

- 阶段 2（右区工作台）已在 2026-12-12 完成 A–E 五片，记录在计划 §1.8 / 本文件 §3.4；不要把它再列为未做。
- 阶段 3（模式与浮层，已完成）：侧栏内部重排、造型/声音整右区接管且舞台画布保持挂载、右区限定模态小卡+左栏逃生脏确认+右下通知堆栈、设置双栏页、插件页编辑器内嵌、背包跨区拖放回归均已落地。
- 阶段 4（主题，已完成）：A/B 令牌落盘与禁纯黑纯白断言、删自定义 accent 入口+存量迁移、删「菜单栏对齐」设置项均已完成。
- 阶段 5（首次引导，已完成）：问卷式欢迎整页、场景预设与 `tw:welcome-seen` 首访标记已完成。
- 阶段 6（验收，用户已确认）：剩余变窗扫测与四个交互态 CDP 复核已由用户本人验证通过。桌面仓 `#app` 的 1024×640 下限仍按既定范围延期，不在本轮静默修改。

## 5. 未决问题（到对应阶段再向用户确认，不要私自拍死）

1. 内嵌插件页是否保留 Featured 轮播横幅与双筛选（分组/状态）；Codex 原图第二下拉是来源类 “Built by OpenAI”，Surge 已映射为分组+状态两维，此映射请用户在内嵌阶段确认。
2. 分类列底部旧「添加扩展」橙钮去留与侧栏新入口并存关系（阶段 3 裁定）。
3. 搜索结果 `slice(0, 20)` 截断在内嵌后是否放开。
4. ~~积木库折叠阈值具体像素~~（2026-12-12 已定：窗宽 <1360 折为 52px 图标轨、>1400 展开，迟滞带 40px；1024 实测 Blockly viewWidth 489≈490）。
5. 欢迎页 localStorage 键名与后续打开行为规则（阶段 5 定一条并写回计划）。
6. 设置页子导航最终清单（待 Codex 设置页官方截图，见 §8 图片清单 P0-1）。

## 6. 工作树警告（重要）

写本文时刻 `git -C scratch-gui status` 显示大量与本轮无关的改动/删除（多份 AGENTS.md、docs 正文删改、README、`vectora-*` 文档、以及六份 `docs/md3-*` 文档被删等）。这些不是本轮 UI 改动引入的，接手后不要顺手回滚、不要整树提交。

本轮归属文件只有：

- 阶段 1：`src/components/gui/gui.jsx`、`src/components/gui/gui.css`、`src/components/menu-bar/menu-bar.css`、`src/css/units.css`、`src/components/asset-panel/asset-panel.css`、`src/components/asset-panel/selector.css`、`src/components/sound-editor/sound-editor.css`、`src/components/target-pane/target-pane.css`、`test/native-ui-regressions.test.mjs`（另 `test-evidence/ui-audit/task-8-addon-compat.md` 有 2 行相关小改）。
- 阶段 2（2026-12-12）：`src/components/gui/gui.jsx`/`gui.css`、`src/css/units.css`、`src/containers/{blocks,stage,stage-wrapper,stage-header,monitor,target-pane,stage-selector}.jsx`、`src/components/blocks/{blocks.jsx,blocks.css}`、新增 `src/lib/block-library-fold.js`、`src/lib/{layout-constants,screen-utils}.js`、`src/components/{stage,stage-wrapper,stage-header,monitor,monitor-list,target-pane,sprite-info,sprite-selector,stage-selector}/*`、新增 `src/components/sprite-selector/add-asset-button.{jsx,css}`、`src/components/menu-bar/menu-bar.css`、`test/native-ui-regressions.test.mjs`。
- 插件页：`src/addons/settings/` 四件（jsx/css/en.json/translations.json）。
- 文档：`docs/ui-rewrite-plan.md`（**未跟踪**，`git status` 里是 `??`，小心别被清理工具扫掉）、`docs/ui-rewrite-handoff.md`（本文）。
- 证据工具：`test-evidence/ui-audit/cdp-resize-sweep.mjs`（新增）、`evals/phase2-*.js`、`shots/phase2-*`、`shots/plugin-page-*`。

提交策略：推送发往 `origin`（`CxyWindows6/*` fork，只推本 fork 的 main），细节先读根层 `docs/Repositories.md` 与 `ProjectOverview.md` 的发布分支规则。本轮会话没有执行任何 commit/push。

## 7. 运行时与证据状态（接手先处理）

- 8601 dev server：2026-12-12 阶段 2 会话期间在跑，会话结束后按需以 `scratch-gui` 内 `npm start` 后台重启，别假设还在。端口与清理约定见根层 `docs/WindowsHost.md`。
- 增量编译滞后坑（已真实发生）：改了 `settings.jsx` 的 render 后，旧 server 内存里的 bundle 长时间不更新，页面拿到的是“有新 CSS 映射、无新 render”的半截产物，外观像浏览器缓存但与缓存无关。判别法：`curl` 下 `http://127.0.0.1:8601/js/editor.js`，搜字符串 `featuredCapsule`、`pageHeading`、`Module build failed`。重启 server 后再搜才可信。阶段 2 还遇到一次“刚改完立即导航”拿到半截 bundle 触发错误边界，等 webpack 打印 `Compiled successfully` 后再截图。
- 截图铁律：必须 GPU 加速 Chrome（`test-evidence/ui-audit/bitmap-chrome.ps1` 起，参数 `--enable-gpu --use-angle=d3d11`，无 `--disable-gpu`）+ `test-evidence/ui-audit/cdp-shot.mjs`（`--wait 15000`）。禁用 `--disable-gpu` 的 shot.ps1 充数。证据存 `test-evidence/ui-audit/shots/`。变窗扫测用新增的 `cdp-resize-sweep.mjs`（同端口连续改宽度，读折叠/画布/溢出/错误边界）。
- 现有可信证据（2026-12-12）：阶段 1 `phase1-gpu-{1920,1024}.png`；插件页最终版 `plugin-page-{1920,1024}.png`（已覆盖旧版）；阶段 2 `phase2a-tabs-*`、`phase2b-fold-*`/`phase2b-sweep-*`、`phase2c-stage-*`、`phase2de-target-*`、`phase2-final-{1920,1024}.png`、`phase2-final-sweep-*.png`。探针在 `evals/phase2{-a,-b,-integration}*`。
- 接手第一小时清单：①读 §0；②`git status` 分清脏树（阶段 2 后文件更多，见 §6）；③跑 `npm run test:unit` 复核 53/53；④后台起 server → curl 探针验 bundle → 需要时重截阶段 2 最终版；⑤按计划 §1.5 阶段 3 第一切片推进（侧栏内部重排）。

## 8. 请用户准备的图片（重点）

### 8.0 总原则：哪些不用你拍

- 现行 Surge 界面（编辑器、现插件页、Vectora/声音页签等）不用你拍：下一个模型会自己起 server 用 GPU Chrome 截，还能顺带做 DOM 探针。
- 你要准备的只有一类：**目标参照图**——将来要照着做的样貌，而这些样貌系统里现在没有（主要指 Codex 官方界面）。文字描述代替不了版式、密度、选中态这些细节，所以这部分只能靠图。
- 拍不齐不阻塞全部工作：阶段 2 大多能按计划 §1.3 文字规格先施工；真正被图卡住的只有设置页子项组织（阶段 3）和主题细节（阶段 4）。图迟到时先按 §5 默认推进，图到后回写计划再调整。

### 8.1 拍摄规格（每张都适用）

- 放哪：`test-evidence/ui-audit/refs/`（目录尚不存在，请新建；或直接在聊天里发图并注明编号，模型会归档）。
- 原图：PNG 原始截图文件，不要先压缩成小图；聊天发送可能被压缩，能落盘给文件路径最好。
- 全幅：整窗截图（含窗口边框/标题栏边缘），不要只截局部。局部特写可以额外附一张，但不能替代全幅。
- 别用手机拍屏幕。系统缩放尽量 100%，并在文件名或附言里注明：窗口尺寸、浅色/深色主题、界面语言。
- 文件名（建议）：`refs/<编号>-<主题>-<状态>-<宽>x<高>.png`，例：`refs/P0-1-codex-settings-nav-1920x1080.png`。
- 每张附一句话即可：这张看什么（例：看左栏选中态和子页密度）。不用标注长文。

### 8.2 P0：必须有（对应阶段开工前要）

| 编号 | 要什么图 | 具体拍法 | 用来定什么 |
| --- | --- | --- | --- |
| P0-1 | Codex 设置页全图（官方） | 打开 Codex 设置，整窗全幅一张；左侧导航、当前选中项、右侧详情全部在画面内。若有多个子页（通用/外观/模型等），每个子页各一张全幅 | 阶段 3 设置双栏页的左子导航顺序、分组方式、详情密度（计划 §1.2 已登记此项待核对，别凭印象猜） |
| P0-2 | Codex 插件页在应用内的全貌（不是单独裁切的页面特写） | 整窗全幅：左栏能看到“插件”选中行，右侧大标题、搜索+两个下拉、Featured 横幅、卡片列表同框；列表装不下时再补一张滚到下半段的全幅 | 阶段 3 插件页内嵌右区时的比例、横幅层级、工具行对齐；独立页已照聊天里的截图做过一版，但原图没有进仓库，需重新落盘存档 |
| P0-3 | Codex 外观/主题设置页全图 | 同 P0-1 的拍法，但停在能看到主题选项（浅色/深色/跟随系统之类）、强调色、字体/密度控件的那个子页上、点开状态 | 阶段 4 的设置项清单：哪些项存在、开关长相，尤其确认没有我们已废弃的“自定义 accent”类入口 |

如果这周只能准备三张，就准备 P0-1、P0-2、P0-3。

### 8.3 P1：强烈建议（对应切片开工前补）

| 编号 | 要什么图 | 具体拍法 | 用来定什么 |
| --- | --- | --- | --- |
| P1-1 | Codex 顶部分段控件参照 | 一张全幅（看它在窗口里的位置与上下文）+ 一张局部特写（胶囊分段长相、选中态、左右留白） | 阶段 2 页签横向分段条的尺寸与选中态语言 |
| P1-2 | 侧栏折叠态参照 | Codex 或任何喜欢的 IDE：侧栏收成窄图标轨时的全幅一张；若它有悬停展开/浮层，浮层打开状态再一张 | 阶段 2 积木库折叠成图标轨 + 右区锚定浮层长相 |
| P1-3 | 弹窗只盖右区参照 | 任意应用里一张“弹窗出现时左侧导航仍露在外面可点”的全幅；没有现成例子就画个草图也行（系统画图/纸上手绘拍成图都可） | 阶段 3 右区限定模态的落位与逃生交互 |
| P1-4 | 背包拖放进行时 | Surge 里把书包展开，一手按住缩略图正往画布/舞台上拖的瞬间截全幅（用您自己的窗口截；拖放中截图可能要麻烦一次，这张对阶段 3 回归最有价值） | 阶段 3 背包停靠 + 跨区拖放回归的拖影/落点规则 |
| P1-5 | 欢迎/首启页参照 | Codex 或喜欢的任何应用的首次打开欢迎屏全幅一张 | 阶段 5 欢迎整页的入口排布（新建/打开/示例） |
| P1-6 | 舞台监视器缩放参照 | Scratch 或 TurboWarp 里舞台拉大拉小、监视器跟着变大的两张全幅（能截到最好；截不到就跳过，阶段 2 会按百分比定位自实现并探针验证） | 阶段 2 流体舞台 + 监视器跟随的做法核对 |

### 8.4 P2：有最好（不阻塞任何阶段）

- 喜欢的冷灰/暖橙配色案例：任意应用的深色/浅色界面全幅各一（阶段 4 令牌定值时参考气质，不要照抄数值）。
- 窄窗口降级参照：把参考应用窗口拉到 1024 宽左右的全幅一张（本轮环境下限移出范围，仅作远期参考）。
- Electron 浮动窗质感参照：桌面版窗口边框/圆角特写（归桌面壳话题，Web 端只做根容器边框）。
- 字体与图标密度特写裁切（在全幅之外额外附的局部图）。

### 8.5 明确不需要的图

- 现行 Surge 编辑器截图（模型自截）、现插件独立页截图（已有，模型重截即可）、代码截图、报错弹窗的局部裁切（出错时要全幅）、手机拍屏照片。

### 8.6 每张图回写要求（模型侧）

图到手后下一个模型必须：存入 `refs/` 并按编号命名 → 在计划 §1.2 记一条“已核对”（日期 + 文件名 + 结论）→ 冲突时以图为准修订 §1.3 对应条并注明改版日期。不要只看聊天的图然后凭记忆施工。

## 9. 下一步施工顺序（建议）

阶段 2 的 1–5 项（插件页重截、A 页签、B 积木库折叠、C 流体舞台、D/E 角色区与侧栏标签）已于 2026-12-12 全部完成，不要再重复施工；记录见计划 §1.8 与本文件 §3.4。

1. 阶段 3 第一切片（侧栏内部）：按计划 §1.3 做品牌行、作品块上移、设置/文件/编辑/插件/高级五项导航与文件/编辑 accordion、背包底部停靠（约四成高、内部滚动）、页脚帮助/反馈/版本行。开工前重读 §1.4 侧栏规格、`src/components/menu-bar/*` 与背包容器；`menu-bar_file-group`/`menu-bar_main-menu` 是冻结钩子，先回写冻结表再动结构。
2. 阶段 3 第二切片（整右区接管）：造型/声音占满右区，舞台列隐藏但渲染画布保持挂载（CSS 隐藏、后备分辨率不变）；复核 Vectora iframe 与 scratch-paint、声音编辑器的尺寸链。
3. 阶段 3 第三切片（浮层与页面）：右区限定模态小卡 + 左栏逃生脏确认 + 右下通知堆栈；设置双栏页；插件页内嵌（前置改造清单在计划 §1.3 与本文件 §3.2 尾）。
4. 阶段 3 第四切片：背包跨区拖放回归（拖影/落点/展开态）。
5. 阶段 4–6 按计划 §1.5：主题令牌、欢迎页、三档截图/变窗扫测/四个交互态 CDP 复核。
6. 每片结束：`npm run test:unit` +（改源码时）目标文件 eslint + GPU 截图归档 + 回写计划执行记录。停工点听用户口令，不要自动连推多阶段。

## 10. 坑清单（已踩过的，别再踩）

1. dev server 增量滞后会伪装成“浏览器缓存”：先 curl bundle 搜字符串再下结论，重启 server 最稳（证据链在 §7）。
2. Python 写文件默认 CRLF 会让 eslint `linebreak-style` 全文件爆红：写文本文件务必用 `newline='\n'` 或 `write_bytes`；`eslint --fix` 只对自己改的文件跑并核 diff。
3. `translations.json` 禁止整表重排（indent/键序一变就是上千行噪音）：新增键用外科式定点插入并断言 JSON 可解析；文案改动链路先读根层 `docs/TranslationPipeline.md`。插件页这批新键只补了 en + zh-cn/zh-tw，其余语言靠英文回落。
4. 宽分配回归：舞台列 `flex-basis:0` = 列塌陷，用 `flex: 0 1 auto`（见 §3.1）。
5. `settings.jsx` 模块顶层有副作用，内嵌编辑器 bundle 前必须先拆（清单在 §3.2 尾），现在它靠独立 chunk 隔离活着。
6. 截图通道只有一条合格的：GPU Chrome + cdp-shot；`--disable-gpu` 的图一律不算数。
7. `AddonGroup` 已删——计划旧描述若还提分组折叠，以现状代码为准回写，别按旧描述施工。
8. 冻结钩子别顺手改名/换元素/拆复合类：先回写冻结表并同步 api.js/conditional-style.js，再动结构。
9. 阶段 2 新坑：`react-tabs` 的 `TabList` 是类组件、不转发 `ref`（回调 ref 拿到的是组件实例），滑动指示器要用 `id="workspace-tab-list"` 查 ul；指示器 `<span>` 必须放在三个 `li` 之后，`ul.children[2]` 才是 Sounds。
10. 阶段 2 新坑：`gui.css`/`blocks.css` 是 CSS Modules，写 addon 全局类必须 `:global(.sa-find-bar)` 这类形式；直接写 `.sa-find-bar` 会被哈希化，规则静默不生效（搜索药丸曾因此没右对齐）。
11. 阶段 2 新坑：`Blockly.WorkspaceSvg` 构造时把 `options.getMetrics || 静态函数` 捕获为实例属性，补丁必须在 `inject` **之前**安装并再显式赋一次 `workspace.getMetrics`；否则折叠后 viewWidth 仍扣 310。
12. 阶段 2 新坑：改完代码立刻导航可能拿到 webpack 重编译中的半截 bundle，表现为错误边界（“呀，出错了”）。等日志出现 `Compiled successfully` 再截图；不要把这种一次性崩溃当成代码回归。

## 11. 一句话状态（贴给下个会话开场）

接手 Surge Editor scratch-gui 第二轮 UI 重做：阶段 1–5 已全部落地，阶段 6 剩余验收已由用户本人验证通过。阶段 3 完成侧栏内部重排、整右区接管、右区模态/通知、设置页与插件内嵌；阶段 4 完成 A/B 主题、禁纯黑纯白、accent/alignment 清理与 UI 对比度；阶段 5 完成问卷式欢迎页与场景预设。参照图已归档，执行记录见计划 §1.9。已知非门禁缺口：`i18n:src` 最终复跑曾遇文件占用，未取得最终绿色输出。
