# AIWP 官网动效规范 · MOTION.md

> 配套 `token.css`（第 5 节动效层）与 `DESIGN.md`。
> 标注：**实测** = 参考站实测曲线与时长；**推断** = 由实测外推；**建议** = 本规范新增。

---

## 1. 动效的职责

这套语言里，动效只做三件事，其余一律不做：

1. **交代层级**：内容从下方 10px 浮上来，说明它"刚刚进入视野"。
2. **交代因果**：按下按钮先下沉 1px 再抬升，说明"我接收到了"。
3. **交代连续性**：逐行上推的标题，说明这一行接在上一行之后读。

**不做**：视差背景、跟随鼠标的 3D 倾斜、无限循环的装饰动画、页面切换时的整屏转场、滚动劫持。

页面本身是读者在控制节奏的文档，动效只能"配合"，不能"接管"。

---

## 2. 时长与曲线

### 2.1 曲线（实测）

| 令牌 | 值 | 语义 | 用途 |
| --- | --- | --- | --- |
| `--ease-out` | `cubic-bezier(.16,1,.3,1)` | 快起慢收 | 入场、展开、位移的**唯一**默认曲线 |
| `--ease-in-out` | `cubic-bezier(.65,0,.35,1)` | 两端缓 | 循环动画、描边绘制 |
| `--ease-spring` | `cubic-bezier(.34,1.5,.64,1)` | 轻微过冲 | 仅小元素弹入（≤120px） |

`--ease-out` 的 `.16,1` 起点让元素在一帧内获得速度，收尾极慢——这就是"贵"的观感来源。不要用 `ease`、`ease-out` 关键字替代。

### 2.2 时长档位（实测 + 建议）

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--dur-1` | 120ms | 按压反馈 |
| `--dur-2` | 180ms | 颜色、字色、边框 |
| `--dur-3` | 220ms | Hover 抬升、阴影变化 |
| `--dur-4` | 300ms | 箭头位移、底线生长 |
| `--dur-5` | 450ms | 整体淡入 |
| `--dur-6` | 700ms | 位移入场 |
| `--dur-7` | 900ms | 逐行上推 |

**纪律**：同一元素上，进入用较长档、退出用较短档（退约为进的 60–70%）。例如卡片进入 300ms，离开 180ms。

---

## 3. 入场动效（四档，实测）

全部由 `IntersectionObserver` 在元素进入视口 12% 时触发一次，`once`，不回放。

| 名称 | 初始态 | 结束态 | 时长 | 曲线 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `reveal` 浮入 | `opacity:0; translateY(10px)` | 归位 | 700ms | `--ease-out` | 段落、卡片、图片 |
| `line-up` 逐行上推 | `translateY(105%)`，父级 `overflow:hidden` | 归位 | 900ms | `--ease-out` | 标题的每一行 |
| `pop` 弹入 | `opacity:0; scale(.7)` | 归位 | 500ms | `--ease-spring` | 图标、徽标、小色块 |
| `fade` 纯淡入 | `opacity:0` | 1 | 450ms | `--ease-out` | 分隔线、背景光 |

**阶梯**：同组元素按 DOM 顺序延迟 40ms（列表）/ 60ms（卡片），最多延迟到第 8 个，之后全部同时出现——避免长列表末尾等太久。

```css
.rv { opacity: 0; transform: translateY(var(--reveal-y));
      transition: opacity var(--dur-5) var(--ease-out),
                  transform var(--dur-6) var(--ease-out); }
.rv.is-in { opacity: 1; transform: none; }
```

**标题逐行**：每个视觉行包一层 `overflow:hidden` 的块，内层 `<span>` 做 `translateY(105%)`。只对首屏与章节大标题使用，正文段落不用。

---

## 4. 滚动驱动

- 导航在滚动 8px 后由透明切为磨砂 + 1px 底线，`--dur-4`。
- 章节头的序号、分隔线随进入视口做 1 次浮入，不随滚动位置连续变化。
- 产品窗口在进入视口时可做一次 `scale(.98) → 1`（600ms），仅一次。
- **不绑定** `scroll` 事件做逐帧计算；需要连续效果时用 CSS `animation-timeline: view()`，并保留无支持时的静态回退。

---

## 5. Hover 与微交互（实测）

| 元素 | 变化 | 时长 |
| --- | --- | --- |
| 主按钮 | `translateY(-2px)`，渐变加深，阴影外扩 | 220ms |
| 次按钮 | 边框提亮，底色由 6% 白升到 15%，`translateY(-2px)` | 220ms |
| 按钮内箭头 | `translateX(3px)` | 250ms |
| 文本链接 | 底线从 0 长到 100%（`background-size`） | 300ms |
| 导航项 | 字色 `--text-on-invert-faint` → `--text-on-invert` | 180ms |
| 卡片 | `translateY(-2px)`，阴影 1 级 → 2 级 | 220ms |
| 字标 | 图标 `rotate(-12deg) scale(1.08)`，描边路径循环描绘 | 600ms / 1100ms |

**禁止**：hover 时把文字变灰或变淡（那读起来像禁用）；hover 时改变布局尺寸；hover 触发的位移超过 4px。

所有 hover 规则写在 `@media (hover: hover)` 内，触摸设备不触发。

---

## 6. 演示控件

产品窗口右下角的"重播 / 放大"：默认 `opacity:0; pointer-events:none`，窗口进入视口并播放完毕后转为 `opacity:1`（400ms）。悬停时字色转 `--text`，不改变尺寸。

---

## 7. 降级与无障碍（必须）

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
  .rv, .line-up > span { opacity: 1 !important; transform: none !important; }
}
```

- 关闭动效后，**所有内容必须直接可见**，不能出现 `opacity:0` 残留。
- 入场动效不得延迟可交互元素的可用性：按钮在入场动画期间即可点击。
- 不使用闪烁（>3 次/秒）与大幅位移（>100px）的循环动画。
- 页面锚点跳转在 `prefers-reduced-motion` 下改为瞬时定位。

---

## 8. 性能约束

- 只动画 `transform` 与 `opacity`；`box-shadow`、`background` 的变化仅限小面积元素（按钮、标签）。
- 入场元素加 `will-change: transform, opacity`，动画结束后由 JS 移除。
- 一屏内同时播放的入场元素 ≤ 12 个。
- 颗粒纹理用 `position: fixed` + `pointer-events: none` 铺一层，不随滚动重绘。

---

## 9. 时间轴示例

```
0ms      ─ 标题第 1 行开始上推（900ms）
90ms     ─ 标题第 2 行开始上推
180ms    ─ 导语浮入（700ms）
260ms    ─ 按钮组浮入（700ms），主按钮先、次按钮后 60ms
340ms    ─ 能力条淡入（450ms）
700ms    ─ 产品窗口 scale .98 → 1（600ms）
1300ms   ─ 窗口演示开始播放，"重播"控件淡入
```

首屏完整入场约 1.3s，之后不再有自动动画——读者的注意力应当交给内容，而不是等待动画结束。
