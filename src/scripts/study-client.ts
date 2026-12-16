import {
  STUDY_AUTH_HASH,
  STUDY_AUTH_SALT,
  STUDY_AUTH_STORAGE_KEY,
} from '../lib/study-config';

type ThemeChoice = 'light' | 'dark' | 'auto';

interface SearchDoc {
  id: string;
  href: string;
  bookId: string;
  bookLabel: string;
  sectionLabel: string;
  title: string;
  headings: string;
  excerpt: string;
}

const THEME_STORAGE_KEY = 'starlight-theme';

// Pure-JS SHA-256 fallback for non-HTTPS LAN preview environments where crypto.subtle is undefined
function sha256Fallback(ascii: string): string {
  const bytes = new TextEncoder().encode(ascii);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Fallback(input);
}

let toastTimer: number | undefined;
function showToast(message: string): void {
  const el = document.getElementById('study-toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.classList.remove('is-visible');
  }, 2000);
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/* ==========================================================================
   Theme Management (follows dark-mode-toggle + syncs with starlight-theme)
   ========================================================================== */
function getStoredTheme(): ThemeChoice {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // ignore
  }
  return 'auto';
}

function getResolvedScheme(choice: ThemeChoice): 'light' | 'dark' {
  if (choice === 'light' || choice === 'dark') return choice;
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function syncThemeUI(choice: ThemeChoice): void {
  const resolved = getResolvedScheme(choice);
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = choice === 'auto' ? 'light dark' : choice;
  }
  document.querySelectorAll<HTMLButtonElement>('[data-study-theme-opt]').forEach((btn) => {
    const active = btn.dataset.studyThemeOpt === choice;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
    btn.tabIndex = active ? 0 : -1;
  });
}

function setTheme(choice: ThemeChoice): void {
  try {
    if (choice === 'auto') {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, choice);
    }
  } catch {
    // ignore storage failures
  }
  syncThemeUI(choice);
  void renderAllMermaid(true);
}

function initThemeControls(): void {
  syncThemeUI(getStoredTheme());

  document.querySelectorAll<HTMLButtonElement>('[data-study-theme-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.studyThemeOpt;
      if (value === 'light' || value === 'dark' || value === 'auto') {
        setTheme(value);
      }
    });
  });

  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (getStoredTheme() === 'auto') {
      syncThemeUI('auto');
      void renderAllMermaid(true);
    }
  });
}

/* ==========================================================================
   Mermaid Lazy Rendering + Theme Sync + Lightbox Zoom
   ========================================================================== */
const mermaidSources = new WeakMap<HTMLElement, string>();
let mermaidRenderSeq = 0;

function captureMermaidSources(): void {
  document.querySelectorAll<HTMLElement>('[data-mermaid-block]').forEach((block) => {
    if (mermaidSources.has(block)) return;
    const pre = block.querySelector<HTMLElement>('pre.mermaid');
    if (pre) {
      mermaidSources.set(block, pre.textContent ?? '');
    }
  });
}

