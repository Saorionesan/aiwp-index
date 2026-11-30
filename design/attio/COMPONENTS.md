# AIWP 官网设计体系 · COMPONENTS.md

**版本** v1.0 · 2026-11
**配套** `DESIGN.md`（体系）· `token.css`（Token）· `MOTION.md`（动效）· `design-preview.html`（实样）

> 本文所有尺寸单位均为 px（1440 设计宽度下）。`token` 列为唯一实现依据，代码中不写裸值。
> 标注：**●** 实测自参考站 · **○** 依体系推导的建议值。

---

## 0. 组件地图

```
Announcement Banner      48px 高，全站可选
Site Header              52px 高，sticky，毛玻璃
├─ Nav Item / Nav Panel  下拉面板 320–660 宽
├─ Button                36 / 32 / 40
Hero                     首屏，三层光效
Trust Band               灰阶字标横带
Section Header           eyebrow + 标题 + 右侧动作
Feature Block            左标题 / 右产品界面
Product Frame            产品界面容器（无浏览器外框）
Bento Grid               4 或 6 格，1px 线分隔
Stats Row                4 项，2px 蓝标尺
Quote                    引言 + 署名
Card Row                 横向滚动卡（Changelog / 案例）
Final CTA                反黑，径向光 + 竖纹
Footer                   6 列链接 + 字标
Chip / Eyebrow           蓝底标签
```

---

## 1. Announcement Banner

**用途** 全站顶部公告条，只放一条、只放一次、可关闭。

| 项 | 规格 |
|---|---|
| 高度 | 48（移动 44） |
| 底色 | `#020202`（比反黑再深一档，形成"压顶"感）|
| 文字 | 13 / 行高 20 / 400 / `#ffffff` |
| 右侧 | 24px 关闭按钮，热区 32 |
| 内容 | 一句话 + 右箭头（14，1.1px 描边） |
| 上限 | 36 个汉字，超出即换行或删减 |

```html
<div class="banner">
  <div class="container banner-inner">
    <a class="banner-link" href="/architecture">
      <span>AIWP 2.0 架构白皮书已发布</span>
      <svg aria-hidden="true">…</svg>
    </a>
    <button class="banner-close" aria-label="关闭公告">…</button>
  </div>
</div>
```

**动效** 关闭时高度 48 → 0，250ms `--ease-in-out`；Header 同步上移（用同一变量驱动，避免抖动）。

---

## 2. Site Header

**结构** 左：字标；中：导航（5–6 项）；右：次按钮 + 主按钮。

| 项 | 桌面 | 移动 |
|---|---|---|
| 高度 | 52 | 52 |
| 背景 | `rgba(255,255,255,.95)` + `backdrop-filter: blur(12px)` | 同 |
| 底边 | 1px `--border-subtle` | 同 |
| 定位 | `position: sticky; top: 0; z-index: 60` | 同 |
| 内边距 | 容器 24 | 16 |
| 导航项 | 14 / 500 / `--text-secondary`，间距 24，Hover 转 `--text-primary` 320ms | 汉堡抽屉 |
| 右侧按钮 | 次按钮 36 + 主按钮 36，间距 10 | 主按钮全宽 |

**关键细节**
- 导航项 Hover **只变颜色，不变背景**（保持"精密"感）。需要指示当前页时，在文字下方加 1px 下划线并留 4px 间距。
- 下拉面板宽度随内容 320–660，圆角 14，`--shadow-popover`，内边距 12；面板内分组标题 12 / 500 / `--text-quaternary`，条目 14 / 400，行高 36。
- 抽屉：从右侧滑入 320ms `--ease-out`，遮罩 `rgba(16,16,16,.4)` 180ms 淡入；打开时 `overflow: hidden` 锁滚动，焦点圈定，Esc 关闭。

