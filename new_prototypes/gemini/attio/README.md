# IntegerAI (AIWP) Official Website Prototype — Attio Style

Standalone HTML5 + CSS3 + Vanilla JS + SVG homepage prototype built strictly to the **Attio Design System** (`design/attio/*`) and **AIWP Website Requirements** (`AIWP_WEBSITE_REQUIREMENTS.md`). Zero external CDN dependencies — open `index.html` directly via `file://` in any modern browser.

## Files

- `index.html` — Complete 12-section Chinese homepage with exact section IDs, approved copy, frameless HTML/CSS/SVG product UIs, and accessible landmarks.
- `styles.css` — Full Attio token layer (19-step cool gray neutral ramp, single `#266df0` blue signal, `#101010` dark inverted sections, 7-step elevation shadows, CJK-calibrated typography, 1440px 24-column architectural 1px framed grid, responsive rules, and `prefers-reduced-motion` support).
- `main.js` — Vanilla JS interactions: once-only scroll reveal, sticky header scroll-spy, focus-trapped mobile drawer, connectivity schematic switcher, keyboard-accessible 5-tab capability showcase, full Section 12 ticket demo state machine with hard confirmation gate, solution accordions & optional S7 approval branch, toggleable 6-layer technical architecture panel, interactive security state line, and ecosystem configuration scope toggle.
- `assets/integerai.svg` — Official IntegerAI stepped-ring SVG mark.

## Attio Style Fidelity

- **Architectural 1px Framed Page**: `1440px` container with continuous left/right `1px solid #edeff3` rails (`.band-inner`) from header to footer on desktop (`>=992px`), 24-column grid keeping all content inside `col 2 / -2` (never touching col 1 or col 24), and `1px` horizontal section separators.
- **Signature 3-Layer Hero Glow**: Radial cool-blue glow (`40%`) + `8px` repeating vertical pinstripe (`40%`) + top white radial veil, positioned with `>=120px` clean white space below the sticky header.
- **Frameless Product UI**: Zero Mac traffic lights or browser URL bars — crisp `1px` outer ring + layered `--shadow-product` + internal workspace topbar and breadcrumbs.
- **Color & Dark Rhythm**: Cool gray neutral foundation, single blue `#266df0` signal (`<=3%` area, no solid blue cards), full dark inverted `#101010` bands for `#demo` and `#cta` with dark inner product surfaces (`#1c1d1f` / `#232529`), and status dots paired exclusively with neutral text.
- **Button & Motion Craft**: `36px` height, `10px` radius, `14px` weight `500`, `320ms` release / `50ms` hover response acceleration.

## 12-Section Structure & Interactive Verification

1. `#site-header`: Stepped-ring logo, scroll-spy nav (`产品`, `平台能力`, `解决方案`, `技术架构`), fallback CTA `观看演示`, accessible mobile drawer (Esc + focus trap + focus restoration).
2. `#home`: Single `<h1>`, eyebrow, approved copy, dual CTAs, frameless workspace preview (`界面示意 · 演示数据`) with 3-stage once-only entrance paused at `待本人确认`.
3. `#challenges`: 3 hairline-divided problem → result columns with mini product UI fragments.
4. `#connectivity`: Interactive SVG + HTML schematic with `查记录` / `找依据` / `确认修改` path highlighting and mobile vertical fallback.
5. `#capabilities`: 5 keyboard-accessible tabs with frameless HTML/CSS/SVG product views and explicit demonstration conditions.
6. `#demo` (`#101010` dark inverted): Section 12 state machine starting at Step 0 (`准备`, no auto-play), `查看来源` drawer at Step 3, **hard confirmation gate** at Step 4 (`下一步` cannot bypass confirmation), outcome path selector (`正常提交` two-stage `请求已发出` → `已核验` / `查看待核验示例` / `查看记录冲突示例`), and `取消本次演示` requiring `重新开始` to reset.
7. `#solutions`: 5 business scenarios with expandable `查看处理过程` + clearly separated optional **S7 组织审批路径** interactive branch card.
8. `#architecture`: 5-layer business diagram + cross-cutting governance legends + toggleable (`Esc` closable) 6-layer technical architecture & connection rules panel.
9. `#security`: 4 governance pillars + interactive `身份 → 权限 → 提案 → 结果` state line (no unverified compliance certifications).
10. `#ecosystem`: 5 configurable technology categories with non-endorsement disclaimer + expandable `查看配置范围`.
11. `#cta` (`#101010` dark inverted): Final CTA with dark pinstripe mask + compact dark task receipt snippet (`DEMO-R1042 · 已核验`).
12. `#site-footer`: IntegerAI stepped-ring mark, in-page links, and prototype synthetic data disclaimer.
