import fs from 'node:fs';
import path from 'node:path';

const STUDY_ROOT = path.resolve(process.cwd(), 'study');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isInsideDir(targetPath, rootDir) {
  const rel = path.relative(rootDir, targetPath);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/**
 * Convert a study-relative markdown path (e.g. "aiwp-backend-gemini/BACKEND_ARCHITECTURE.md")
 * to its canonical /study/.../ URL path.
 */
export function relPathToStudyHref(relPath) {
  const normalized = relPath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\.md$/i, '')
    .toLowerCase();
  const encoded = normalized
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `/study/${encoded}/`;
}

function getFilePath(vfile) {
  const raw = vfile?.path || vfile?.history?.[0];
  if (!raw) return null;
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
}

function normalizeRepoDisplayPath(rawTarget, rawHash) {
  let cleaned = rawTarget.replace(/\\/g, '/').replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
  cleaned = cleaned.replace(/^autonomous-ai-work-platform\//, '');
  if (cleaned === 'BACKEND_ARCHITECTURE.md') {
    cleaned = 'docs/architecture/BACKEND_ARCHITECTURE.md';
  }
  return rawHash ? `${cleaned}#${rawHash}` : cleaned;
}

function sanitizeMermaidSource(source) {
  if (/^\s*(flowchart|graph)\b/.test(source)) {
    return source.replace(/(-->|-\.->|==>)\|([^|\n]+)\|/g, (match, arrow, label) => {
      const trimmed = label.trim();
      if (trimmed.startsWith('"') && trimmed.endsWith('"')) return match;
      if (/[()[\]{}"<>]/.test(trimmed)) {
        return `${arrow}|"${trimmed.replace(/"/g, '&quot;')}"|`;
      }
      return match;
    });
  }
  return source;
}

/**
 * Fix CommonMark flanking-delimiter misses around CJK punctuation
 * (e.g. `遵守**“扩展优先”**原则` or `**晋升（`code`）**`) without modifying source .md files.
 */
function repairCjkBoldInChildren(children) {
  // Pass 1: inline **...** inside a single text node
  for (let i = 0; i < children.length; i++) {
    const node = children[i];
    if (!node || node.type !== 'text' || !node.value.includes('**')) continue;

    const regex = /\*\*([^\n*]+?)\*\*/g;
    let lastIdx = 0;
    let match;
    const replacement = [];

    while ((match = regex.exec(node.value)) !== null) {
      if (match.index > lastIdx) {
        replacement.push({ type: 'text', value: node.value.slice(lastIdx, match.index) });
      }
      replacement.push({
        type: 'strong',
        children: [{ type: 'text', value: match[1] }],
      });
      lastIdx = match.index + match[0].length;
    }

    if (replacement.length > 0) {
      if (lastIdx < node.value.length) {
        replacement.push({ type: 'text', value: node.value.slice(lastIdx) });
      }
      children.splice(i, 1, ...replacement);
      i += replacement.length - 1;
    }
  }

  // Pass 2: ** spanning across inline siblings (e.g. text "**晋升（" + inlineCode + text "）**")
  for (let i = 0; i < children.length; i++) {
    const openNode = children[i];
    if (!openNode || openNode.type !== 'text') continue;
    const openPos = openNode.value.lastIndexOf('**');
    if (openPos === -1) continue;

    let closeIdx = -1;
    let closePos = -1;
    for (let j = i + 1; j < children.length; j++) {
      const cand = children[j];
      if (cand?.type === 'text') {
        const pos = cand.value.indexOf('**');
        if (pos !== -1) {
          closeIdx = j;
          closePos = pos;
          break;
        }
      }
    }
    if (closeIdx === -1) continue;

    const beforeText = openNode.value.slice(0, openPos);
    const openInner = openNode.value.slice(openPos + 2);
    const closeNode = children[closeIdx];
    const closeInner = closeNode.value.slice(0, closePos);
    const afterText = closeNode.value.slice(closePos + 2);

    const strongChildren = [];
    if (openInner) strongChildren.push({ type: 'text', value: openInner });
    for (let k = i + 1; k < closeIdx; k++) {
      strongChildren.push(children[k]);
    }
    if (closeInner) strongChildren.push({ type: 'text', value: closeInner });

    const replacement = [];
    if (beforeText) replacement.push({ type: 'text', value: beforeText });
    replacement.push({ type: 'strong', children: strongChildren });
    if (afterText) replacement.push({ type: 'text', value: afterText });

    children.splice(i, closeIdx - i + 1, ...replacement);
    i += replacement.length - 1;
  }
}

/**
 * Remark plugin scoped strictly to files under `<repo>/study/`:
 * 1. Strips the first top-level H1 (rendered in the page hero header instead).
 * 2. Converts ```mermaid code fences into interactive diagram containers before Expressive Code runs.
 * 3. Rewrites internal .md links (including 18 cross-book links from aiwp-interview -> aiwp-backend-gemini).
 * 4. Converts escaping local-repo source links (../../../backend/...) into copyable source reference buttons.
 */
export function remarkStudyTransform() {
  return (tree, vfile) => {
    const filePath = getFilePath(vfile);
    if (!filePath || !isInsideDir(filePath, STUDY_ROOT)) {
      return;
    }

    let strippedFirstH1 = false;

    function visit(node) {
      if (!node || !Array.isArray(node.children)) return;

      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (!child) continue;

        // 1. Strip the first top-level H1 so page header doesn't duplicate it
        if (!strippedFirstH1 && node === tree && child.type === 'heading' && child.depth === 1) {
          strippedFirstH1 = true;
          node.children.splice(i, 1);
          i--;
          continue;
        }

        // 2. Transform ```mermaid fenced code blocks before Expressive Code
        if (child.type === 'code' && typeof child.lang === 'string' && child.lang.trim().toLowerCase() === 'mermaid') {
          const source = sanitizeMermaidSource(child.value || '');
          const escaped = escapeHtml(source);
          node.children[i] = {
            type: 'html',
            value:
              `<div class="study-mermaid" data-mermaid-block>` +
              `<div class="study-mermaid-bar">` +
              `<span class="study-mermaid-label">Mermaid 架构图</span>` +
              `<div class="study-mermaid-actions">` +
              `<button type="button" class="study-mermaid-btn" data-mermaid-zoom title="全屏放大查看">放大</button>` +
              `<button type="button" class="study-mermaid-btn" data-mermaid-copy title="复制 Mermaid 源码">复制源码</button>` +
              `</div>` +
              `</div>` +
              `<div class="study-mermaid-viewport">` +
              `<pre class="mermaid">${escaped}</pre>` +
              `</div>` +
              `</div>`,
          };
          continue;
        }

        // 3. Rewrite links inside study docs
        if (child.type === 'link' && typeof child.url === 'string') {
          const rawUrl = child.url.trim();
          if (
            rawUrl &&
            !rawUrl.startsWith('#') &&
            !rawUrl.startsWith('http://') &&
            !rawUrl.startsWith('https://') &&
            !rawUrl.startsWith('mailto:') &&
            !rawUrl.startsWith('/')
          ) {
            const hashIdx = rawUrl.indexOf('#');
            const rawTarget = hashIdx >= 0 ? rawUrl.slice(0, hashIdx) : rawUrl;
            const rawHash = hashIdx >= 0 ? rawUrl.slice(hashIdx + 1) : '';
            let decodedTarget = rawTarget;
            try {
              decodedTarget = decodeURIComponent(rawTarget);
            } catch {
              decodedTarget = rawTarget;
            }

            const resolved = path.resolve(path.dirname(filePath), decodedTarget);

            // Case A: Valid markdown file inside study/
            if (isInsideDir(resolved, STUDY_ROOT) && resolved.toLowerCase().endsWith('.md') && fs.existsSync(resolved)) {
              const rel = path.relative(STUDY_ROOT, resolved);
              child.url = relPathToStudyHref(rel) + (rawHash ? `#${rawHash}` : '');
            } else {
              // Case B: Cross-book reference from aiwp-interview -> aiwp-backend-gemini
              const crossBookMatch = decodedTarget.match(
                /(?:^|\/)autonomous-ai-work-platform\/docs\/architecture\/aiwp-backend\/(.+\.md)$/i,
              );
              const crossTarget = crossBookMatch
                ? path.join(STUDY_ROOT, 'aiwp-backend-gemini', crossBookMatch[1])
                : null;

              if (crossTarget && isInsideDir(crossTarget, STUDY_ROOT) && fs.existsSync(crossTarget)) {
                const rel = path.relative(STUDY_ROOT, crossTarget);
                child.url = relPathToStudyHref(rel) + (rawHash ? `#${rawHash}` : '');
              } else {
                // Case C: Local source repo reference -> interactive copyable badge (no 404 dead link)
                const displayPath = normalizeRepoDisplayPath(decodedTarget, rawHash);
                child.type = 'studySrcRef';
                delete child.url;
                child.data = {
                  ...(child.data || {}),
                  hName: 'button',
                  hProperties: {
                    type: 'button',
                    className: ['study-src-ref'],
                    'data-copy-path': displayPath,
                    title: `点击复制源码路径：${displayPath}`,
                  },
                };
              }
            }
          }
        }

        visit(child);
      }

      if (
        node.type === 'paragraph' ||
        node.type === 'heading' ||
        node.type === 'tableCell' ||
        node.type === 'blockquote' ||
        node.type === 'listItem'
      ) {
        repairCjkBoldInChildren(node.children);
      }
    }

    visit(tree);
  };
}

/**
 * Rehype plugin scoped strictly to files under `<repo>/study/`:
 * 1. Wraps markdown <table> elements in a keyboard-scrollable accessible container.
 * 2. Adds rel="noopener noreferrer" target="_blank" to external http(s) links.
 */
export function rehypeStudyEnhance() {
  return (tree, vfile) => {
    const filePath = getFilePath(vfile);
    if (!filePath || !isInsideDir(filePath, STUDY_ROOT)) {
      return;
    }

    function walk(node) {
      if (!node || !Array.isArray(node.children)) return;

      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (!child || child.type !== 'element') continue;

        if (child.tagName === 'table') {
          walk(child);
          node.children[i] = {
            type: 'element',
            tagName: 'div',
            properties: {
              className: ['study-table-wrap'],
              tabIndex: 0,
              role: 'region',
              'aria-label': '数据表格',
            },
            children: [child],
          };
          continue;
        }

        if (child.tagName === 'button' && child.properties?.href !== undefined) {
          delete child.properties.href;
        }

        if (child.tagName === 'a' && typeof child.properties?.href === 'string') {
          const href = child.properties.href;
          if (href.startsWith('http://') || href.startsWith('https://')) {
            child.properties.target = '_blank';
            child.properties.rel = 'noopener noreferrer';
          }
        }

        walk(child);
      }
    }

    walk(tree);
  };
}
