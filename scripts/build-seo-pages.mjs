#!/usr/bin/env node
/**
 * Build crawlable, no-JS home snapshots for the five non-Chinese locales:
 *
 *   dist/en.html  dist/es.html  dist/de.html  dist/fr.html  dist/ar.html
 *
 * The Vite shell (dist/index.html) is one Chinese document whose visible
 * content is rendered by React. A crawler or link preview that does not run
 * JS therefore sees only the Chinese #static-intro. This script reuses the
 * already-built hashed assets and rewrites the shell per language:
 *
 *   - <html lang/dir>, <title>, description/OG/canonical
 *   - the JSON-LD Person jobTitle
 *   - #static-intro body (single source: src/data/seoIntro.json)
 *   - an inline window.__INITIAL_LANG__ so the SPA boots in that language
 *
 * Files live at the site root on purpose: all relative asset/work links
 * (Vite base './', InfoModal's ./work/<lang>/... paths) keep resolving.
 * A /en/ directory would break those relative URLs.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const SITE = 'https://elijahzhao.github.io/Self-Introduction';
const LOCALES = ['en', 'es', 'de', 'fr', 'ar'];

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('[seo] dist/index.html missing — run vite build first.');
  process.exit(1);
}

const seo = JSON.parse(readFileSync('src/data/seoIntro.json', 'utf8'));

for (const lang of ['zh', ...LOCALES]) {
  const d = seo[lang];
  if (!d || !d.title || !d.description || !d.h1 || !Array.isArray(d.paragraphs)) {
    console.error(`[seo] src/data/seoIntro.json is incomplete for "${lang}".`);
    process.exit(1);
  }
}

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const setTag = (html, regex, replacement, label) => {
  if (!regex.test(html)) {
    console.error(`[seo] expected pattern not found while rewriting ${label}.`);
    process.exit(1);
  }
  return html.replace(regex, replacement);
};

const renderIntro = (lang) => {
  const d = seo[lang];
  const paragraphs = d.paragraphs.map((p) => `    <p>${escapeHtml(p)}</p>`).join('\n');
  const nav = d.nav
    .map(
      (item) =>
        `      <li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>${escapeHtml(
          d.colon
        )}${escapeHtml(item.hint)}</li>`
    )
    .join('\n');
  const repos = d.repos
    .map(
      (item) =>
        `      <li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>${escapeHtml(
          d.colon
        )}${escapeHtml(item.hint)}</li>`
    )
    .join('\n');

  return `  <div id="static-intro" class="sr-only">
    <h1>${escapeHtml(d.h1)}</h1>
${paragraphs}
    <h2>${escapeHtml(d.navHeading)}</h2>
    <ul>
${nav}
    </ul>
    <h2>${escapeHtml(d.reposHeading)}</h2>
    <ul>
${repos}
    </ul>
  </div>
  `;
};

const rewrite = (sourceHtml, lang) => {
  const d = seo[lang];
  const rtl = lang === 'ar';
  let html = sourceHtml;

  // <html lang="..." dir="..."> (the source tag has no dir attribute).
  html = setTag(
    html,
    /<html[^>]*>/,
    `<html lang="${d.htmlLang}"${rtl ? ' dir="rtl"' : ''}>`,
    'html tag'
  );

  html = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(d.title)}</title>`, 'title');

  html = setTag(
    html,
    /(<meta name="description" content=")[^"]*(")/,
    `$1${escapeHtml(d.description)}$2`,
    'meta description'
  );
  html = setTag(
    html,
    /(<meta property="og:title" content=")[^"]*(")/,
    `$1${escapeHtml(d.title)}$2`,
    'og:title'
  );
  html = setTag(
    html,
    /(<meta property="og:description" content=")[^"]*(")/,
    `$1${escapeHtml(d.description)}$2`,
    'og:description'
  );
  html = setTag(
    html,
    /(<meta property="og:locale" content=")[^"]*(")/,
    `$1${d.ogLocale}$2`,
    'og:locale'
  );

  // Canonical: each snapshot is its own crawlable URL; zh stays the root.
  const canonical = lang === 'zh' ? `${SITE}/` : `${SITE}/${lang}.html`;
  html = setTag(
    html,
    /(<link rel="canonical" href=")[^"]*(")/,
    `$1${canonical}$2`,
    'canonical'
  );

  // Localize the Person jobTitle inside the JSON-LD graph.
  html = setTag(
    html,
    /("jobTitle": ")[^"]*(")/,
    `$1${escapeHtml(d.jobTitle)}$2`,
    'json-ld jobTitle'
  );

  // Replace the no-JS intro block (everything up to #root).
  html = setTag(
    html,
    /<div id="static-intro"[\s\S]*?(?=<div id="root">)/,
    renderIntro(lang),
    '#static-intro'
  );

  if (lang !== 'zh') {
    // Boot the SPA in this snapshot's language. i18n priority is
    // ?lang > saved preference > __INITIAL_LANG__ > browser heuristic, so an
    // explicit ?lang link or a returning visitor's manual choice still wins.
    const inject = `<script>window.__INITIAL_LANG__=${JSON.stringify(lang)};</script>\n    `;
    html = setTag(
      html,
      /<script type="module"/,
      `${inject}<script type="module"`,
      'entry script injection'
    );
  }

  return html;
};

const source = readFileSync(join(DIST, 'index.html'), 'utf8');

// Regenerate the Chinese root from the same JSON so the intro has one source.
writeFileSync(join(DIST, 'index.html'), rewrite(source, 'zh'), 'utf8');

for (const lang of LOCALES) {
  writeFileSync(join(DIST, `${lang}.html`), rewrite(source, lang), 'utf8');
}

console.log(`[seo] home snapshots generated: index.html + ${LOCALES.map((l) => `${l}.html`).join(', ')}`);
