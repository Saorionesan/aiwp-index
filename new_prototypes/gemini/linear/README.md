# IntegerAI (AIWP) Official Website — Prototype B: Linear Style

Static single-page official homepage prototype for **IntegerAI (AIWP)** crafted in **Linear's precision obsidian dark instrument aesthetic**, strictly honoring `AIWP_WEBSITE_REQUIREMENTS.md` and `/design/linear/` specifications.

## Files

- `index.html` — All 12 semantic sections (`site-header`, `home`, `challenges`, `connectivity`, `capabilities`, `demo`, `solutions`, `architecture`, `security`, `ecosystem`, `cta`, `site-footer`) with approved Chinese copy, synthetic demo records, and dark HTML/CSS/SVG product showcases.
- `styles.css` — Self-contained Linear obsidian dark design tokens (`#050506` / `#08090a` / `#0d0e10` / `#121316` / `#17181b`), 1px hairline border hierarchy + specular top highlight `inset 0 1px 0 rgba(255,255,255,0.06)`, ≤ 2% indigo accent (`#5e6ad2` / `#828fff`), CJK-safe typography, `128px` desktop section rhythm, responsive breakpoints (`1920px` down to `390px`), and `prefers-reduced-motion: reduce`.
- `main.js` — Zero-dependency vanilla JavaScript powering header scroll-spy, accessible mobile drawer, single-play scroll reveals, interactive Connectivity signal traces, Capabilities 5-tab workbench (`1`–`5` keyboard shortcuts), Section 12 Demo state machine (with hard Step 4 confirmation gate and all verifiable branches), Solutions process drawers + S7 organizational approval preview, Architecture 6-layer technical toggle (`Esc` close), Security 4-step pipeline, and Ecosystem scope drawer.
- `assets/integerai.svg` — Official IntegerAI stepped-ring brand mark.

## Linear Design System Signatures Honored

- **5-Level Obsidian Surface Model**: L0 `#050506` inset workbenches/schematics, L1 `#08090a` canvas, L2 `#0d0e10` static cards, L3 `#121316` elevated bars/controls, L4 `#17181b` active/floating layers.
- **Border-First Hierarchy**: Static surfaces layered strictly with `1px` hairline borders (`#1a1c1f`, `#23252a`, `#32353a`) and specular top highlights; drop shadows (`--shadow-window` / `--shadow-md`) reserved exclusively for product UI windows and floating panels.
- **≤ 2% Indigo Accent Budget**: `#5e6ad2` primary fills and `#828fff` dark-surface links/active bus traces; two subtle radial glows on Hero (`--glow-hero` + `--glow-corner`) and `--glow-cta` on bottom CTA.
- **Monospace Discipline**: Reserved strictly for figure catalog numbers (`Fig 0.1`–`Fig 0.5`, `§ 01`–`§ 09`), `<kbd>` chips, and data IDs (`DEMO-1042`, `DEMO-1045`, `DEMO-R1042`, SQL, JSON keys) — never Chinese prose or headings.
- **Motion Budget**: All transitions and reveals ≤ `560ms` with `cubic-bezier(0.16, 1, 0.3, 1)`, single-play `14px` rise, zero scroll hijacking.

## How to Preview

Open `index.html` directly via `file://` in any modern browser — zero build steps and zero external CDN dependencies.
