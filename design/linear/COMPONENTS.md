# COMPONENTS.md · 官网组件设计规范

> 配套：`DESIGN.md`（体系与度量）、`token.css`（变量）、`MOTION.md`（动效）
> 所有尺寸以 `token.css` 变量为准，本文只给取值与规则，不给硬编码。

---

## 0. 通用约定

**尺寸来源**：文中 `s5` 即 `--space-5`(24px)，`r-md` 即 `--radius-md`(8px)。组件内不允许出现 token 之外的数值。

**层级表达**：优先排版（字号/字重/颜色），其次表面（surface 1/2/3），最后描边（weak/default/strong）。阴影只给浮层。

**状态完备性**：任何可交互组件必须定义 default / hover / focus-visible / active / disabled 五态；有异步行为的加 loading / error。缺一态即视为未完成。

---

# 一、基础元素

## B01 按钮 Button

### 结构

```
<button class="btn btn--primary">
  <span class="btn__label">开始使用</span>     ← 单行，不换行
  <svg class="icon" aria-hidden="true">…</svg>  ← 可选，右侧箭头，间距 s2
</button>
```

### 三个变体

| 变体 | 背景 | 文字 | 描边 | 用途 |
|---|---|---|---|---|
| primary | `--btn-primary-bg` `#5e6ad2` | `#ffffff` | 无 | 每屏**最多一个** |
| secondary | `--btn-secondary-bg`（5% 白） | `--color-text-primary` | `--btn-secondary-border` | 与 primary 同排的次动作 |
| ghost | 透明 | `--color-text-secondary` | 无 | 导航、表格行内、工具类 |

### 尺寸

| 尺寸 | 高度 | 左右内边距 | 字号 | 圆角 | 场景 |
|---|---|---|---|---|---|
| sm | 32 | 16 | 13 | r-md | 导航栏、卡片内 |
| md | 36 | 16 | 13 | r-md | **默认** |
| lg | 44 | 24 | 14 | r-md | Hero 主 CTA |

图标与文字间距 8px；纯图标按钮为正方形（36×36），且必须有 `aria-label`。

### 状态

| 状态 | 变化 | 时长 |
|---|---|---|
| hover | primary：背景 → `--color-accent-hover`；secondary：背景 5%→9% 白，描边不变 | `--dur-fast` 120ms |
| focus-visible | 2px `--color-focus` 环 + 2px offset，**不改变**背景 | 0 |
| active | 背景 → `--color-accent-active`；`transform: translateY(1px)` | 90ms |
| disabled | `opacity: .45`，`cursor: not-allowed`，不响应 hover | 0 |
| loading | 左侧 14px 旋转指示器，标签改为"处理中"，宽度**保持不变**（避免布局跳动） | — |

### 禁忌

- 一屏出现两个 primary（唯一例外：顶部导航 + 首屏 CTA，且两者不同时在视口内）。
- 按钮文字换行。标签超过 8 个汉字就改文案或改用链接。
- 用 `outline: none` 去掉焦点。要改样式，不要删焦点。

---

## B02 文本链接 Link

正文内链接：`--color-accent-text`，`text-decoration: underline`，`text-decoration-thickness: 1px`，`text-underline-offset: 3px`，下划线颜色为 `currentColor` 的 40%。

独立链接（"了解更多 →"）：`--color-text-primary`，13px，`--fw-medium`，箭头图标随 hover 右移 2px（`--dur-base`）。箭头位移是唯一允许的"文字动效"。

hover 时**不得**变灰或变浅——在本体系里，亮度下降等于"不可用"。应保持亮度并加下划线。

---

## B03 标签 Chip / Badge

| 变体 | 高度 | 内边距 | 字号 | 背景 | 描边 |
|---|---|---|---|---|---|
| pill（导航胶囊） | 24 | 12 | 12 | `--color-surface-2` | `--color-border` |
| status（状态） | 20 | 8 | 12 | 状态色 12% 透明 | 状态色 30% 透明 |

状态标签必须**圆点 + 文字**，圆点 6px。颜色仅作辅助：`进行中` 配 `--color-accent`，`已完成` 配 `--color-success`，`已阻塞` 配 `--color-danger`。

胶囊圆角 `--radius-full`。同一行内标签不超过 3 个，超出收进"+2"。

---

## B04 键帽 Kbd