async function renderAllMermaid(force = false): Promise<void> {
  if (document.documentElement.dataset.studyUnlocked !== '1') return;
  const blocks = Array.from(document.querySelectorAll<HTMLElement>('[data-mermaid-block]'));
  if (blocks.length === 0) return;

  captureMermaidSources();
  const isDark = getResolvedScheme(getStoredTheme()) === 'dark';
  const themeKey = isDark ? 'dark' : 'light';

  const targets = blocks.filter((b) => force || b.dataset.mermaidRenderedTheme !== themeKey);
  if (targets.length === 0) return;

  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: isDark ? 'dark' : 'default',
    fontFamily:
      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
    flowchart: { useMaxWidth: true, htmlLabels: true, curve: 'basis' },
    sequence: { useMaxWidth: true },
    themeVariables: isDark
      ? {
          darkMode: true,
          background: '#12151e',
          primaryColor: '#1c2033',
          primaryTextColor: '#f5f6fa',
          primaryBorderColor: '#7b72ff',
          lineColor: '#8a90a6',
          secondaryColor: '#171b27',
          tertiaryColor: '#141720',
          edgeLabelBackground: '#12151e',
        }
      : {
          darkMode: false,
          background: '#ffffff',
          primaryColor: '#f4f2ff',
          primaryTextColor: '#1f1930',
          primaryBorderColor: '#4d40ec',
          lineColor: '#666078',
          secondaryColor: '#f7f6fb',
          tertiaryColor: '#fafafc',
          edgeLabelBackground: '#ffffff',
        },
  });

  for (const block of targets) {
    const source = mermaidSources.get(block);
    const viewport = block.querySelector<HTMLElement>('.study-mermaid-viewport');
    if (!source || !viewport) continue;
    try {
      const renderId = `study-mmd-${++mermaidRenderSeq}`;
      const { svg, bindFunctions } = await mermaid.render(renderId, source);
      viewport.innerHTML = svg;
      if (typeof bindFunctions === 'function') bindFunctions(viewport);
      block.dataset.mermaidRenderedTheme = themeKey;
    } catch (err) {
      console.warn('Mermaid render fallback:', err);
      const pre = document.createElement('pre');
      pre.className = 'mermaid';
      pre.textContent = source;
      viewport.innerHTML = '';
      viewport.appendChild(pre);
    }
  }
}

function initMermaidActions(): void {
  const lightbox = document.getElementById('study-mermaid-dialog') as HTMLDialogElement | null;
  const stage = document.getElementById('study-mermaid-stage');
  const zoomLabel = document.getElementById('study-mermaid-zoom-val');
  let zoomScale = 1;

  function applyZoom(scale: number): void {
    zoomScale = Math.min(2.6, Math.max(0.5, scale));
    if (stage) stage.style.transform = `scale(${zoomScale})`;
    if (zoomLabel) zoomLabel.textContent = `${Math.round(zoomScale * 100)}%`;
  }

  document.getElementById('study-mermaid-zoom-in')?.addEventListener('click', () => applyZoom(zoomScale + 0.2));
  document.getElementById('study-mermaid-zoom-out')?.addEventListener('click', () => applyZoom(zoomScale - 0.2));
  document.getElementById('study-mermaid-zoom-reset')?.addEventListener('click', () => applyZoom(1));

  document.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const copyBtn = target.closest<HTMLButtonElement>('[data-mermaid-copy]');
    if (copyBtn) {
      const block = copyBtn.closest<HTMLElement>('[data-mermaid-block]');
      captureMermaidSources();
      const src = block ? mermaidSources.get(block) : '';
      if (src && (await copyToClipboard(src))) {
        showToast('已复制 Mermaid 图源码');
      }
      return;
    }

    const zoomBtn = target.closest<HTMLButtonElement>('[data-mermaid-zoom]');
    if (zoomBtn && lightbox && stage) {
      const block = zoomBtn.closest<HTMLElement>('[data-mermaid-block]');
      const svg = block?.querySelector<SVGSVGElement>('.study-mermaid-viewport svg');
      if (!svg) return;
      const cloned = svg.cloneNode(true) as SVGSVGElement;
      cloned.style.maxWidth = 'none';
      cloned.style.minWidth = 'min(76vw, 960px)';
      stage.innerHTML = '';
      stage.appendChild(cloned);
      applyZoom(1);
      lightbox.showModal();
    }
  });
}

/* ==========================================================================
   Passcode Gate (localStorage persistence + cross-tab lock/unlock sync)
   ========================================================================== */
function isUnlocked(): boolean {
  try {
    return localStorage.getItem(STUDY_AUTH_STORAGE_KEY) === STUDY_AUTH_HASH;
  } catch {
    return false;
  }
}

