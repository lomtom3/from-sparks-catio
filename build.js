// Builds the site into web/ — run with: npm run dev | npm run prod | npm run watch
// Options: --prod (compressed CSS), --watch (rebuild on change), --check-links (fail on broken internal links)
const fs = require('fs');
const path = require('path');
const nunjucks = require('nunjucks');
const sass = require('sass');
const h = require('./lib/helpers');
const site = require('./site.config');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'web');
const BASE = (process.env.BASE_PATH || '').replace(/\/+$/, '');
const args = process.argv.slice(2);
const PROD = args.includes('--prod');

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, dest, { recursive: true });
}

function build() {
  fs.rmSync(OUT, { recursive: true, force: true });

  const env = nunjucks.configure(path.join(ROOT, 'templates'), { autoescape: true, noCache: true });
  const diary = h.loadDiary(path.join(ROOT, 'content', 'diary'));
  const u = p => h.url(p, BASE);
  env.addGlobal('base', BASE);
  env.addGlobal('url', u);
  env.addGlobal('site', site);
  env.addGlobal('diary', diary);
  env.addGlobal('year', new Date().getFullYear());
  env.addGlobal('siteUrl', site.origin + BASE);
  env.addFilter('tbc', s => new nunjucks.runtime.SafeString(h.tbcify(s)));

  const pages = ['index.html'];
  if (fs.existsSync(path.join(ROOT, 'templates', '404.html'))) pages.push('404.html');
  const pagesDir = path.join(ROOT, 'templates', 'pages');
  if (fs.existsSync(pagesDir)) {
    fs.readdirSync(pagesDir).filter(f => f.endsWith('.html')).forEach(f => pages.push('pages/' + f));
  }
  pages.forEach(tpl => {
    const pagePath = tpl === 'index.html' ? '/' : tpl === '404.html' ? '/404.html' : '/' + path.basename(tpl, '.html') + '/';
    const html = env.render(tpl, { page: path.basename(tpl, '.html'), pagePath });
    write(path.join(OUT, h.pageOutputPath(tpl)), h.tbcify(html));
  });

  if (fs.existsSync(path.join(ROOT, 'templates', 'diary-entry.html'))) {
    diary.forEach(entry => {
      const html = env.render('diary-entry.html', { page: 'diary', entry: { ...entry, html: h.fixInternalLinks(h.fixImagePaths(entry.html, BASE), BASE) }, pagePath: '/diary/' + entry.slug + '/' });
      write(path.join(OUT, 'diary', entry.slug, 'index.html'), html);
    });
  }

  const scss = path.join(ROOT, 'src', 'scss', 'styles.scss');
  if (fs.existsSync(scss)) {
    const css = sass.compile(scss, { style: PROD ? 'compressed' : 'expanded', silenceDeprecations: ['import'] }).css;
    write(path.join(OUT, 'dist', 'css', 'styles.css'), css);
  }
  copyDir(path.join(ROOT, 'src', 'js'), path.join(OUT, 'dist', 'js'));
  copyDir(path.join(ROOT, 'src', 'images'), path.join(OUT, 'images'));
  // 3D library for the Design yours page, served from the site itself (no CDN)
  const three = path.join(ROOT, 'node_modules', 'three');
  if (fs.existsSync(three)) {
    fs.mkdirSync(path.join(OUT, 'dist', 'vendor'), { recursive: true });
    fs.copyFileSync(path.join(three, 'build', 'three.module.min.js'), path.join(OUT, 'dist', 'vendor', 'three.module.min.js'));
    fs.copyFileSync(path.join(three, 'examples', 'jsm', 'controls', 'OrbitControls.js'), path.join(OUT, 'dist', 'vendor', 'OrbitControls.js'));
  }
  write(path.join(OUT, '.nojekyll'), '');

  // sitemap.xml + robots.txt
  const siteUrl = site.origin + BASE;
  const paths = pages.filter(p => p !== '404.html').map(p => p === 'index.html' ? '/' : '/' + path.basename(p, '.html') + '/')
    .concat(diary.map(e => '/diary/' + e.slug + '/'));
  write(path.join(OUT, 'sitemap.xml'), h.sitemapXml(siteUrl, paths));
  write(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
  console.log(`Built ${pages.length} pages + ${diary.length} diary entries into web/ (base: "${BASE || '/'}")`);
}

// Every internal href/src must point at a file that exists in web/
function checkLinks() {
  const broken = [];
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
  walk(OUT).filter(f => f.endsWith('.html')).forEach(file => {
    const html = fs.readFileSync(file, 'utf8');
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      let link = m[1].split('#')[0].split('?')[0];
      if (!link || /^(mailto:|tel:|https?:|data:)/.test(link)) continue;
      if (!link.startsWith('/')) { broken.push(`${path.relative(OUT, file)} -> ${m[1]} (relative link)`); continue; }
      if (BASE && !link.startsWith(BASE + '/')) { broken.push(`${path.relative(OUT, file)} -> ${m[1]} (missing base)`); continue; }
      let target = path.join(OUT, link.slice(BASE.length));
      if (link.endsWith('/')) target = path.join(target, 'index.html');
      if (!fs.existsSync(target)) broken.push(`${path.relative(OUT, file)} -> ${m[1]}`);
    }
  });
  if (broken.length) {
    console.error('Broken links:\n  ' + broken.join('\n  '));
    process.exit(1);
  }
  console.log('Links OK');
}

build();
if (args.includes('--check-links')) checkLinks();
if (args.includes('--watch')) {
  let timer;
  ['templates', 'src', 'content', 'site.config.js'].forEach(p => {
    fs.watch(path.join(ROOT, p), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 200);
    });
  });
  console.log('Watching for changes...');
}