```
<kbd class="kbd">⌘</kbd><kbd class="kbd">K</kbd>
```

高度 20px，最小宽 20px，圆角 4px（`--radius-xs`），背景 `--color-surface-2`，描边 `--color-border-strong`，底部额外 `inset 0 -1px 0` 描边模拟键程。字号 11px，等宽字。

只用于真实快捷键提示。装饰性的键帽是噪音。

---

## B05 输入框 Input

高度 36px（`--input-height`），圆角 `--radius-md`，背景 `--color-surface-2`，描边 `--color-border-strong`，内边距 12px，字号 14px。

- 标签**始终可见**（在输入框上方 8px，13px，`--color-text-secondary`），不用 placeholder 充当标签。
- focus：描边变 `--color-focus`，并加 `0 0 0 3px` 的 12% 强调色光环。
- error：描边 `--color-danger`，下方 6px 处 12px 红色说明文字，说明"错在哪 + 怎么改"。
- placeholder 颜色 `--color-text-faint`，仅用于格式示例（如 `name@company.com`）。

---

## B06 图标 Icon

- 单一线性图标族，描边 1.5px，端点 `round`，`viewBox 24`。
- 尺寸只用 16 / 20 / 24 三档，通过 `--icon-size` 控制；**不靠父选择器缩放**。
- 颜色继承 `currentColor`，永不使用强调色填充。
- 功能性图标必须有 `aria-label` 或旁边有文字；纯装饰图标 `aria-hidden="true"`。
- 同一屏内不允许混用线性与面性图标，也不允许用 emoji 充当图标。

---

# 二、页面级组件

## C01 全局导航 Header

### 结构

```
<header class="site-header">
  <div class="container">
    <a class="brand">Logo 字标 + 产品名</a>
    <nav class="nav">产品 · 解决方案 · 定价 · 文档 · 更新</nav>
    <div class="nav__end">登录 · [免费试用]</div>
  </div>
</header>
```

### 规格

| 项 | 值 |
|---|---|
| 高度 | 64px（`--header-height`） |
| 定位 | `position: fixed`，`top: 0`，宽 100% |
| 背景 | 画布色 82% + `backdrop-filter: blur(12px) saturate(140%)` |
| 底边 | `1px solid --color-border-weak`；页面滚动 > 8px 后变为 `--color-border` |
| 容器 | `--container-wide`（1280），左右 24 |
| 导航项字号 | 13px，`--fw-medium`，`--color-text-tertiary` |
| 当前项 | `--color-text-primary` + 底部 1px 强调色短线（宽 = 文字宽，距文字 6px） |

页面内容必须预留 `padding-top: var(--header-height)`，否则首屏标题被压住。

### 状态

- hover：文字 → `--color-text-primary`，120ms。**不允许**出现背景块。
- focus-visible：2px 焦点环，环内缩 2px 以免被 header 裁切。
- 滚动超过首屏：header 背景不透明度从 0.82 提升到 0.92，阴影从无到 `--shadow-sm`。

### 响应式

<768px：导航折叠为汉堡（20px 三横线，可点击区 44×44）。抽屉从右侧滑入，宽 `min(360px, 88vw)`，背景 `--color-surface-1`，铺满高度，内含导航项（每项高 56，底部 1px 描边）+ 主按钮（撑满宽）。

---

## C02 导航下拉 Menu

### 结构

两栏式：左栏为功能分组（图标 + 名称 + 一句说明），右栏为推荐位（一张卡片或最新更新）。最大宽 640px。

### 规格

| 项 | 值 |
|---|---|
| 面板背景 | `--color-surface-3` |
| 面板描边 | `1px solid --color-border` |
| 圆角 | `--radius-lg` 12 |
| 内边距 | `--space-5` 24 |
| 阴影 | `--shadow-md` |
| 距触发器 | 8px |
| 项高度 | 56（两行：13px 标题 + 12px 说明） |
| 项 hover 背景 | `--color-surface-hover`，圆角 `--radius-sm` 6 |

### 交互

- 点击或 Enter 打开（不用纯 hover 打开，触屏无法取消）。
- 打开后焦点进入面板第一项；Esc 关闭并把焦点还给触发器；点击面板外关闭。
- 打开/关闭动画见 `MOTION.md` §6.2。

### 响应式

