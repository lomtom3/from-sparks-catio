// Small, tested helpers used by build.js
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { marked } = require('marked');

// [[c:text]] -> cyan "to be confirmed" span (owner's rule: unconfirmed content is cyan)
function tbcify(html) {
  return String(html).replace(/\[\[c:([\s\S]*?)\]\]/g, '<span class="tbc">$1</span>');
}

// "2026-12-02 First Day.md" -> "2026-12-02-first-day"
function slugFromFilename(name) {
  return path.basename(name, path.extname(name))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Prefix site-relative paths with the base path (GitHub Pages project sites live under /repo-name)
function url(p, base) {
  const b = (base || '').replace(/\/+$/, '');
  const clean = '/' + String(p || '/').replace(/^\/+/, '');
  return b + clean;
}

// "index.html" -> "index.html", "pages/catios.html" -> "catios/index.html"
function pageOutputPath(templateName) {
  if (templateName === 'index.html' || templateName === '404.html') return templateName;
  return path.basename(templateName, '.html') + '/index.html';
}

function toIsoDate(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value ? String(value) : '';
}

function parseDiaryEntry(filename, raw) {
  const { data, content } = matter(raw);
  const slug = slugFromFilename(filename);
  const fileDate = (slug.match(/^\d{4}-\d{2}-\d{2}/) || [''])[0];
  return {
    slug,
    title: data.title || slug,
    date: toIsoDate(data.date) || fileDate,
    summary: data.summary || '',
    image: data.image || null,
    html: tbcify(marked.parse(content)),
  };
}

// All entries in a folder, newest first. Files starting with "_" (e.g. _TEMPLATE.md) are skipped.
function loadDiary(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && !f.startsWith('_'))
    .map(f => parseDiaryEntry(f, fs.readFileSync(path.join(dir, f), 'utf8')))
    .sort((a, b) => (b.date + b.slug).localeCompare(a.date + a.slug));
}

// Diary Markdown images written as images/... or ../../images/... -> <base>/images/...
function fixImagePaths(html, base) {
  return String(html).replace(/src="(?:\.\.\/)*images\//g, 'src="' + url('/images/', base));
}

// sitemap.xml for search engines; siteUrl already includes the base path
function sitemapXml(siteUrl, paths) {
  const root = siteUrl.replace(/\/+$/, '');
  const urls = paths.map(p => `  <url><loc>${root}${p}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

// Diary Markdown links to site pages written as /page/ -> <base>/page/
function fixInternalLinks(html, base) {
  return String(html).replace(/href="\/(?!\/)/g, 'href="' + url('/', base));
}

module.exports = { fixImagePaths, fixInternalLinks, sitemapXml, tbcify, slugFromFilename, url, pageOutputPath, parseDiaryEntry, loadDiary };
