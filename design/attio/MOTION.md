# AIWP 官网设计体系 · MOTION.md

**版本** v1.0 · 2026-11
**配套** `DESIGN.md` · `token.css` · `attio/COMPONENTS.md` · `attio/design-preview.html`

> 标注：**●** 实测自参考站样式与首屏渲染 · **○** 依体系推导的建议值。

---

## 1. 动效的立场

这套体系的动效只有三个任务：

1. **解释来源** —— 这块内容从哪来（下方升起、右侧滑入、遮罩拉开）；
2. **解释可交互** —— 鼠标悬停时，哪些东西会响应；
3. **解释持续** —— 滚动时，这一段讲的是同一件事（所以钉住不动）。

任何不承担以上任务的动画都不写。判断标准很朴素：**关掉动画后，页面信息是否有任何损失？** 没有损失，就不该有动画。

参考站首页的入场甚至带一点"没准备好"的意味：标题以 `blur(1.5px) + opacity: 0` 起始，随后散去。这种"从失焦到对焦"的处理比位移更能表达"精密仪器校准完成"。● 实测

---

## 2. 时长与缓动

### 2.1 时长档位 ● 实测

| Token | 值 | 用在哪 |
|---|---|---|
| `--dur-instant` | 50ms | **Hover 生效瞬间**（进入 hover 状态后立刻加速响应） |
| `--dur-fast` | 120ms | 颜色、描边、图标位移 |
| `--dur-quick` | 180ms | 淡入淡出、遮罩出现 |
| `--dur-base` | 250ms | 卡片提升、面板开合 |
| `--dur-slow` | 320ms | 抽屉、下拉导航、章节入场 |
| `--dur-slower` | 400ms | 箭头长位移、图像缩放 |
| `--dur-reveal` | 900ms | 遮罩拉开（clip-path） |
| `--dur-counter` | 1400ms | 数字滚动 |

**规则**：出场时长 = 入场 × 0.65（例如 320ms 进入 → 200ms 退出）。参考站在导航面板上正是这样做的：进入 100ms、退出 100ms，用同一曲线保证"来去一致"。

### 2.2 缓动 ● 实测

| Token | 曲线 | 性格 | 用途 |
|---|---|---|---|
| `--ease-out` | `cubic-bezier(.33, 1, .68, 1)` | 快出慢停 | **默认入场** |
| `--ease-in` | `cubic-bezier(.32, 0, .67, 0)` | 慢起快走 | 退出、元素离场 |
| `--ease-in-out` | `cubic-bezier(.65, 0, .35, 1)` | 对称 | 高度/宽度变化 |
| `--ease-emphasized` | `cubic-bezier(.2, 0, 0, 1)` | 强收尾 | 主视觉强调位移 |
| `--ease-reveal` | `cubic-bezier(0, 0, .58, 1)` | 起步即全速 | 裁切揭示 |
| `--ease-spring` | `cubic-bezier(.34, 1.26, .64, 1)` | 轻微过冲 | **仅限**小图标/开关 |

**不要用 `linear`**（除了无限循环的加载条），也不要自造曲线。六条足够覆盖全站。

### 2.3 属性白名单

只允许动画这些属性：`opacity`、`transform`（translate/scale/rotate）、`filter`（blur）、`clip-path`、`background-color`、`border-color`、`color`、`box-shadow`。

**禁止**：`width`、`height`、`top`、`left`、`margin`（会触发重排）。高度变化用 `grid-template-rows: 0fr → 1fr` 或 `max-height` 配合固定上限。

---

## 3. 入场编排

### 3.1 首屏：从失焦到对焦

参考站首屏的每个元素都从 `filter: blur(1.5px); opacity: 0` 开始。● 实测

```css
.hero-reveal {
  opacity: 0;
  filter: blur(1.5px);
  transform: translateY(8px);
  animation: hero-in 900ms var(--ease-out) forwards;
}
@keyframes hero-in {
  to { opacity: 1; filter: blur(0); transform: none; }
}
```

| 元素 | 延迟 | 时长 |
|---|---|---|
| 公告 / eyebrow chip | 0 | 700ms |
| 主标题 | 80ms | 900ms |
| 副标题 | 180ms | 800ms |
| 按钮组 | 280ms | 700ms |
| 光晕 | 0（用 opacity 0 → .4，1200ms） | 1200ms |

**总时长不超过 1.2 秒**。首屏动画是"开场"，不是"节目"。

### 3.2 章节入场：只做一次

用 `IntersectionObserver`，阈值 `0.15`，元素进入视口 15% 时触发，触发后**立即 `unobserve`**。不做"离开视口再重播"——那会让用户在上下滚动时反复被动画打断。

```js
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
```

### 3.3 三种入场语言

| 语言 | 配方 | 用在哪 |
|---|---|---|
| **A 升起** | `translateY(16px)` + 淡入，700ms | 标题、段落、卡片 |
| **B 收敛** | `blur(1.5px) → 0` + 淡入，800ms | 首屏、大标题、产品界面 |
| **C 揭示** | `clip-path: inset(0 100% 0 0) → inset(0)`，900ms `--ease-reveal` | 图表、数据条、横向列表 |