```html

<header class="site-header">
    <div class="container header-inner">
        <a class="brand" href="/" aria-label="AIWP 首页">
            <span class="brand-mark" aria-hidden="true"></span>
            <span class="brand-word">AIWP</span>
        </a>
        <nav class="nav" aria-label="主导航">
            <a class="nav-item" href="/platform">平台</a>
            <a class="nav-item" href="/solutions">解决方案</a>
            <a class="nav-item" href="/customers">客户</a>
            <a class="nav-item" href="/docs">文档</a>
            <a class="nav-item" href="/pricing">定价</a>
        </nav>
        <div class="header-actions">
            <a class="btn btn-outline btn-sm" href="/contact">联系销售</a>
            <a class="btn btn-primary btn-sm" href="/start">预约演示</a>
        </div>
        <button class="nav-toggle" aria-expanded="false" aria-controls="mobile-nav">…</button>
    </div>
</header>
```

---

## 3. Hero

**职责** 在 1.5 秒内回答三件事：你是谁、为谁解决什么、下一步做什么。

| 项 | 桌面 | 移动 |
|---|---|---|
| 最小高 | `clamp(320px, 40svh, 520px)`（不含 Header） | 自动 |
| 上内边距 | `max(96px, 10svh)` | 72 |
| 内容对齐 | 居中 | 居中 |
| Eyebrow | Chip，13/18，圆角 999 或 13 | 同 |
| 标题 | `--fs-display` 52–80 / 600 / 行高 0.98（中文 1.28） | 40–44 / 1.25 |
| 标题字距 | −0.028em（中文 0） | 同 |
| 副标题 | 18 / 400–500 / 行高 1.55（中文 1.75）/ `--text-tertiary` / 最大 27em | 16 |
| 段落间距 | eyebrow→标题 36，标题→副标题 12，副标题→按钮 32 | 24 / 10 / 24 |
| 按钮 | 次按钮（39–44 宽内边距）+ 主按钮，间距 10 | 堆叠，全宽，主按钮在上 |
| 底部 | 光晕收口 + 下一章节线 | 同 |

**光效实现**（见 `DESIGN.md` 3.1）：容器内三个绝对定位的装饰层，全部 `aria-hidden`、`pointer-events: none`；中层竖纹 `opacity: .4`；上层白色径向遮罩必须用页面底色，暗色章节里换 `#101010`。

**禁止**
- Hero 里出现第三颗按钮；
- 标题超过两行（中文 ≤ 16 字）；
- 副标题超过三行；
- 在光晕上叠产品截图（会互相打架，产品界面应出现在下一屏）。

---

## 4. Trust Band（客户/行业带）

| 项 | 规格 |
|---|---|
| 背景 | `--bg-subtle`（#fafafb） |
| 高度 | 96（移动 72） |
| 标题 | 可选，13 / `--text-quaternary` / 居中 |
| 字标 | 高 20–24，灰度（`opacity: .55`），Hover 转 `opacity: 1` 200ms |
| 排布 | 桌面 5–6 个均分；移动横向滚动 |
| 下限 | 少于 4 个客户时不要做这一带 |

**注意** 不使用第三方彩色 Logo 墙；统一做灰度处理，避免"赞助商墙"观感。

---

## 5. Section Header（章节头）

四件套：`eyebrow chip` + `标题（两段式）` + `可选说明` + `右侧动作`。

```html
<div class="section-head">
  <div class="section-head-main">
    <p class="chip">平台能力</p>
    <h2 class="section-title">
      <span>让流程自己跑起来。</span>
      <span class="muted">从接入到上线，不需要写代码。</span>
    </h2>
  </div>
  <a class="btn btn-outline btn-sm" href="/platform">查看全部</a>
</div>
```

| 项 | 规格 |
|---|---|
| Chip | 高 24，左右 6，圆角 8，底 `#e8f0ff`，字 14/500 `#245bc2`，字距 −0.01em |
| 标题 | 32–40 / 500–600 / 行高 1.15（中文 1.34）/ 最大 22em |
| 两段式 | 第一段 `--text-primary`，第二段 `--text-quaternary`；两段之间不换行断开语义 |
| 说明 | 16 / `--text-tertiary` / 最大 34em，与标题间距 16 |
| 与内容间距 | 48（桌面）/ 32（移动） |
| 右侧动作 | 小号次按钮（32 高），与标题底部对齐 |