<1024px 不使用下拉，全部并入抽屉，用可展开的分组（手风琴）代替。

---

## C03 Hero 首屏

### 结构（自上而下）

```
眉标胶囊（可选，12px 等宽，含状态点）
H1 主张（display-xl，64/36，最多两行，max-width 20 字/行）
副文案（body-lg，18，最多两行，max-width 52ch）
按钮组（primary + secondary，间距 12）
产品界面窗口（C10，距按钮组 64）
```

### 规格

| 项 | 值 |
|---|---|
| 上留白 | `--space-13` 160（扣除 header 后约 96 视觉） |
| 下留白 | `--space-12` 128 |
| 内容对齐 | 居中 |
| H1 最大宽度 | 900px |
| 副文案颜色 | `--color-text-secondary` |
| 背景 | `--glow-hero` + `--pattern-grid`（64px 网格，径向遮罩到 70% 处消失） |

### 背景做法

```css
.hero::before {           /* 网格 */
  background-image: var(--pattern-grid);
  background-size: 64px 64px;
  mask-image: radial-gradient(70% 60% at 50% 18%, #000 0%, transparent 78%);
  opacity: .5;
}
.hero::after {            /* 光晕 */
  background: var(--glow-hero);
  pointer-events: none;
}
```

网格与光晕都在内容层之下（`z-index: 0`），内容 `z-index: 1`。

### 禁忌

- 不用整屏背景视频。
- 不在 H1 上使用渐变文字。
- 首屏不出现第二个主按钮。
- 产品界面窗口不要贴边，左右至少留 24px。

---

## C04 公告条 Announcement

高度 40px，横向居中，背景 `--color-surface-1`，底边 `1px --color-border-weak`。内容为：`新` 状态胶囊 + 一句话（13px）+ 右箭头。整条可点击（`<a>`），hover 时背景 → `--color-surface-hover`。

同一时间最多一条，出现位置固定在 header 之下。超过 7 天未更新的公告应下线。

---

## C05 Logo 墙 Logo Strip

### 结构

标题行（12px 等宽，`--color-text-faint`，居中）+ Logo 网格。

### 规格

| 项 | 值 |
|---|---|
| Logo 高度 | 20–24px（统一视觉高度，非统一文件高度） |
| 颜色 | 单色 `--color-text-faint`，hover → `--color-text-tertiary`（可选） |
| 列数 | 桌面 6，平板 4，移动 3 |
| 间距 | 列 48，行 32 |
| 区块留白 | 上下 `--space-10` 80（比常规区块紧） |

Logo 一律用单色 SVG，不用彩色版。文件缺失时用文字字标占位（同字号、同色），不要放灰块。

---

## C06 主张段 Statement + Fig 编号

这是本体系最有辨识度的组件：一句大号主张 + 下方三张图卡，每张带等宽编号。

### 结构

```
H2 主张（display-lg，48/30，最多两行）
   ↓ 40
三栏网格（1fr ×3，gap 24）
   每栏：图卡（比例 4:3，表面 1，描边 1px，圆角 12）
        ↓ 12
        Fig 编号（12px 等宽，--color-text-faint，字距 0.06em）
        ↓ 6
        小标题（title-md，20）
        ↓ 8
        说明（body-sm，14，secondary，最多两行）
```

`Fig 0.1 / 0.2 / 0.3` 的编号是装饰性图注，`--color-text-faint`（3.5:1）符合其"退到背景"的定位。

图卡内部不放真实截图，只放抽象图示（网格、线条、色块）。若放产品截图，改用 C10。

### 响应式

<1024：三栏 → 上下堆叠，每栏改为横向布局（图卡 40% + 文字 60%）。<768：图卡在上，文字在下。

---

## C07 特性双栏 Feature Split

### 结构

两栏 7:5（文案 : 界面），垂直居中，栏间距 64。第二组左右镜像（5:7）。

```
左栏：眉标（12px 等宽）→ H3（display-md 36）→ 段落（body 16，max 46ch）→ 链接
右栏：产品界面窗口（C10）或图示
```

### 规格

| 项 | 值 |
|---|---|
| 区块间距 | 相邻特性组之间 `--space-12` 128 |
| 文案栏最大宽 | 460px |
| H3 → 段落 | 16 |
| 段落 → 链接 | 24 |
| 界面栏 | 可溢出容器右侧 48px（制造"界面比版心大"的错觉），溢出部分被视口裁掉 |

