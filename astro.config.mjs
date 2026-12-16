import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import { remarkStudyTransform, rehypeStudyEnhance } from './src/lib/remark-study-transform.mjs';

export default defineConfig({
  site: 'https://integer-ai.top',
  base: '/',
  trailingSlash: 'ignore',
  markdown: {
    remarkPlugins: [remarkStudyTransform],
    rehypePlugins: [rehypeStudyEnhance],
  },
  integrations: [
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith('/study'),
    }),
    starlight({
      title: 'IntegerAI 文档中心',
      description: 'IntegerAI（AIWP）企业级 AI 业务平台使用文档、管理员手册与私有化部署指南',
      defaultLocale: 'root',
      locales: {
        root: {
          label: '简体中文',
          lang: 'zh-CN',
        },
        // 预留未来英文文档结构：启用后在 src/content/docs/en/docs/ 维护英文版即可，不影响现有中文 URL
        // en: {
        //   label: 'English',
        //   lang: 'en',
        // },
      },
      logo: {
        light: './src/assets/integerai-light.svg',
        dark: './src/assets/integerai-dark.svg',
        alt: 'IntegerAI',
      },
      favicon: '/assets/integerai.svg',
      components: {
        ThemeSelect: './src/components/ThemeSelect.astro',
        SocialIcons: './src/components/SocialIcons.astro',
      },
      customCss: ['./src/styles/starlight-theme.css'],
      head: [
        {
          tag: 'meta',
          attrs: {
            name: 'theme-color',
            content: '#0B0C10',
          },
        },
      ],
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 3,
      },
      pagination: true,
      lastUpdated: false,
      sidebar: [
        { label: '文档总览', slug: 'docs' },
        {
          label: '01 · 快速开始',
          autogenerate: { directory: 'docs/getting-started' },
        },
        {
          label: '02 · 员工工作台',
          autogenerate: { directory: 'docs/workspace' },
        },
        {
          label: '03 · 数据分析',
          autogenerate: { directory: 'docs/data-analysis' },
        },
        {
          label: '04 · 业务系统连接中心',
          autogenerate: { directory: 'docs/business-systems' },
        },
        {
          label: '05 · 智能组织空间 /org',
          autogenerate: { directory: 'docs/org-space' },
        },
        {
          label: '06 · 平台管理与私有部署',
          autogenerate: { directory: 'docs/admin-and-deploy' },
        },
        {
          label: '07 · 实测场景手册与 FAQ',
          autogenerate: { directory: 'docs/playbooks' },
        },
      ],
    }),
  ],
});