function setUnlockedState(unlocked: boolean): void {
  if (unlocked) {
    document.documentElement.dataset.studyUnlocked = '1';
    scrollSidebarActiveIntoView();
    void renderAllMermaid();
  } else {
    delete document.documentElement.dataset.studyUnlocked;
    const input = document.getElementById('study-passcode-input') as HTMLInputElement | null;
    if (input) {
      input.value = '';
      window.setTimeout(() => input.focus(), 40);
    }
  }
}

function initPasscodeGate(): void {
  const form = document.getElementById('study-gate-form') as HTMLFormElement | null;
  const input = document.getElementById('study-passcode-input') as HTMLInputElement | null;
  const errorEl = document.getElementById('study-gate-error');
  const card = document.getElementById('study-gate-card');
  const eyeBtn = document.getElementById('study-gate-eye');
  const lockBtn = document.getElementById('study-lock-btn');

  eyeBtn?.addEventListener('click', () => {
    if (!input) return;
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    eyeBtn.setAttribute('aria-label', isPassword ? '隐藏口令' : '显示口令');
    input.focus();
  });

  input?.addEventListener('input', () => {
    if (errorEl) errorEl.textContent = '';
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!input) return;
    const raw = input.value.trim();
    if (!raw) {
      if (errorEl) errorEl.textContent = '请输入访问口令';
      input.focus();
      return;
    }

    const digest = await sha256Hex(`${STUDY_AUTH_SALT}${raw}`);
    if (digest === STUDY_AUTH_HASH) {
      try {
        localStorage.setItem(STUDY_AUTH_STORAGE_KEY, STUDY_AUTH_HASH);
      } catch {
        // still allow current page view even if storage is blocked
      }
      if (errorEl) errorEl.textContent = '';
      setUnlockedState(true);
    } else {
      if (errorEl) errorEl.textContent = '口令不正确，请重新输入';
      if (card) {
        card.classList.remove('is-shake');
        void card.offsetWidth;
        card.classList.add('is-shake');
      }
      input.select();
    }
  });

  lockBtn?.addEventListener('click', () => {
    try {
      localStorage.removeItem(STUDY_AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    setUnlockedState(false);
    showToast('已锁定学习文档');
  });

  window.addEventListener('storage', (event) => {
    if (event.key === STUDY_AUTH_STORAGE_KEY) {
      setUnlockedState(isUnlocked());
    }
    if (event.key === THEME_STORAGE_KEY) {
      syncThemeUI(getStoredTheme());
      void renderAllMermaid(true);
    }
  });

  if (isUnlocked()) {
    setUnlockedState(true);
  } else {
    input?.focus();
  }
}

/* ==========================================================================
   Copyable Source Code Path Badges
   ========================================================================== */
function initSourceRefCopy(): void {
  document.addEventListener('click', async (event) => {
    const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('.study-src-ref');
    if (!btn) return;
    const copyPath = btn.dataset.copyPath;
    if (!copyPath) return;
    if (await copyToClipboard(copyPath)) {
      showToast(`已复制源码路径：${copyPath}`);
    }
  });
}

/* ==========================================================================
   Dialog Light-Dismiss Fallback (Safari without <dialog closedby="any">)
   ========================================================================== */
function initDialogClosedByFallback(): void {
  if ('closedBy' in HTMLDialogElement.prototype) return;

  const isOutside = (e: PointerEvent, dialog: HTMLDialogElement): boolean => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  document.querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  });
}

/* ==========================================================================
   Mobile Drawer & Sidebar Scroll
   ========================================================================== */
function scrollSidebarActiveIntoView(): void {
  const active = document.querySelector<HTMLElement>('.study-sidebar a[aria-current="page"]');
  if (active) {
    active.scrollIntoView({ block: 'nearest' });
  }
}

function initMobileDrawer(): void {
  const drawer = document.getElementById('study-mobile-drawer') as HTMLDialogElement | null;
  const openBtn = document.getElementById('study-menu-btn');
  const closeBtn = document.getElementById('study-mobile-drawer-close');
  if (!drawer || !openBtn) return;

  openBtn.addEventListener('click', () => {
    drawer.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
  });

  closeBtn?.addEventListener('click', () => drawer.close());

  drawer.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
  });

  drawer.addEventListener('click', (event) => {
    if ((event.target as HTMLElement | null)?.closest('a[href]')) {
      drawer.close();
    }
  });
}