### 变体：带功能列表

文案下方追加一个功能手风琴（C09），4–6 项。这是"减少点击成本"的做法：不跳到子页面也能读完功能。

---

## C08 Bento 网格

### 结构

```
grid-template-columns: repeat(3, 1fr);
grid-auto-rows: minmax(220px, auto);
gap: 24;
```

三种格位：
- 标准格：`span 1`，220px 高
- 宽格：`span 2`，用于放小界面或图表
- 高格：`span 1 / span 2`（行跨 2）

### 规格

| 项 | 值 |
|---|---|
| 单元格背景 | `--color-surface-1` |
| 描边 | `1px solid --color-border` |
| 圆角 | `--radius-lg` 12 |
| 内边距 | 24 |
| 内部结构 | 顶部：可视化区（flex:1，可裁切）；底部：标题 20px + 说明 14px |
| hover | 描边 → `--color-border-strong`，背景 → `--color-surface-2`，180ms |
| 顶部高光 | `--shadow-inset-top`（可选，仅大格） |

### 禁忌

- 不超过 6 格。超过就用两个区块。
- 不为凑版面放空格子（"装饰性空白格"看起来像加载失败）。
- 每个格子都要有独立的信息，不能三个格子说同一件事的三种说法。

### 响应式

<1024 → 2 列，跨列格变为 `span 2`（横跨）；<768 → 1 列，全部 `span 1`，高度降为 `minmax(180px, auto)`。

---

## C09 Feature 手风琴 Accordion

用于在特性区块内展开 4–6 项功能说明。

### 结构

```
<button class="acc__trigger" aria-expanded="false" aria-controls="acc-1">
  <span>功能名称</span>
  <svg class="icon icon--plus" aria-hidden="true">…</svg>
</button>
<div class="acc__panel" id="acc-1" hidden>
  <p>两行以内的说明</p>
</div>
```

### 规格

| 项 | 值 |
|---|---|
| 行高 | 56px（收起时） |
| 分隔 | 每行底部 1px `--color-border-weak`，首行顶部同款 |
| 文字 | 15px，`--fw-medium`，`--color-text-secondary` |
| 展开态文字 | `--color-text-primary` |
| 加号 | 16px，旋转 45° 变叉，`--dur-base` |
| 面板内边距 | 下 20，左右 0，上 0 |
| 面板文字 | 14px，secondary，行高 1.6，max 60ch |

### 交互

一次只开一项（互斥）。点击已展开项则收起。面板用 `hidden` 切换，展开时面板内容做 180ms 淡入（只动 opacity 与 4px 位移，不动高度）。

### 语义

触发器必须是 `<button>`，`aria-expanded` 与 `hidden` 严格同步。禁止用 `div` + class 模拟。

---

## C10 产品界面展示框 Product Frame

这是全站最重要的视觉资产：它替代了传统官网的"插图"。

### 结构

```
.frame
  .frame__bar        ← 顶部 40px 工具条：左侧 3 个视图标签，右侧 2 个图标
  .frame__body       ← 网格：侧栏 220px + 主区
    .frame__side     ← 分组列表（每行 32px，13px 文字）
    .frame__main     ← 列视图 / 表格 / 详情
```

### 规格

| 项 | 值 |
|---|---|
| 外框 | 圆角 `--radius-xl` 16，描边 `1px --color-border`，阴影 `--shadow-window` |
| 工具条 | 高 40，背景 `--color-surface-2`，底边 1px |
| 内部背景 | `--color-canvas-inset` |
| 内部字号 | 12–13px（**刻意小于页面**，制造"这是另一个应用"的尺度差） |
| 行高 | 32px |
| 状态色 | 用圆点 + 文字，圆点 8px |
| 宽度 | 桌面 880–1000px，居中，超出部分由容器裁切 |

### 底部渐隐

窗口底部 120px 叠加 `linear-gradient(180deg, transparent, var(--color-canvas))`，让界面"沉入"页面而不是被硬切。这是让截图有纵深感的关键细节。

### 内容纪律

界面内容必须是**抽象示例**，不复制任何真实产品的业务数据、品牌元素或文案。可使用与 AIWP 业务一致的通用术语（任务、会话、知识库、模型、工单），ID 用 `TASK-1042` 这类中性格式。

