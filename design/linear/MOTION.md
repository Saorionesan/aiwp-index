# MOTION.md · 动画与交互设计规范

> 配套：`token.css`（时长与曲线变量）、`COMPONENTS.md`（组件状态）、`DESIGN.md`（体系原则）
> 总原则见 `DESIGN.md` P4：**动效只解释状态变化**。回答不了"它解释了哪个变化"的动画，删掉。

---

## 1. 三条硬约束

1. **总时长上限 560ms**。超过这个数的动画，用户已经认为页面卡了。
2. **只动 `transform` 与 `opacity`**。宽高、`top`、`left` 会触发布局重排，在低端机上直接掉帧。
3. **一次性**。滚动入场只在元素首次进入视口时播放，来回滚动不重播。

---

## 2. 时长与曲线

### 2.1 时长刻度

| Token | 值 | 用途 |
|---|---|---|
| `--dur-instant` | 90ms | 按下反馈、状态点闪烁 |
| `--dur-fast` | 120ms | 颜色、描边、下划线 |
| `--dur-base` | 180ms | hover 抬升、加号旋转、图标位移 |
| `--dur-slow` | 260ms | 下拉面板开合 |
| `--dur-slower` | 380ms | 区块入场（单元素） |
| `--dur-hero` | 560ms | Hero 编排总时长（含最后一个元素的延迟） |

### 2.2 曲线

| Token | 值 | 语义 |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | **主曲线**：入场、展开。起步快、收尾极缓（expo-out） |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | 退场、收起、隐藏 |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | 状态间往返（如主题切换的色值过渡） |
| `--ease-spring` | `cubic-bezier(0.34, 1.28, 0.64, 1)` | 只用于小型浮层（下拉、Tooltip），带轻微过冲 |

**退场时长 = 入场 × 0.65。** 例如下拉入场 260ms，退场 170ms。人对"消失"的容忍度远低于"出现"。

### 2.3 位移距离

| 场景 | 距离 |
|---|---|
| 区块入场 | 14px（`--reveal-distance`） |
| 抽屉入场 | 100%（自身宽度） |
| 下拉入场 | 6px + scale(0.98) |
| 卡片 hover 抬升 | -2px |
| 图标箭头 hover 位移 | 2–4px |

位移永远**小于**元素自身高度的 1/6，否则会读成"飞入"。

---

## 3. Hero 入场编排

页面加载即播放，不依赖滚动。**总时长 560ms，五个层次**：

| 顺序 | 元素 | 起始态 | 延迟 | 时长 |
|---|---|---|---|---|
| 1 | 背景光晕 + 网格 | opacity 0 → 1 | 0 | 560 |
| 2 | 眉标胶囊 | opacity 0，Y+10 → 0 | 60ms | 380 |
| 3 | H1 | opacity 0，Y+14 → 0 | 120ms | 420 |
| 4 | 副文案 | opacity 0，Y+14 → 0 | 200ms | 380 |
| 5 | 按钮组 | opacity 0，Y+14 → 0 | 260ms | 380 |
| 6 | 产品界面窗口 | opacity 0，Y+24，scale .985 → 1 | 320ms | 480 |

规则：
- 延迟步进 **60–80ms**，不要超过 100ms，否则用户会等最后一个元素。
- 元素越多，单元素时长越短——总时长固定，分摊到每个元素上。
- 产品界面窗口的入场**不跟随鼠标、不做视差**。

实现：纯 CSS `@keyframes` + `animation-delay`，无 JS 依赖。

```css
@keyframes rise {
  from { opacity: 0; transform: translateY(var(--reveal-distance)); }
  to   { opacity: 1; transform: none; }
}
.hero__title {
  animation: rise var(--dur-slower) var(--ease-out) 120ms both;
}
```

`both` 是关键：它让动画在延迟期间保持 `from` 状态，避免元素先闪现再入场。

---

## 4. 滚动揭示 Scroll Reveal

### 4.1 触发

```
IntersectionObserver
  rootMargin: '0px 0px -12% 0px'
  threshold: 0.12
```

元素有 12% 进入视口（且底边越过视口底部 12%）时触发，触发后立即 `unobserve`。

### 4.2 效果

统一为：`opacity 0 → 1` + `translateY(14px → 0)`，`--dur-slower` 380ms，`--ease-out`。