/* ==========================================================================
   Right TOC Scroll-Spy
   ========================================================================== */
function initTocScrollSpy(): void {
  const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.study-toc-link'));
  if (tocLinks.length === 0) return;

  const linkById = new Map<string, HTMLAnchorElement>();
  const headings: HTMLElement[] = [];

  for (const link of tocLinks) {
    const hash = link.getAttribute('href');
    if (!hash || !hash.startsWith('#')) continue;
    const id = decodeURIComponent(hash.slice(1));
    const el = document.getElementById(id);
    if (el) {
      linkById.set(id, link);
      headings.push(el);
    }
  }
  if (headings.length === 0) return;

  const setActive = (id: string) => {
    tocLinks.forEach((l) => l.removeAttribute('aria-current'));
    const match = linkById.get(id);
    if (match) match.setAttribute('aria-current', 'true');
  };

  setActive(headings[0].id);

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length > 0) {
        setActive((visible[0].target as HTMLElement).id);
      }
    },
    { rootMargin: '-76px 0px -70% 0px', threshold: 0 },
  );

  headings.forEach((h) => observer.observe(h));
}

/* ==========================================================================
   Study-Scoped Instant Search (<dialog closedby="any">)
   ========================================================================== */
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightTerms(text: string, terms: string[]): string {
  if (terms.length === 0) return escapeHtml(text);
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  return escapeHtml(text).replace(pattern, '<mark>$1</mark>');
}

function buildSnippet(doc: SearchDoc, terms: string[]): string {
  const source = doc.headings || doc.excerpt;
  if (terms.length === 0) return escapeHtml(source.slice(0, 120));
  const lowerBody = doc.excerpt.toLowerCase();
  let bestPos = -1;
  for (const t of terms) {
    const idx = lowerBody.indexOf(t);
    if (idx !== -1 && (bestPos === -1 || idx < bestPos)) bestPos = idx;
  }
  if (bestPos === -1) {
    return highlightTerms(source.slice(0, 130), terms);
  }
  const start = Math.max(0, bestPos - 36);
  const slice = (start > 0 ? '…' : '') + doc.excerpt.slice(start, start + 140) + (start + 140 < doc.excerpt.length ? '…' : '');
  return highlightTerms(slice, terms);
}