**两段式标题是这套体系的标志性排版**：前半句给结论（深色），后半句给解释（浅色）。深浅对比替代了字号对比，因此标题可以不必很大。

---

## 6. Feature Block

**结构** 章节头（左）+ 产品界面（右或下）。

| 变体 | 栅格 | 说明 |
|---|---|---|
| A 左文右图 | 文 `2/11`，图 `13/-2` | 桌面主力形态 |
| B 上文下图 | 标题 `2/-2`，界面 `2/-2` 满幅 | 主功能演示 |
| C 交替 | 第二段图左文右 | 连续三段时使用，避免节奏单一 |

| 项 | 规格 |
|---|---|
| 章节内边距 | 上 152 / 下 80（桌面） |
| 标题 | 24 / 500 / 行高 1.3（中文 1.45）/ 最大 560px |
| 标题强调 | 后半句 `--text-quaternary`，同 Section Header |
| 说明段 | 16 / 1.55 / `--text-tertiary` / 最大 30em |
| 要点列表 | 每项：12px 圆点（`--text-faint`）+ 15px 文字，行距 12 |
| 界面与文字间距 | 48（左右）/ 40（上下） |

**要点列表**不使用图标打头（避免"每个标题配图标"的 AI 感），只用圆点或短横线；需要图标时，全站统一 1.2px 线性图标。

---

## 7. Product Frame（产品界面容器）

这是本体系最重要的自定义组件。

| 项 | 浅色章节 | 反黑章节 |
|---|---|---|
| 外框 | `box-shadow: 0 0 0 1px rgba(16,16,16,.06)` | `0 0 0 1px rgba(255,255,255,.06)` |
| 圆角 | 12（全幅）/ 8（局部） | 同 |
| 底面 | `#ffffff` | `#1c1d1f` |
| 内部顶栏 | 高 44，底部 1px `#edeff3` | 高 44，底 1px `#2e3238` |
| 内部字号 | 13（主）/ 12（次）/ 11（元信息） | 同 |
| 内部行高 | 40（表格行）/ 32（列表项） | 同 |
| 阴影 | `--shadow-7` | `0 40px 100px -40px rgba(0,0,0,.7)` |
| 裁切 | 全幅形态底部被章节线裁切，暗示"还有更多" | 同 |

**内部排版规则**
- 表头：12 / 500 / `--text-quaternary` / `letter-spacing: .02em`
- 单元格：13 / 400 / `--text-secondary`
- 主键（人名、记录名）：13 / 500 / `--text-primary`
- 状态：色点 6px + 文字 12
- 所有数字 `tabular-nums`
- 行 Hover：底 `#fafafb`，120ms
- 界面内不使用官网的主蓝做大面积，只用 2px 选中条与文字链接

**禁止** 浏览器红绿灯、URL 栏、设备外框、玻璃反光、倾斜 3D 透视。

---

## 8. Bento Grid

| 项 | 规格 |
|---|---|
| 桌面 | 24 列：四卡各 6 列；或 6 卡 "4+2 / 3+3 / 2+4" |
| 卡间距 | **0 + 1px 线**（用 `gap: 1px; background: var(--border-subtle)`），不用 16px 白缝 |
| 卡片内边距 | 24（小卡 20） |
| 圆角 | 0（由外层容器裁切）；或单卡 8 |
| 卡高 | 240 / 320 两档，同一行等高 |
| 卡内结构 | 标签（12/500 灰）→ 标题（20/500）→ 说明（14/1.55，最多 3 行）→ 可选图形 |
| 背景 | 白；重点卡可用 `#fafafb` 或极浅蓝 `#f5f8ff`（全站 ≤ 2 张） |
| Hover | 底转 `#fafafb`，图形位移 2px，200ms |

**为什么用 1px 线代替 gap**：线让六个格子读起来像"一块界面"，gap 让它们读起来像"六张卡片"。前者更像中台产品。

