/**
 * Configuration & metadata for the unlisted /study knowledge base.
 * Note: Only the salted SHA-256 digest of the access passcode is stored here.
 */

export const STUDY_AUTH_STORAGE_KEY = 'ia_study_auth_v1';
export const STUDY_AUTH_SALT = 'integerai-study-v1:';
// Salted SHA-256 digest for the configured study access passcode
export const STUDY_AUTH_HASH = '15af37f86b2406b106188c448d087ce8b94cec5ffc749c0d9eb537b1b94dafcf';

export interface StudyBookMeta {
  id: string;
  badge: string;
  title: string;
  shortTitle: string;
  description: string;
  audience: string;
  order: number;
  entryFile?: string;
}

export const STUDY_BOOKS_META: Record<string, StudyBookMeta> = {
  'aiwp-interview': {
    id: 'aiwp-interview',
    badge: '01 · INTERVIEW',
    title: 'AIWP 后端 V1–V4 面试实战总纲',
    shortTitle: '面试实战总纲',
    description: '按 V1 → V1.5 → V2 → V3 → V4 产品演进线拆解核心架构、白板总图、源码量化速记与 24 道连环深挖追问。',
    audience: '面试备战 · 全局架构速览',
    order: 1,
    entryFile: '00-overview-and-pitch',
  },
  'aiwp-backend-gemini': {
    id: 'aiwp-backend-gemini',
    badge: '02 · BACKEND (GEMINI)',
    title: 'AIWP 后端技术架构指南（Gemini 版）',
    shortTitle: '后端架构 (Gemini)',
    description: '面向 Java / Spring Boot 工程师的系统化后端源码指南：Harness 内核、Runtime、Gateway、10 大企业模块与实战断点。',
    audience: '后端精读 · 系统架构',
    order: 2,
    entryFile: 'backend_architecture',
  },
  'backend-gpt': {
    id: 'backend-gpt',
    badge: '03 · BACKEND (GPT)',
    title: 'AIWP 后端源码阅读指南（GPT 版）',
    shortTitle: '后端源码 (GPT)',
    description: '按执行链路、模块边界与 7 大端到端案例编排的后端源码字典，含完整接口、数据结构与测试入口速查。',
    audience: '后端查阅 · 源码证据索引',
    order: 3,
    entryFile: 'backend_architecture',
  },
  'frontend-gpt': {
    id: 'frontend-gpt',
    badge: '04 · FRONTEND (GPT)',
    title: 'AIWP 前端源码阅读指南（GPT 版）',
    shortTitle: '前端源码 (GPT)',
    description: '基于 Next.js 16 + React 19 + LangGraph SDK 的全量前端架构手册：首屏、流式渲染、23 个业务模块与 8 条实战链路。',
    audience: '前端查阅 · 交互与状态流',
    order: 4,
    entryFile: 'frontend_architecture',
  },
};

export interface StudySectionMeta {
  key: string;
  label: string;
  order: number;
}

export const STUDY_SECTIONS_META: Record<string, StudySectionMeta> = {
  _root: { key: '_root', label: '总纲与主文档', order: 0 },
  core: { key: 'core', label: '核心底座 · Core', order: 1 },
  modules: { key: 'modules', label: '业务模块 · Modules', order: 2 },
  walkthroughs: { key: 'walkthroughs', label: '实战跟读 · Walkthroughs', order: 3 },
  appendices: { key: 'appendices', label: '参考附录 · Appendices', order: 4 },
};

export function getBookMeta(bookId: string): StudyBookMeta {
  const existing = STUDY_BOOKS_META[bookId];
  if (existing) return existing;
  return {
    id: bookId,
    badge: bookId.toUpperCase(),
    title: bookId,
    shortTitle: bookId,
    description: `${bookId} 目录下的学习文档。`,
    audience: '学习资料',
    order: 99,
  };
}

export function getSectionMeta(sectionKey: string): StudySectionMeta {
  const existing = STUDY_SECTIONS_META[sectionKey];
  if (existing) return existing;
  return {
    key: sectionKey,
    label: sectionKey,
    order: 50,
  };
}

export function studyIdToHref(id: string): string {
  const normalized = id.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').toLowerCase();
  const encoded = normalized
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `/study/${encoded}/`;
}