function initStudySearch(): void {
  const dialog = document.getElementById('study-search-dialog') as HTMLDialogElement | null;
  const openBtn = document.getElementById('study-search-trigger');
  const closeBtn = document.getElementById('study-search-close');
  const input = document.getElementById('study-search-input') as HTMLInputElement | null;
  const resultsEl = document.getElementById('study-search-results');
  const countEl = document.getElementById('study-search-count');
  const filterBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-search-book]'));

  if (!dialog || !input || !resultsEl) return;

  let indexDocs: SearchDoc[] | null = null;
  let loading = false;
  let activeBook = 'all';
  let selectedIdx = 0;

  async function ensureIndex(): Promise<SearchDoc[]> {
    if (indexDocs) return indexDocs;
    if (loading) return [];
    loading = true;
    try {
      const resp = await fetch('/study/search-index.json');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      indexDocs = (await resp.json()) as SearchDoc[];
      return indexDocs;
    } catch {
      return [];
    } finally {
      loading = false;
    }
  }

  function renderResults(query: string): void {
    if (!resultsEl || !indexDocs) return;
    const raw = query.trim().toLowerCase();
    const terms = raw ? raw.split(/\s+/).filter(Boolean) : [];

    const scoped = activeBook === 'all' ? indexDocs : indexDocs.filter((d) => d.bookId === activeBook);

    const scored: Array<{ doc: SearchDoc; score: number }> = [];
    for (const doc of scoped) {
      if (terms.length === 0) {
        scored.push({ doc, score: 1 });
        continue;
      }
      const titleL = doc.title.toLowerCase();
      const headingsL = doc.headings.toLowerCase();
      const excerptL = doc.excerpt.toLowerCase();
      const idL = doc.id.toLowerCase();

      let score = 0;
      let matchedAll = true;
      for (const term of terms) {
        let termScore = 0;
        if (titleL.includes(term)) termScore += 14;
        if (idL.includes(term)) termScore += 6;
        if (headingsL.includes(term)) termScore += 8;
        if (excerptL.includes(term)) termScore += 3;
        if (termScore === 0) {
          matchedAll = false;
          break;
        }
        score += termScore;
      }
      if (matchedAll) {
        scored.push({ doc, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 28);
    selectedIdx = 0;

    if (countEl) {
      countEl.textContent =
        terms.length === 0
          ? `共 ${scoped.length} 篇学习文档`
          : `匹配 ${scored.length} 篇（展示前 ${top.length} 篇）`;
    }

    if (top.length === 0) {
      resultsEl.innerHTML = `<div class="study-search-empty">未找到与「${escapeHtml(query.trim())}」相关的学习文档</div>`;
      return;
    }

    resultsEl.innerHTML = top
      .map(
        ({ doc }, idx) =>
          `<a class="study-search-item${idx === 0 ? ' is-selected' : ''}" href="${doc.href}" data-search-idx="${idx}">` +
          `<div class="study-search-item-top">` +
          `<span class="study-search-item-title">${highlightTerms(doc.title, terms)}</span>` +
          `<span class="study-search-item-book">${escapeHtml(doc.bookLabel)}</span>` +
          `</div>` +
          `<div class="study-search-item-snippet">${buildSnippet(doc, terms)}</div>` +
          `</a>`,
      )
      .join('');
  }

  function updateSelection(nextIdx: number): void {
    const items = Array.from(resultsEl.querySelectorAll<HTMLAnchorElement>('.study-search-item'));
    if (items.length === 0) return;
    selectedIdx = (nextIdx + items.length) % items.length;
    items.forEach((el, idx) => el.classList.toggle('is-selected', idx === selectedIdx));
    items[selectedIdx]?.scrollIntoView({ block: 'nearest' });
  }

  async function openSearch(): Promise<void> {
    if (document.documentElement.dataset.studyUnlocked !== '1') return;
    if (dialog.open) return;
    dialog.showModal();
    input.focus();
    input.select();
    if (!indexDocs) {
      resultsEl.innerHTML = '<div class="study-search-empty">正在加载学习文档索引…</div>';
      await ensureIndex();
    }
    renderResults(input.value);
  }

  openBtn?.addEventListener('click', () => void openSearch());
  closeBtn?.addEventListener('click', () => dialog.close());

  input.addEventListener('input', () => renderResults(input.value));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateSelection(selectedIdx + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateSelection(selectedIdx - 1);
    } else if (event.key === 'Enter') {
      const current = resultsEl.querySelector<HTMLAnchorElement>('.study-search-item.is-selected');
      if (current) {
        event.preventDefault();
        window.location.href = current.href;
      }
    }
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeBook = btn.dataset.searchBook || 'all';
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderResults(input.value);
      input.focus();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (document.documentElement.dataset.studyUnlocked !== '1') return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      void openSearch();
      return;
    }
    if (
      event.key === '/' &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !dialog.open &&
      !(document.activeElement instanceof HTMLInputElement) &&
      !(document.activeElement instanceof HTMLTextAreaElement)
    ) {
      event.preventDefault();
      void openSearch();
    }
  });
}

function boot(): void {
  initThemeControls();
  initDialogClosedByFallback();
  initMermaidActions();
  initSourceRefCopy();
  initMobileDrawer();
  initTocScrollSpy();
  initStudySearch();
  initPasscodeGate();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