同一屏只用一种语言。混用会让版面显得"各做各的"。

### 3.4 列表错峰

列表项间隔 **35ms**，总延迟上限 280ms（8 项以后不再累加）。

```css
.stagger > * { opacity: 0; transform: translateY(10px); }
.stagger.is-in > * { animation: rise 600ms var(--ease-out) forwards; }
.stagger.is-in > *:nth-child(1) { animation-delay: 0ms; }
.stagger.is-in > *:nth-child(2) { animation-delay: 35ms; }
/* …最多到第 8 项 */
.stagger.is-in > *:nth-child(n+8) { animation-delay: 280ms; }
```

---

## 4. 滚动编排

### 4.1 首屏粘性收束 ● 实测

参考站的 Hero 是一个"粘住 → 内容上浮 → 产品界面放大"的结构：Hero 内容在滚动时保持 `sticky` 并逐渐让位，背景光晕固定在视口，产品界面随后从下方升起。这构成了整页最重要的一个"叙事连接"。

实现要点：

```css
.hero-stage { position: sticky; top: var(--header-h); }
.hero-glow { position: absolute; inset: 0; pointer-events: none; }
```

- 用 `svh` 而不是 `vh`，避免移动端地址栏导致的跳动；
- 粘性容器的高度必须 ≥ 视口高，否则粘不住；
- 粘性区域的 `z-index` 要低于 Header（60），高于普通内容（0）；
- 不需要 JS 监听 scroll 计算位移 —— 用纯 CSS sticky 完成，性能最好。

### 4.2 钉住章节（pinned section）

当一段内容需要"在同一屏里讲完三件事"时，用钉住 + 内部切换，而不是三个连续章节。

| 参数 | 值 |
|---|---|
| 钉住总高 | 视口高 × 2.5（三屏内容） |
| 切换时机 | 每 1/3 进度切换一次 |
| 切换动效 | 旧内容淡出 + 上移 24px（200ms），新内容淡入 + 上移（320ms） |
| 进度指示 | 左侧 1px 竖线，激活段变 2px 蓝 |
| 移动端 | **取消钉住**，改为普通纵向堆叠（钉住在小屏上是灾难） |

### 4.3 横向滚动列表

- 使用原生滚动 + `scroll-snap-type: x mandatory`，不用 JS 拖拽模拟（触控板体验更好）；
- 卡片 `scroll-snap-align: start`；
- 左右渐隐用 `mask-image`，端点状态用 `ResizeObserver` 更新 CSS 变量，不逐帧计算；
- 进度条（可选）：宽度按 `scrollLeft / (scrollWidth - clientWidth)` 更新，用 `requestAnimationFrame` 节流。

### 4.4 视差：几乎不用

本体系只允许一种视差：产品界面在进入视口时 `translateY(40px) → 0` + `scale(.97) → 1`，一次性，不随滚动持续位移。**持续视差会让"精密感"崩塌**——仪器不会晃。

### 4.5 数字滚动

```js
// 1400ms，easeOutExpo 近似，支持 tabular-nums 防跳动
const easeOut = (t) => 1 - Math.pow(2, -10 * t);
```

- 只对 Stats 区块的数字使用；
- 只在首次进入视口时执行一次；
- 数字必须 `font-variant-numeric: tabular-nums`，否则滚动时会左右抖动；
- 带单位时整体一起滚，不拆开。

---

## 5. Hover 与微交互

### 5.1 "300ms 进入，50ms 响应" ● 实测

参考站的一个细节：元素默认过渡 300ms，但一旦进入 hover 状态，过渡时长切到 50ms。

```css
.btn {
  transition: color 300ms var(--ease-out),
              border-color 300ms var(--ease-out);
}
.btn:hover {
  transition-duration: 50ms;   /* 进入瞬间"跟手" */
}
```

这解决了"过渡太慢显得迟钝、太快显得廉价"的矛盾：**离开时优雅（300ms），进入时果断（50ms）**。

### 5.2 交互清单

| 元素 | 触发 | 变化 | 时长 / 曲线 |
|---|---|---|---|
| 文字链接 | hover | 颜色 → `--text-primary`；可选 1px 下划线自左展开 | 150ms / out |
| 主按钮 | hover | 顶部提亮 + 文字纯白 | 50ms / out |
| 次按钮 | hover | 描边 `#cad0d9 → #6f7988` | 50ms / out |
| 按钮箭头 | hover | `translateX(1px)`；离开 400ms，进入 150ms | 见左 |
| 按钮 | active | `translateY(0.5px)` + 底色加深 | 50ms |
| 导航项 | hover | 仅文字变色，**不加背景** | 320ms / out |
| 导航面板 | 打开/关闭 | 位移 6px + 淡入；100ms | 100ms / out |
| 卡片 | hover | `translateY(-2px)` + 阴影升一级 | 200ms / out |
| 卡片内标题 | hover | 颜色 → `--text-primary` | 150ms |
| Bento 卡 | hover | 底 → `#fafafb`，内部图形位移 2px | 200ms |
| 表格行 | hover | 底 → `#fafafb` | 120ms |
| Logo | hover | `opacity .55 → 1` | 200ms |
| 输入框 | focus | 描边 → `--border-strong` + 4px 淡蓝环 | 150ms |
| Chip | hover | 底加深一档 | 120ms |