移动端：单列，卡间距 1px 线保留，卡高自动。

---

## 9. Stats Row

| 项 | 规格 |
|---|---|
| 布局 | 4 项，桌面 2×2（在窄列内）或 1×4（全宽） |
| 数字 | `--font-display` 28–32 / 500 / 行高 1 / 字距 −0.01em / `tabular-nums` |
| 单位 | 与数字同 baseline，字号 0.6em，`white-space: nowrap` |
| 说明 | 16 / 400 / `--text-tertiary` / 行高 1.2 |
| 左侧标尺 | 2px `--color-blue-500`，高与整块齐平，左内边距 16–24 |
| 项间距 | 行 32 / 列 48 |

**规则**
- 数字必须真实；无真实数据时写「示例数据」角标或改用定性文案。
- 不用"99.9%""10×"这类无来源数字。
- 左侧 2px 蓝标尺是本组件唯一允许的"彩色装饰"，全站只在此出现。

---

## 10. Quote

| 项 | 规格 |
|---|---|
| 字号 | 24–28 / 400 / 行高 1.4（中文 1.5） |
| 字族 | `--font-display`（中文回退无衬线） |
| 宽度 | 最大 30em，居中或左对齐 |
| 引号 | 使用中文全角引号「」；不使用巨大装饰引号图形 |
| 署名 | 14 / 500 / `--text-secondary`；职位 14 / 400 / `--text-tertiary`，用 `·` 分隔 |
| 与正文间距 | 24 |
| 可选 | 左侧 2px 竖线（仅当引言嵌在长文中） |

---

## 11. Card Row（横向滚动）

用于 Changelog、案例、集成生态。

| 项 | 规格 |
|---|---|
| 卡宽 | 320（桌面）/ 280（移动） |
| 卡间距 | 1px 竖线（无 gap） |
| 卡高 | 统一，最小 240 |
| 卡内 | 日期（12 灰）→ 标题（18/500，最多 2 行 line-clamp）→ 说明（14，最多 2 行） |
| 滚动 | `scroll-snap-type: x mandatory`，`scroll-padding-left: var(--container-pad)` |
| 边缘 | 左右渐隐遮罩 56px，滚动到端点时对应侧遮罩消失 |
| Hover | 标题转 `--text-primary`，箭头右移 2px |
| 移动 | 露出 1.2 张卡，右侧半张作为可滑提示 |

**渐隐遮罩实现**：`mask-image: linear-gradient(to right, transparent, #000 56px, #000 calc(100% - 56px), transparent)`，端点状态用 CSS 变量动态切换（不用 JS 计算宽度）。

---

## 12. Final CTA

| 项 | 规格 |
|---|---|
| 背景 | `#101010`，顶部 `--gradient-inverse-depth` 微光 |
| 纹理 | 8px 竖纹 `rgba(255,255,255,.035)`，径向遮罩（中心透明 35% → 边缘显现 75%），形成"边缘有纹、中心干净"的效果 |
| 标题 | 36–56 / 500–600 / 行高 1（中文 1.28）/ 最大 12em / 居中 |
| 按钮 | 次按钮（描边白 20%）+ 主按钮（白底黑字），间距 10 |
| 内边距 | 上 120 / 下 120（移动 80） |
| 底部 | 直接接 Footer 的 1px 线 |

**第二按钮**（次要动作）在反黑底上必须是"描边 + 浅字"，不能再用深色按钮。

---

## 13. Footer

| 项 | 规格 |
|---|---|
| 最小高 | 40svh |
| 背景 | `#ffffff`（与 CTA 形成强反差） |
| 上内边距 | 80 |
| 栅格 | 12 列：字标占 1 列宽区（视觉 2 列），链接组各占 2 列 |
| 分组标题 | 14 / 400 / `--text-quaternary`，与条目间距 12 |
| 链接 | 14 / 400 / `--text-secondary`，行高 32，Hover 转 `--text-primary` 150ms |
| 字标 | 高 26，单色 `--text-primary` |
| 底部条 | 32 行高，12px 版权与备案信息，右侧社交图标（1.2px 线性，24 热区） |
| 移动 | 链接组折叠为手风琴（`<details>`），或两列均分 |