不允许的变体：
- 左右滑入（在长页面里会造成视线横跳）。
- 缩放放大（`scale 0.9 → 1` 看起来像图像加载）。
- 模糊到清晰（`blur(8px) → 0` 在低端机上是性能杀手）。
- 逐字 / 逐行打字机效果（不可访问，且不可关闭）。

### 4.3 交错 Stagger

同一组卡片最多 6 个元素参与交错，步进 `--stagger-step` 40ms：

```css
.list > * { transition-delay: calc(var(--i) * var(--stagger-step)); }
```

第 7 个及之后不再增加延迟（用 0。否则第 12 个要等 480ms）。实现上用 `--i: min(var(--n), 5)` 截断。

### 4.4 无 JS 兜底

揭示的初始隐藏态只在 JS 可用时生效：

```css
.js [data-reveal] { opacity: 0; transform: translateY(var(--reveal-distance)); }
.js [data-reveal].is-in {
  opacity: 1; transform: none;
  transition: opacity var(--dur-slower) var(--ease-out),
              transform var(--dur-slower) var(--ease-out);
}
```

`html` 上的 `.js` 类由内联脚本在 `<head>` 里加上。禁止在 HTML 里直接写 `opacity: 0`——那样 JS 失败时整页空白。

---

## 5. 交互态动效

### 5.1 按钮

| 状态 | 变化 | 时长 / 曲线 |
|---|---|---|
| hover | 背景色变亮一档 | 120 / `--ease-out` |
| active | `translateY(1px)` + 背景再暗一档 | 90 / `--ease-out` |
| focus-visible | 焦点环直接出现，**不做过渡** | 0 |

按下位移只有 1px。多于 2px 会让按钮看起来"松"。

### 5.2 卡片 / Bento 单元格

| 变化 | 值 |
|---|---|
| 背景 | `surface-1 → surface-2` |
| 描边 | `border → border-strong` |
| 位移 | `translateY(-2px)` |
| 时长 | 180ms `--ease-out` |

**不做**：放大（scale）、阴影增强、内部元素位移。这三件事同时出现，卡片会"跳出来"，破坏平面感。

### 5.3 链接与箭头

"了解更多 →" 的箭头右移 2px，120ms。文字本身不变色、不变亮度（除了加下划线）。hover 变灰是被明确禁止的。

### 5.4 导航当前项

底部 1px 强调色短线：宽度从 0 → 100%（`transform: scaleX`，180ms `--ease-out`），从中心向两端展开。

---

## 6. 组件级动效

### 6.1 导航 Header

| 触发 | 变化 |
|---|---|
| 页面滚动 > 8px | 背景不透明度 0.82 → 0.92；底边描边 `weak → default`；阴影 `none → --shadow-sm`。180ms |
| 向下滚动超过 400px | header `translateY(-100%)`（隐藏）；向上滚动立即出现。220ms `--ease-out` |

隐藏式 header 只在长页面启用；落地页首屏不建议启用（会让用户失去导航预期）。

### 6.2 下拉菜单

- 入场：`opacity 0 → 1` + `translateY(-6px → 0)` + `scale(.98 → 1)`，260ms `--ease-spring`。
- 退场：`opacity 1 → 0` + `translateY(0 → -4px)`，170ms `--ease-in`（= 260 × 0.65）。
- 面板内的菜单项交错入场上浮 4px，步进 20ms，最多 6 项。

### 6.3 抽屉导航（移动端）

- 面板从右侧滑入：`translateX(100% → 0)`，260ms `--ease-out`。
- 遮罩 `opacity 0 → 1`，200ms。
- 关闭：220ms `--ease-in`，遮罩同步淡出。
- 打开时 `body { overflow: hidden }`，并记录 `scrollY`；关闭后恢复，页面不得跳动。

### 6.4 手风琴

- 加号旋转 45°：180ms `--ease-out`。
- 面板：`hidden` 切换为瞬时；面板内容在显示后 180ms 内 `opacity 0 → 1` + `translateY(-4px → 0)`。
- 互斥展开：关闭其他项与打开当前项**同时**发生，不同步排队。

> 为何不做高度动画：`height` 动画触发布局重排，且在中文字体下容易出现末行抖动。用瞬时展开 + 内容淡入，观感差异极小，代价低得多。

### 6.5 主题切换

颜色类 token 全部加过渡：

```css
body, .card, .topbar {
  transition: background-color var(--dur-slow) var(--ease-in-out),
              border-color var(--dur-slow) var(--ease-in-out),
              color var(--dur-slow) var(--ease-in-out);
}
```