### 交互（可选，建议做）

hover 时窗口 `translateY(-2px)` 且描边提亮（`--dur-base` 180ms）。不做内部滚动、不做视差。

---

## C11 更新列表 Changelog

### 结构

三列：日期（120px，等宽 12px，faint）｜标题（20px，medium）｜说明（14px，secondary，max 2 行）。整行是链接。

### 规格

| 项 | 值 |
|---|---|
| 行内边距 | 上下 24 |
| 分隔 | 每行底部 1px `--color-border-weak` |
| hover | 整行背景 → `--color-surface-1`；标题 → primary；右侧箭头出现（`opacity 0→1` + 右移 4px） |
| 日期格式 | `2026-11-12` 或 `Nov 12`，全站统一 |

列表末尾接"查看全部 →"链接，右对齐或居中。

---

## C12 证言 Testimonial

### 结构

三列，**不用卡片**——用竖向 1px 分隔线（`--color-border-weak`）制造"被引用的段落"感。

```
引用（18px，行高 1.55，primary，最多 3 行）
   ↓ 24
姓名（13px，medium）+ 职位与公司（13px，tertiary）
```

### 规格

| 项 | 值 |
|---|---|
| 列间距 | 48（含 1px 分隔线居中） |
| 引号 | 不使用装饰性大引号图形；用常规排印引号在文首 |
| 头像 | 不使用（本体系回避人物照） |

### 响应式

<1024 → 单列纵向堆叠，分隔线改为横向。

---

## C13 数据条 Stat Strip

一行大字 + 一句话，居中，上下留白 80。

```
50,000            ← display-md 36，--fw-bold 590，等宽（仅数字用等宽）
产品团队在使用      ← 14px，tertiary
```

数字与单位 / 量词必须 `white-space: nowrap`，且数字用 `clamp()` 控制，避免 4 位数在窄屏溢出。

**数据必须真实**。没有真实数据时用明确标注的占位（如 `1,024`＋"示例数值"），不得编造。

---

## C14 收尾 CTA

### 结构

居中单栏，最大宽 720。

```
H2（display-lg，最多两行）
   ↓ 24
副文案（body-lg，1 行）
   ↓ 32
按钮组（primary + ghost）
```

### 规格

- 上下留白 `--space-13` 160。
- 背景：`--glow-cta` 从底部向上，占区块高度的 70%。
- 上方可加一条 `--gradient-hairline` 的横向渐变线（中间亮、两端消失），作为区块分隔的收尾。
- 不使用卡片包裹；CTA 直接坐在画布上。

---

## C15 Footer

### 结构

四段式：品牌区（左，占 4 栏）｜链接列 ×4（右，各 2 栏）｜底部条。

```
品牌区：字标 + 一句 12px 说明 + 状态胶囊（如"服务状态：正常"）
链接列：列标题（12px 等宽，faint，大写字距）+ 5–8 条链接（13px，tertiary，行高 32）
底部条：© 2026 AIWP ｜ 隐私 · 条款 · 安全 ｜ 社交图标（20px，3 个以内）
```

### 规格

| 项 | 值 |
|---|---|
| 上边框 | `1px solid --color-border-weak` |
| 上留白 | 64，下留白 48 |
| 列间距 | 32 |
| 链接 hover | → `--color-text-primary`，120ms |
| 底部条 | 上边 1px 分隔，高 64，字号 12 |

### 响应式

<768：四列变手风琴分组（列标题变成可点行），品牌区置顶。底部条改为两行。

---

# 三、组合规则速查

| 场景 | 允许 | 禁止 |
|---|---|---|
| 一屏内的主按钮数 | 1 | 2+ |
| 区块内引入的视觉重量 | 1 件（界面窗口 / Bento / 大标题） | 2 件并列 |
| 相邻区块的留白 | 取较大值（128） | 128 + 128 叠加 |
| 卡片内边距 | 24 / 32 | 任意值 |
| 圆角 | 6 / 8 / 12 / 16 / 999 | 10 / 14 / 20 |
| 描边粗细 | 1px | 2px（除焦点环） |
| 阴影 | 仅浮层与产品窗口 | 卡片、按钮、输入框（静态态） |
| 图标颜色 | currentColor | 强调色、彩色 |
| 一屏内的强调色面积 | ≤ 2% | > 5% |
