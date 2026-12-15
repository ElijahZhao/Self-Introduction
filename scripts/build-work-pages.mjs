#!/usr/bin/env node
/**
 * Build static, JS-free detail pages for every project in six languages:
 *
 *   dist/work/<slug>.html          (Chinese, with English + Spanish summary)
 *   dist/work/en/<slug>.html       (English)
 *   dist/work/es/<slug>.html       (Spanish)
 *   dist/work/de/<slug>.html       (German)
 *   dist/work/fr/<slug>.html       (French)
 *   dist/work/ar/<slug>.html       (Arabic, right-to-left)
 *
 * Why this exists: the stage is a canvas app, so a crawler (or a link preview,
 * or someone with JS off) sees no project content at all. These pages are plain
 * HTML, shareable on their own, and linked from the in-app project cards.
 *
 * The same run regenerates dist/sitemap.xml so the pages are discoverable.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadProjects, validateContent } from './content.mjs';

const SITE = 'https://elijahzhao.github.io/Self-Introduction';
const OUT = join('dist', 'work');

const problems = validateContent(loadProjects());
if (problems.length > 0) {
  console.error('projects.json invalid, refusing to generate pages:');
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}

const { projects, updatedAt } = loadProjects();

const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const clip = (value, max = 160) => {
  const text = String(value).replace(/\s+/g, ' ').trim();
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
};

const LOCALES = {
  zh: {
    key: 'zh',
    dir: '',
    htmlLang: 'zh-CN',
    ogLocale: 'zh_CN',
    label: '中文',
    aria: '语言版本',
    kicker: '作品档案 · Elijah Zhao',
    back: '← 返回 3D 展台',
    backHref: '../',
    favicon: '../favicon.svg',
    intro: '项目简介',
    tech: '技术栈',
    highlights: '关键结果',
    papers: '预印本',
    liveDemo: '在线 Demo',
    researchDemo: '研究 Demo',
    source: '源码仓库',
    preprint: '预印本',
    enSummary: 'English summary',
    esSummary: 'Resumen en español',
    footer: '本页是静态摘要，完整交互体验请返回',
    footerStage: '3D 星轨展台',
    updated: '更新于',
    name: (p) => p.name,
    tagline: (p) => p.tagline,
    desc: (p) => p.desc,
    techList: (p) => p.tech,
    highlightsList: (p) => p.highlights,
    alternateName: (p) => p.nameEn,
    summary: (p) => p.descEn || p.desc,
    summaryList: (p) => p.highlightsEn || [],
  },
  en: {
    key: 'en',
    dir: 'en',
    htmlLang: 'en',
    ogLocale: 'en_US',
    label: 'English',
    aria: 'Languages',
    kicker: 'Work archive · Elijah Zhao',
    back: '← Back to the 3D portfolio',
    backHref: '../../?lang=en',
    favicon: '../../favicon.svg',
    intro: 'Overview',
    tech: 'Tech stack',
    highlights: 'Key results',
    papers: 'Preprints',
    liveDemo: 'Live demo',
    researchDemo: 'Research demo',
    source: 'Source code',
    preprint: 'Preprint',
    enSummary: 'English summary',
    esSummary: 'Resumen en español',
    footer: 'This page is a static summary. Return to the',
    footerStage: '3D orbital portfolio',
    updated: 'Updated',
    name: (p) => p.nameEn || p.name,
    tagline: (p) => p.taglineEn || p.tagline,
    desc: (p) => p.descEn || p.desc,
    techList: (p) => p.techEn || p.tech,
    highlightsList: (p) => p.highlightsEn || p.highlights,
    alternateName: (p) => p.name,
    summary: (p) => p.descEs || p.desc,
    summaryList: (p) => p.highlightsEs || p.highlights,
  },
  es: {
    key: 'es',
    dir: 'es',
    htmlLang: 'es',
    ogLocale: 'es_ES',
    label: 'Español',
    aria: 'Idiomas',
    kicker: 'Archivo de proyectos · Elijah Zhao',
    back: '← Volver al portafolio 3D',
    backHref: '../../?lang=es',
    favicon: '../../favicon.svg',
    intro: 'Resumen',
    tech: 'Stack tecnológico',
    highlights: 'Resultados clave',
    papers: 'Preprints',
    liveDemo: 'Demo en vivo',
    researchDemo: 'Demo de investigación',
    source: 'Código fuente',
    preprint: 'Preprint',
    enSummary: 'English summary',
    esSummary: 'Resumen en español',
    footer: 'Esta página es un resumen estático. Vuelve al',
    footerStage: 'portafolio orbital 3D',
    updated: 'Actualizado',
    name: (p) => p.nameEs || p.nameEn || p.name,
    tagline: (p) => p.taglineEs || p.taglineEn || p.tagline,
    desc: (p) => p.descEs || p.descEn || p.desc,
    techList: (p) => p.techEs || p.techEn || p.tech,
    highlightsList: (p) => p.highlightsEs || p.highlightsEn || p.highlights,
    alternateName: (p) => p.nameEn || p.name,
    summary: (p) => p.descEn || p.desc,
    summaryList: (p) => p.highlightsEn || [],
  },
  de: {
    key: 'de',
    dir: 'de',
    htmlLang: 'de',
    ogLocale: 'de_DE',
    label: 'Deutsch',
    aria: 'Sprachen',
    kicker: 'Werkarchiv · Elijah Zhao',
    back: '← Zurück zum 3D-Portfolio',
    backHref: '../../?lang=de',
    favicon: '../../favicon.svg',
    intro: 'Überblick',
    tech: 'Tech-Stack',
    highlights: 'Kernergebnisse',
    papers: 'Preprints',
    liveDemo: 'Live-Demo',
    researchDemo: 'Forschungs-Demo',
    source: 'Quellcode',
    preprint: 'Preprint',
    enSummary: 'English summary',
    esSummary: 'Resumen en español',
    footer: 'Diese Seite ist eine statische Zusammenfassung. Zurück zum',
    footerStage: '3D-Orbit-Portfolio',
    updated: 'Aktualisiert',
    name: (p) => p.nameDe || p.nameEn || p.name,
    tagline: (p) => p.taglineDe || p.taglineEn || p.tagline,
    desc: (p) => p.descDe || p.descEn || p.desc,
    techList: (p) => p.techDe || p.techEn || p.tech,
    highlightsList: (p) => p.highlightsDe || p.highlightsEn || p.highlights,
    alternateName: (p) => p.nameEn || p.name,
    summary: (p) => p.descEn || p.desc,
    summaryList: (p) => p.highlightsEn || [],
  },
  fr: {
    key: 'fr',
    dir: 'fr',
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    label: 'Français',
    aria: 'Langues',
    kicker: 'Archive des projets · Elijah Zhao',
    back: '← Retour au portfolio 3D',
    backHref: '../../?lang=fr',
    favicon: '../../favicon.svg',
    intro: 'Aperçu',
    tech: 'Stack technique',
    highlights: 'Résultats clés',
    papers: 'Preprints',
    liveDemo: 'Démo en ligne',
    researchDemo: 'Démo de recherche',
    source: 'Code source',
    preprint: 'Preprint',
    enSummary: 'English summary',
    esSummary: 'Resumen en español',
    footer: 'Cette page est un résumé statique. Retour au',
    footerStage: 'portfolio orbital 3D',
    updated: 'Mis à jour',
    name: (p) => p.nameFr || p.nameEn || p.name,
    tagline: (p) => p.taglineFr || p.taglineEn || p.tagline,
    desc: (p) => p.descFr || p.descEn || p.desc,
    techList: (p) => p.techFr || p.techEn || p.tech,
    highlightsList: (p) => p.highlightsFr || p.highlightsEn || p.highlights,
    alternateName: (p) => p.nameEn || p.name,
    summary: (p) => p.descEn || p.desc,
    summaryList: (p) => p.highlightsEn || [],
  },
  ar: {
    key: 'ar',
    dir: 'ar',
    htmlLang: 'ar',
    rtl: true,
    ogLocale: 'ar_AR',
    label: 'العربية',
    aria: 'اللغات',
    kicker: 'أرشيف الأعمال · Elijah Zhao',
    back: '→ العودة إلى المعرض ثلاثي الأبعاد',
    backHref: '../../?lang=ar',
    favicon: '../../favicon.svg',
    intro: 'نظرة عامة',
    tech: 'التقنيات',
    highlights: 'النتائج الرئيسية',
    papers: 'المسودات البحثية',
    liveDemo: 'عرض حي',
    researchDemo: 'عرض بحثي',
    source: 'الشيفرة المصدرية',
    preprint: 'مسودة بحثية',
    enSummary: 'English summary',
    esSummary: 'Resumen en español',
    footer: 'هذه الصفحة ملخص ثابت. عُد إلى',
    footerStage: 'المعرض المداري ثلاثي الأبعاد',
    updated: 'آخر تحديث',
    name: (p) => p.nameAr || p.nameEn || p.name,
    tagline: (p) => p.taglineAr || p.taglineEn || p.tagline,
    desc: (p) => p.descAr || p.descEn || p.desc,
    techList: (p) => p.techAr || p.techEn || p.tech,
    highlightsList: (p) => p.highlightsAr || p.highlightsEn || p.highlights,
    alternateName: (p) => p.nameEn || p.name,
    summary: (p) => p.descEn || p.desc,
    summaryList: (p) => p.highlightsEn || [],
  },
};

const PAGE_LOCALES = Object.values(LOCALES);

const pagePath = (locale, slug) =>
  locale.dir ? `/work/${locale.dir}/${slug}.html` : `/work/${slug}.html`;

const pageHref = (current, target, slug) => {
  if (target.key === current.key) return `${slug}.html`;
  if (target.dir === '') return current.dir ? `../${slug}.html` : `${slug}.html`;
  return current.dir ? `../${target.dir}/${slug}.html` : `${target.dir}/${slug}.html`;
};

const page = (project, locale) => {
  const localized = {
    name: locale.name(project),
    tagline: locale.tagline(project),
    desc: locale.desc(project),
    tech: locale.techList(project),
    highlights: locale.highlightsList(project),
  };
  const title = `${localized.name} · ${localized.tagline} — Elijah Zhao`;
  const description = clip(localized.desc);
  const accent = project.accent || '#5ba8ff';
  const chips = localized.tech.map((item) => `<li>${escape(item)}</li>`).join('');
  const highlights = localized.highlights.map((item) => `<li>${escape(item)}</li>`).join('');
  const enHighlights = (project.highlightsEn || [])
    .map((item) => `<li>${escape(item)}</li>`)
    .join('');
  const esHighlights = (project.highlightsEs || [])
    .map((item) => `<li>${escape(item)}</li>`)
    .join('');
  const demo = project.demoUrl
    ? `<a class="btn" href="${escape(project.demoUrl)}" target="_blank" rel="noopener noreferrer">${locale.liveDemo}</a>`
    : '';
  const demo2 = project.demoUrl2
    ? `<a class="btn ghost" href="${escape(project.demoUrl2)}" target="_blank" rel="noopener noreferrer">${locale.researchDemo}</a>`
    : '';
  const repo = `<a class="btn ghost" href="${escape(project.repoUrl)}" target="_blank" rel="noopener noreferrer">${locale.source}</a>`;
  const papers = (project.papers || [])
    .map(
      (paper, pi) =>
        `<a class="btn ghost" href="${escape(paper.url)}" target="_blank" rel="noopener noreferrer">${locale.preprint}${project.papers.length > 1 ? ` ${pi + 1}` : ''}</a>`
    )
    .join('');
  const papersSection =
    project.papers && project.papers.length > 0
      ? `<h2>${locale.papers}</h2>
  <ul class="papers">${project.papers
    .map(
      (paper) =>
        `<li><a href="${escape(paper.url)}" target="_blank" rel="noopener noreferrer">${escape(paper.title)}</a></li>`
    )
    .join('')}</ul>`
      : '';

  const canonical = `${SITE}${pagePath(locale, project.slug)}`;
  const alternateLinks = PAGE_LOCALES.map(
    (alt) =>
      `<link rel="alternate" hreflang="${alt.key === 'zh' ? 'zh-CN' : alt.key}" href="${SITE}${pagePath(alt, project.slug)}" />`
  ).join('\n  ');
  const altLocaleLinks = PAGE_LOCALES.filter((alt) => alt.key !== locale.key)
    .map((alt) => `<meta property="og:locale:alternate" content="${alt.ogLocale}" />`)
    .join('\n  ');
  const languageNav = PAGE_LOCALES.map(
    (alt) => `<a href="${pageHref(locale, alt, project.slug)}"${alt.key === locale.key ? ' aria-current="page"' : ''}>${alt.label}</a>`
  ).join('');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: localized.name,
    alternateName: locale.alternateName(project),
    description: localized.desc,
    url: canonical,
    inLanguage: locale.htmlLang,
    keywords: localized.tech.join(', '),
    codeRepository: project.repoUrl,
    ...(project.papers && project.papers.length > 0
      ? { citation: project.papers.map((paper) => paper.url) }
      : {}),
    author: {
      '@type': 'Person',
      name: 'Elijah Zhao',
      url: SITE,
      sameAs: ['https://github.com/ElijahZhao', 'https://github.com/Elijah-Lin-Dancer'],
    },
    dateModified: updatedAt,
  };

  const enSummaryBlock = `<section class="en" lang="en">
    <h2>${locale.enSummary}</h2>
    <p>${escape(project.descEn || project.desc)}</p>
    ${enHighlights ? `<ul class="facts" style="margin-top:14px">${enHighlights}</ul>` : ''}
  </section>`;
  const esSummaryBlock = `<section class="en" lang="es">
    <h2>${locale.esSummary}</h2>
    <p>${escape(project.descEs || project.descEn || project.desc)}</p>
    ${esHighlights ? `<ul class="facts" style="margin-top:14px">${esHighlights}</ul>` : ''}
  </section>`;
  // The Chinese default page carries both fallbacks; every localized page
  // carries one English block so a crawler always gets a Latin-script summary.
  const extraSummary =
    locale.key === 'zh' ? enSummaryBlock + '\n  ' + esSummaryBlock
    : locale.key === 'en' ? esSummaryBlock
    : enSummaryBlock;

  return `<!doctype html>
<html lang="${locale.htmlLang}" dir="${locale.rtl ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}" />
<link rel="canonical" href="${canonical}" />
${alternateLinks}
<link rel="alternate" hreflang="x-default" href="${SITE}/work/${project.slug}.html" />
<link rel="icon" type="image/svg+xml" href="${locale.favicon}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${escape(title)}" />
<meta property="og:description" content="${escape(description)}" />
<meta property="og:image" content="${SITE}/og-image.jpg" />
<meta property="og:url" content="${canonical}" />
<meta property="og:locale" content="${locale.ogLocale}" />
  ${altLocaleLinks}
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#f5f6f9" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#0d1220" media="(prefers-color-scheme: dark)" />
<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>
<style>
  :root { --accent: ${accent}; --bg: #f4f6fb; --card: rgba(255,255,255,.92); --ink: #1f2937; --muted: #5b6577; --line: rgba(31,41,55,.1); }
  @media (prefers-color-scheme: dark) { :root { --bg: #0d1220; --card: rgba(20,27,43,.92); --ink: #e8edf7; --muted: #9aa7bd; --line: rgba(255,255,255,.12); } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; padding: clamp(16px, 4vw, 56px); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', 'PingFang SC', 'Noto Sans', 'Microsoft YaHei', sans-serif;
         color: var(--ink); background: radial-gradient(1200px 600px at 20% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent), var(--bg); }
  .card { max-width: 720px; margin: 0 auto; background: var(--card); border: 1px solid var(--line); border-radius: 26px; padding: clamp(20px, 4vw, 44px);
          box-shadow: 0 26px 65px -30px rgba(28,42,72,.35); backdrop-filter: blur(18px); }
  .back { display: inline-block; font-size: 13px; color: var(--muted); text-decoration: none; margin-bottom: 18px; }
  .back:hover { color: var(--accent); }
  .langs { display: flex; gap: 6px; margin: 0 0 22px; font-size: 12px; }
  .langs a { padding: 3px 8px; border-radius: 999px; color: var(--muted); text-decoration: none; border: 1px solid transparent; }
  .langs a:hover { color: var(--accent); }
  .langs a[aria-current="page"] { color: var(--ink); border-color: var(--line); background: color-mix(in srgb, var(--accent) 10%, transparent); }
  .kicker { margin: 0 0 6px; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  h1 { margin: 0; font-size: clamp(26px, 5vw, 40px); letter-spacing: -.02em; }
  .tagline { margin: 8px 0 0; font-size: clamp(14px, 2.4vw, 17px); font-weight: 600; color: var(--accent); }
  h2 { margin: 30px 0 10px; font-size: 13px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
  p { margin: 0; font-size: 15px; line-height: 1.75; }
  ul { margin: 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 8px; }
  .chips li { font-size: 12px; padding: 3px 9px; border-radius: 999px; background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--ink); }
  .facts li { display: flex; gap: 8px; font-size: 13px; color: var(--muted); width: 100%; }
  .facts li::before { content: '▸'; color: var(--accent); }
  .papers { display: block; }
  .papers li { font-size: 13px; line-height: 1.65; margin-bottom: 8px; color: var(--muted); }
  .papers a { color: var(--ink); text-decoration-color: color-mix(in srgb, var(--accent) 55%, transparent); text-underline-offset: 3px; }
  .papers a:hover { color: var(--accent); }
  .links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; }
  .btn { font-size: 13px; font-weight: 600; padding: 9px 14px; border-radius: 10px; color: #fff; background: var(--accent); text-decoration: none; }
  .btn.ghost { background: transparent; color: var(--ink); border: 1px solid var(--line); }
  .btn:hover { opacity: .9; }
  .en { margin-top: 34px; padding-top: 18px; border-top: 1px dashed var(--line); }
  footer { margin-top: 34px; font-size: 12px; line-height: 1.7; color: var(--muted); }
  footer a { color: var(--accent); }
  /* Arabic is cursive: letter-spacing breaks the joins between letters, and
     uppercase has no meaning. Flip the bullet and keep spacing at zero. */
  [dir="rtl"] .kicker, [dir="rtl"] h2 { letter-spacing: 0; text-transform: none; }
  [dir="rtl"] .facts li::before { content: '◂'; }
