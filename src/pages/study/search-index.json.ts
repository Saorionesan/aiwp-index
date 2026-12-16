import type { APIRoute } from 'astro';
import { getStudyIndex } from '../../lib/study';
import { getBookMeta, getSectionMeta } from '../../lib/study-config';

export const prerender = true;

export const GET: APIRoute = async () => {
  const index = await getStudyIndex();

  const payload = index.allDocs.map((doc) => ({
    id: doc.id,
    href: doc.href,
    bookId: doc.bookId,
    bookLabel: getBookMeta(doc.bookId).shortTitle,
    sectionLabel: getSectionMeta(doc.sectionKey).label,
    title: doc.title,
    headings: doc.headingsText,
    excerpt: doc.plainExcerpt,
  }));

  return new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
};
