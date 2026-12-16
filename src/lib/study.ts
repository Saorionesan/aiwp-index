import { getCollection, type CollectionEntry } from 'astro:content';
import {
  getBookMeta,
  getSectionMeta,
  studyIdToHref,
  type StudyBookMeta,
} from './study-config';

export interface StudyDocItem {
  id: string;
  href: string;
  bookId: string;
  sectionKey: string;
  fileStem: string;
  title: string;
  shortTitle: string;
  summary: string;
  wordCount: number;
  readingMinutes: number;
  mermaidCount: number;
  headingsText: string;
  plainExcerpt: string;
  entry: CollectionEntry<'study'>;
}

export interface StudySectionGroup {
  key: string;
  label: string;
  order: number;
  items: StudyDocItem[];
}

export interface StudyBookTree {
  meta: StudyBookMeta;
  entryHref: string;
  docCount: number;
  totalMinutes: number;
  sections: StudySectionGroup[];
  flatDocs: StudyDocItem[];
}

export interface StudyIndexData {
  books: StudyBookTree[];
  allDocs: StudyDocItem[];
  byId: Map<string, StudyDocItem>;
  totalDocs: number;
  totalMermaid: number;
}

function extractH1(markdown: string, fallback: string): string {
  const match = markdown.match(/^#\s+(.+)$/m);
  if (!match) return fallback;
  return match[1]
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
}

function extractSummary(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const picked: string[] = [];
  let inCode = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode || !line) continue;
    if (line.startsWith('#') || line.startsWith('|') || line.startsWith('---') || line.startsWith('<a ')) {
      continue;
    }
    const clean = line
      .replace(/^>\s*/, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (clean.length >= 16) {
      picked.push(clean);
      if (picked.join(' ').length >= 110) break;
    }
  }

  const joined = picked.join(' ');
  return joined.length > 130 ? `${joined.slice(0, 128)}…` : joined;
}

function extractHeadingsText(markdown: string): string {
  const headings: string[] = [];
  let inCode = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const m = line.match(/^#{2,3}\s+(.+)$/);
    if (m) {
      headings.push(
        m[1]
          .replace(/`([^`]+)`/g, '$1')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/\*\*([^*]+)\*\*/g, '$1')
          .trim(),
      );
    }
  }
  return headings.join(' · ');
}

function extractSearchableExcerpt(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`|_~]/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1400);
}

function countReadableWords(markdown: string): number {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const cjk = (withoutCode.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (withoutCode.match(/[a-zA-Z0-9_]+/g) || []).length;
  return cjk + latin;
}

function makeShortSidebarTitle(fullTitle: string, fileStem: string): string {
  // Keep readable sidebar labels concise while preserving numbers/key identifiers
  let title = fullTitle.trim();
  title = title
    .replace(/^核心专题[一二三四五六七八九十]+：/, '')
    .replace(/^业务模块\s*\d+：/, (m) => `${m.match(/\d+/)?.[0] ?? ''} · `)
    .replace(/^实战案例[一二三四五六七八九十至与]+：/, '')
    .replace(/^AIWP 后端 V1–V4 功能架构与面试实战总纲$/, '00 · 总纲与白板架构');

  const numPrefix = fileStem.match(/^(\d+(?:\.\d+)?)-/);
  if (numPrefix && !title.startsWith(numPrefix[1]) && !title.startsWith('V')) {
    title = `${numPrefix[1]} · ${title}`;
  }
  return title;
}

let cachedPromise: Promise<StudyIndexData> | null = null;

export async function getStudyIndex(): Promise<StudyIndexData> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const entries = await getCollection('study');
    const docs: StudyDocItem[] = entries.map((entry) => {
      const id = entry.id.replace(/\\/g, '/').toLowerCase();
      const parts = id.split('/');
      const bookId = parts[0] || 'general';
      const sectionKey = parts.length >= 3 ? parts[1] : '_root';
      const fileStem = parts[parts.length - 1] || id;
      const rawBody = entry.body || '';
      const title = entry.data.title || extractH1(rawBody, fileStem);
      const wordCount = countReadableWords(rawBody);
      const readingMinutes = Math.max(1, Math.round(wordCount / 380));
      const mermaidCount = (rawBody.match(/^```mermaid\b/gm) || []).length;

      return {
        id,
        href: studyIdToHref(id),
        bookId,
        sectionKey,
        fileStem,
        title,
        shortTitle: makeShortSidebarTitle(title, fileStem),
        summary: entry.data.description || extractSummary(rawBody),
        wordCount,
        readingMinutes,
        mermaidCount,
        headingsText: extractHeadingsText(rawBody),
        plainExcerpt: extractSearchableExcerpt(rawBody),
        entry,
      };
    });

    const bookMap = new Map<string, StudyDocItem[]>();
    for (const doc of docs) {
      const list = bookMap.get(doc.bookId) || [];
      list.push(doc);
      bookMap.set(doc.bookId, list);
    }

    const books: StudyBookTree[] = Array.from(bookMap.entries())
      .map(([bookId, bookDocs]) => {
        const meta = getBookMeta(bookId);
        const sectionMap = new Map<string, StudyDocItem[]>();
        for (const doc of bookDocs) {
          const list = sectionMap.get(doc.sectionKey) || [];
          list.push(doc);
          sectionMap.set(doc.sectionKey, list);
        }

        const sections: StudySectionGroup[] = Array.from(sectionMap.entries())
          .map(([sectionKey, items]) => {
            const sMeta = getSectionMeta(sectionKey);
            const sortedItems = [...items].sort((a, b) => {
              if (meta.entryFile) {
                if (a.fileStem === meta.entryFile) return -1;
                if (b.fileStem === meta.entryFile) return 1;
              }
              return a.id.localeCompare(b.id, 'en', { numeric: true });
            });
            return {
              key: sectionKey,
              label: sMeta.label,
              order: sMeta.order,
              items: sortedItems,
            };
          })
          .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key));

        const flatDocs = sections.flatMap((s) => s.items);
        const entryDoc =
          flatDocs.find((d) => d.fileStem === meta.entryFile) || flatDocs[0];

        return {
          meta,
          entryHref: entryDoc ? entryDoc.href : '/study/',
          docCount: flatDocs.length,
          totalMinutes: flatDocs.reduce((acc, d) => acc + d.readingMinutes, 0),
          sections,
          flatDocs,
        };
      })
      .sort((a, b) => a.meta.order - b.meta.order || a.meta.id.localeCompare(b.meta.id));

    const allDocs = books.flatMap((b) => b.flatDocs);
    const byId = new Map(allDocs.map((d) => [d.id, d]));
    const totalMermaid = allDocs.reduce((acc, d) => acc + d.mermaidCount, 0);

    return {
      books,
      allDocs,
      byId,
      totalDocs: allDocs.length,
      totalMermaid,
    };
  })();

  return cachedPromise;
}

export function getBookNeighbors(
  book: StudyBookTree,
  docId: string,
): { prev: StudyDocItem | null; next: StudyDocItem | null } {
  const idx = book.flatDocs.findIndex((d) => d.id === docId);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? book.flatDocs[idx - 1] : null,
    next: idx < book.flatDocs.length - 1 ? book.flatDocs[idx + 1] : null,
  };
}