</style>
</head>
<body>
<main class="card">
  <a class="back" href="${locale.backHref}">${locale.back}</a>
  <nav class="langs" aria-label="${locale.aria}">${languageNav}</nav>
  <p class="kicker">${locale.kicker}</p>
  <h1>${escape(localized.name)}</h1>
  <p class="tagline">${escape(localized.tagline)}</p>

  <h2>${locale.intro}</h2>
  <p>${escape(localized.desc)}</p>

  <h2>${locale.tech}</h2>
  <ul class="chips">${chips}</ul>

  <h2>${locale.highlights}</h2>
  <ul class="facts">${highlights}</ul>

  ${papersSection}

  <div class="links">${demo}${demo2}${repo}${papers}</div>

  ${extraSummary}

  <footer>
    ${locale.footer} <a href="${locale.backHref}">${locale.footerStage}</a>.<br />
    ${locale.updated} ${updatedAt} · <code>src/data/projects.json</code>.
  </footer>
</main>
</body>
</html>
`;
};

mkdirSync(OUT, { recursive: true });
for (const locale of PAGE_LOCALES) {
  const outDir = locale.dir ? join(OUT, locale.dir) : OUT;
  mkdirSync(outDir, { recursive: true });
  for (const project of projects) {
    writeFileSync(join(outDir, `${project.slug}.html`), page(project, locale), 'utf8');
  }
}

const HOME_SNAPSHOTS = ['en', 'es', 'de', 'fr', 'ar'];

const sitemapEntries = [
  `  <url><loc>${SITE}/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>`,
  ...HOME_SNAPSHOTS.map(
    (lang) =>
      `  <url><loc>${SITE}/${lang}.html</loc><lastmod>${updatedAt}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`
  ),
  ...PAGE_LOCALES.flatMap((locale) =>
    projects.map(
      (project) =>
        `  <url><loc>${SITE}${pagePath(locale, project.slug)}</loc><lastmod>${updatedAt}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`
    )
  ),
];
writeFileSync(
  join('dist', 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>\n`,
  'utf8'
);

console.log(
  `work pages: ${projects.length * PAGE_LOCALES.length} generated (zh/en/es/de/fr/ar) → dist/work/, sitemap updated.`
);