### 5.3 三条禁令

- **禁止** hover 把文字变浅（灰化）—— 那是在"关灯"，不是"点亮"；
- **禁止** hover 放大超过 1.02（会挤到相邻元素）；
- **禁止** 同一元素同时位移 + 缩放 + 改色 + 加阴影（四件事一起做，等于没重点）。

---

## 6. 状态与反馈

| 场景 | 处理 |
|---|---|
| 按钮提交 | 宽度锁定 → 文字淡出 120ms → 三点脉冲 → 成功后图标淡入 200ms |
| 表单校验 | 失败：描边 `#ff5b59` + 下方 12px 文案；抖动**只允许一次 4px 横移**（240ms），不循环 |
| 加载骨架 | `#f3f4f6` 底 + 1.4s 的 `opacity .6 → 1` 呼吸；不使用流光扫过 |
| 成功提示 | 底部居中 toast，圆角 10，`#1c1d1f` 底，白字，3.2s 自动消失 |
| 焦点 | 2px 蓝环 + 2px offset，`transition: box-shadow 120ms` |

---

## 7. 减弱动效（必做）

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

但"全部归零"不够，还要保证：

1. **入场元素不能因为动画被禁用而停在 `opacity: 0`**。用 `@media (prefers-reduced-motion: reduce)` 显式把 `opacity` 设为 1、`transform` 设为 none、`filter` 设为 none。
2. 粘性/钉住结构保留（它们是布局，不是动画），但内部切换改为瞬时。
3. 数字滚动改为直接显示终值。
4. 自动播放的产品演示停在关键帧，不循环。

```css
@media (prefers-reduced-motion: reduce) {
  .hero-reveal, .reveal, .stagger > * {
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
    animation: none !important;
  }
}
```

---

## 8. 性能约束

| 项 | 要求 |
|---|---|
| 动画属性 | 只用 transform / opacity / filter / clip-path |
| 合成层 | 长动画元素加 `will-change: transform`；动画结束后移除 |
| 滚动监听 | 优先 CSS sticky；必须用 JS 时用 `IntersectionObserver` 而非 `scroll` 事件 |
| 节流 | scroll 相关更新走 `requestAnimationFrame`，一帧一次 |
| 图片/界面 | 产品界面用 DOM 构建，避免大图参与动画 |
| 首屏 | 首屏动画不得阻塞 LCP；光晕用 CSS 渐变而非图片 |
| 移动端 | 关闭 blur 类入场（`filter: blur()` 在低端安卓上掉帧），降级为纯 opacity |
| 帧预算 | 单次动画涉及元素 ≤ 40 个；超过则分批 |

---

## 9. 编排速查表

| 场景 | 语言 | 时长 | 延迟 | 曲线 |
|---|---|---|---|---|
| 首屏标题 | 失焦→对焦 | 900 | 80 | out |
| 首屏副标题 | 失焦→对焦 | 800 | 180 | out |
| 首屏按钮 | 升起 8px | 700 | 280 | out |
| 章节标题 | 升起 16px | 700 | 0 | out |
| 章节正文 | 升起 12px | 650 | 60 | out |
| 卡片列表 | 升起 10px | 600 | 35×n | out |
| 产品界面 | 收敛 + 缩放 .97→1 | 900 | 120 | out |
| 图表 | clip-path 揭示 | 900 | 0 | reveal |
| 数字 | 计数 | 1400 | 200 | outExpo |
| 导航面板 | 淡入 + 位移 6px | 100 | 0 | out |
| 抽屉 | 右侧滑入 | 320 | 0 | out |
| 遮罩 | 淡入 | 180 | 0 | out |
| Toast | 升起 8px | 250 | 0 | out |
| 折叠面板 | 0fr → 1fr | 250 | 0 | in-out |

---

## 10. 动效验收清单

- [ ] 关闭动画后，信息是否完整可读
- [ ] 首屏总时长 ≤ 1.2s
- [ ] 章节动画是否只播一次
- [ ] 列表错峰是否 ≤ 280ms 总额
- [ ] 出场时长是否为入场的 0.65 倍
- [ ] 是否有 `width/height/top/left` 过渡（应无）
- [ ] hover 是否加快了响应（50ms）
- [ ] hover 是否把文字变浅（禁止）
- [ ] `prefers-reduced-motion` 下是否有元素永久不可见
- [ ] 移动端是否关闭了 blur 入场
- [ ] 钉住章节在移动端是否已改为堆叠
- [ ] 长动画元素是否在结束后移除 `will-change`
