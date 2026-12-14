# IntegerAI 宣传片交付复盘（REVIEW.md）

## 1. 创意决策与备选方案
- **已构建方案**：方案 A《三源融合 · 一屏闭环》（74.0s，1920×1080 @ 30fps），沿用参考视频 `loopforge-promo.mp4` 的浅色极简白底 + 蓝紫柔光渐变 + 无旁白快节奏风格，以线上真实账号 `demo@aiwp.com` 中的「星禾智选」双十二业务案例为主线，串联工作台、业务系统中心（RetailFlow OMS）、多源数据与语义治理（PostgreSQL/MySQL）、企业知识库、双十二作战大屏与应急简报、黑金 VIP 受控业务写入与审计、每日 09:00 定时巡检日报，以及智能体与 `/org` 智能组织协同。
- **未构建的两个备选方案**（已完整留档于 `STORYLINES.md`，可随时切换）：
  - 方案 B《结果先行：一张双十二作战大屏是如何诞生的》（45–55s 倒叙拆解式）
  - 方案 C《星禾智选的 AI 一天》（60–65s 时间胶囊叙事式）

## 2. 测量与视觉抽检记录
- **自动化检查（`hyperframes check --json`）**：`OVERALL ok: True`
  - `lint`: 0 errors / 0 warnings（全部多段 `fromTo` 均已显式声明 `immediateRender: false`）
  - `runtime`: 0 errors / 0 warnings
  - `layout`: 0 errors / 0 warnings
  - `motion`: 0 errors / 0 warnings
  - `contrast`: 0 errors / 0 warnings（WCAG AA 全绿）
  - `audio`: 0 errors / 0 warnings（23 段 UI 音效均通过 `ffprobe` 校验）
  - `craft`: 0 errors / 6 warnings（见下文保留说明）
- **视觉抽检（`snapshot --review` 51 帧联系表 + 6 帧终检图）**：
  - 修复了首轮审片发现的 3 处实拍级问题：
    1. `assets/brand/integerai.svg` 在 headless 浅色模式下导致深底 Logo 中竖线对比度偏低 → 修正为深底反白高对比版；
    2. `s05-write` 点击按钮后光标落点偏低约 80px → 精准对齐按钮中心 `(1415, 708)`；
    3. `s07-org` 前半段底部胶囊提前显示 `/org` 文案 → 改为两段状态同步切换。
- **声音核验边界**：已按反馈升级为更稳重的 **90 BPM 企业级钢琴氛围科技纯音乐**（`bgm_003.wav`，按小节 `2.667s` 柔和交叉衔接为 74.0s 母带 `assets/bgm/promo-bgm.mp3`，尾段 3.4s 渐出、`-16.0 LUFS`、0 削波）；同时彻底移除所有高频「叮叮」提示音（`chime.mp3` / `pop.mp3`），改用经过温暖低通柔化处理的 13 条克制音效（`air-soft` 柔风过渡、`tap-soft` 轻触点击、`keys-soft` 柔和敲键、`thump-warm` 沉稳低频落地）。所有音轨响度与节拍均经 `hyperframes audio` 与 `hyperframes beats` 量化核验（**声音为程序测量，未经人耳试听**）。

## 3. 最薄弱镜头与后续优化空间
- **后续可精修项**：`s04-warroom` 右侧的 4 张 KPI 卡片可进一步改为随左侧大屏缩放联动高亮；同时如需将每个章节切点完全贴合 128 BPM 强拍网格（1.875s/小节），可在下一版微调各 scene 的 `data-duration`。

## 4. 有意保留的 6 条 `craft` 警告说明
- 仅剩 6 条 `line_unread` 提示（分布于章节过渡大字副标题），由于中文表意密度显著高于英文词数统计模型（例如 10~14 字中文副标题实测 1.8~2.2 秒即可轻松扫读完毕，与 `loopforge-promo.mp4` 1.5~2.0 秒快节奏章标题一致），因此有意保留该紧凑节奏，避免拖慢全片体感。