**Footer 的低调是关键**：不要放巨大的字标、不要放渐变、不要放第二轮 CTA。它是页面的"落款"。

---

## 14. Button 系统

### 14.1 尺寸

| 尺寸 | 高 | 左右内边距 | 字号 | 圆角 | 用在哪 |
|---|---|---|---|---|---|
| sm | 32 | 10 | 13 | 10 | 卡片内、导航右侧 |
| md | 36 | 12 | 14 | 10 | **默认** |
| lg | 40 | 16 | 14 | 10 | 表单提交 |
| icon | 36×36 | — | — | 10 | 关闭、菜单 |

### 14.2 变体

| 变体 | 底 | 描边 | 文字 | Hover |
|---|---|---|---|---|
| primary | `#202124` | `#505967` | `#f3f4f6` | 顶部提亮 + 文字纯白 |
| outline | `#ffffff` | `#cad0d9` | `#2e3238` | 描边转 `#6f7988`，底不变 |
| ghost | 透明 | 无 | `#2e3238` | 底 `#f3f4f6` |
| inverse | `#ffffff` | `#ffffff` | `#101010` | 底 `#f3f4f6` |
| outline-inverse | 透明 | `rgba(255,255,255,.2)` | `#edeff3` | 描边转 `rgba(255,255,255,.4)` |

### 14.3 规则

- 同一视口内**只允许一个 primary**。
- 按钮内的箭头图标：Hover 时右移 1px，400ms → 150ms（见 `MOTION.md`）。
- 禁用态：底 `#b5bdc9`，文字白，`cursor: not-allowed`，无 Hover。
- 加载态：文字替换为 12px 三点脉冲，宽度锁定不跳动。
- 焦点：2px 蓝环 + 2px offset，只在 `:focus-visible` 出现。

---

## 15. Chip / Eyebrow

| 项 | 规格 |
|---|---|
| 高度 | 24（小 20） |
| 内边距 | 左右 6–8 |
| 圆角 | 8（不是胶囊 —— 胶囊太"消费级"） |
| 字号 | 14 / 500 / 字距 −0.01em（中文 0） |
| 浅色 | 底 `#e8f0ff`，字 `#245bc2` |
| 深色 | 底 `#1a2233`，字 `#94b9ff` |
| 中性 | 底 `#f3f4f6`，字 `#505967` |
| 上限 | 8 个汉字 |

Chip 只用于"分类标签"（Platform / Changelog / Customer stories），不用于状态（状态用色点）。

---

## 16. 组件组合的三种页面节奏

| 节奏 | 组合 | 适用 |
|---|---|---|
| **叙事型** | Hero → Trust → Feature A → 反黑大章 → Feature B → Bento → Stats → Quote → CTA | 首页 |
| **能力型** | Page Hero（小）→ 三个 Feature B 交替 → Bento 6 → 集成带 → CTA | 产品/平台页 |
| **证据型** | Page Hero → Stats → Card Row（案例）→ Quote ×3 → CTA | 客户页 |

三种节奏共用同一套章节线、同一套间距、同一套章节头，**只是排列不同**。这是设计体系能长期维护的前提。

---

## 17. 组件验收清单

- [ ] Header 在滚动 1px 后是否仍有底边线
- [ ] Hero 标题中文是否 ≤ 16 字、≤ 2 行
- [ ] Hero 光晕与 Header 之间是否留白 ≥ 120
- [ ] Feature 的章节头与产品界面是否在同一基线上
- [ ] Product Frame 是否有浏览器外框（应无）
- [ ] Bento 是否用 1px 线而非 gap
- [ ] Stats 的蓝标尺是否只有这一处
- [ ] 横向滚动是否有端点遮罩
- [ ] CTA 是否只有一个 primary
- [ ] Footer 是否没有第二个 CTA
- [ ] 所有组件在 375 宽度下是否无横向溢出