260ms，`--ease-in-out`。不做"圆形扩散遮罩"（View Transition）效果——它在暗色体系里会闪白。

### 6.6 数字滚动

统计数字首次进入视口时，从 0 计到目标值，900ms，`--ease-out`。

```js
const t = Math.min(1, (now - start) / 900);
const eased = 1 - Math.pow(1 - t, 3);   // cubic-out
el.textContent = Math.round(target * eased).toLocaleString();
```

规则：
- 只对 ≥ 4 位的数字使用。两位数滚动是噪音。
- 结束后必须精确等于目标值（不要停在 49998）。
- `prefers-reduced-motion` 下直接显示终值。

### 6.7 产品界面窗口

- 入场：随 Hero 编排（Y+24，scale .985）。
- hover：`translateY(-2px)` + 描边提亮，180ms。**不缩放**。
- 不做内部元素逐个入场的"界面演示动画"——那是产品演示视频的活，不是官网的。

### 6.8 加载与骨架

| 等待时长 | 处理 |
|---|---|
| < 300ms | 不显示任何指示 |
| 300ms–1s | 骨架屏（表面 1 底色 + 1.4s 循环的横向高光扫过） |
| > 1s | 骨架屏 + 文字状态（"正在加载…"） |

骨架屏的高光扫过必须用 `background-position` 或伪元素 `translateX`，不能用 `width`。

---

## 7. 降级：prefers-reduced-motion

在 token 层统一归零，组件代码不需要任何判断：

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-fast: 1ms; --dur-base: 1ms; --dur-slow: 1ms;
    --dur-slower: 1ms; --dur-hero: 1ms;
    --stagger-step: 0ms; --reveal-distance: 0px;
  }
}
```

归零后：
- 入场变成瞬时显示（`opacity` 仍在 1ms 内完成，不会残留不可见状态）。
- 交错不再有先后。
- 位移距离为 0，只保留透明度变化。

额外的 JS 判断（用于数字滚动这类逻辑动画）：

```js
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) { el.textContent = final; return; }
```

禁止的做法：用 `animation: none` 把元素永久停在起始态（`opacity: 0`），这是最常见的可访问性事故。

---

## 8. 性能预算

| 指标 | 上限 |
|---|---|
| 同时进行的动画元素 | ≤ 12 |
| 单个动画的合成层 | 1（`will-change` 只在动画期间加，结束后移除） |
| 首屏入场总时长 | 560ms |
| 滚动揭示的 JS 开销 | 每帧 < 1ms（用 IntersectionObserver，不用 scroll 事件） |
| 长列表入场 | > 20 项时取消交错，或分批触发 |

`will-change` 的正确用法：

```css
.reveal { will-change: opacity, transform; }
.reveal.is-in { will-change: auto; }
```

常驻 `will-change` 会让每个元素占一个合成层，在移动端直接吃内存。

GPU 提示：`transform: translateZ(0)` 属于同一类滥用，本体系不使用。

---

## 9. 实现片段

### 9.1 揭示观察器

```js
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

document.querySelectorAll('[data-reveal]').forEach((el, i) => {
  el.style.setProperty('--i', String(Math.min(i, 5)));
  io.observe(el);
});
```

### 9.2 交错延迟

```css
[data-reveal] { transition-delay: calc(var(--i, 0) * var(--stagger-step)); }
```

### 9.3 重放（仅用于设计预览，不用于官网）

```js
function replay(el) {
  el.classList.remove('play');
  void el.offsetWidth;        // 强制重排以重置动画
  el.classList.add('play');
}
```

官网不使用"重播动画"的机制——所有动效由真实状态驱动。

---

## 10. 验收清单

上线前逐条过：

- [ ] 全站最长动画 ≤ 560ms。
- [ ] 所有动画只涉及 `transform` / `opacity`（骨架屏高光除外）。
- [ ] 滚动入场只播一次，回滚不重播。
- [ ] Hero 入场在 560ms 内全部结束。
- [ ] 退场时长 = 入场 × 0.65。
- [ ] 开启"减弱动态效果"后，页面内容完整可见，无非预期空白。
- [ ] 所有 hover 态不降低文字亮度。
- [ ] 抽屉与下拉可用 Esc 关闭，焦点回到触发器。
- [ ] 数字滚动结束后数值精确。
- [ ] 移动端滚动无掉帧（12 个动画元素上限）。
