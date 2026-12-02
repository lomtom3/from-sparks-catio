const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const h = require('../lib/helpers');

test('tbcify converts one tag', () => {
  assert.strictEqual(h.tbcify('Size: [[c:2.4m]]'), 'Size: <span class="tbc">2.4m</span>');
});
test('tbcify converts two tags and punctuation', () => {
  assert.strictEqual(
    h.tbcify('[[c:From £X]], and [[c:10-year guarantee.]]'),
    '<span class="tbc">From £X</span>, and <span class="tbc">10-year guarantee.</span>'
  );
});
test('slugFromFilename lowercases and hyphenates', () => {
  assert.strictEqual(h.slugFromFilename('2026-12-02 First Day.md'), '2026-12-02-first-day');
  assert.strictEqual(h.slugFromFilename('2026-12-02-the-start.md'), '2026-12-02-the-start');
});
test('url with and without base', () => {
  assert.strictEqual(h.url('/catios/', '/from-sparks-catio'), '/from-sparks-catio/catios/');
  assert.strictEqual(h.url('/', '/from-sparks-catio'), '/from-sparks-catio/');
  assert.strictEqual(h.url('/', ''), '/');
  assert.strictEqual(h.url('/dist/css/styles.css', ''), '/dist/css/styles.css');
});
test('pageOutputPath', () => {
  assert.strictEqual(h.pageOutputPath('index.html'), 'index.html');
  assert.strictEqual(h.pageOutputPath('pages/catios.html'), 'catios/index.html');
});
test('parseDiaryEntry with full front-matter', () => {
  const raw = '---\ntitle: The start\ndate: 2026-12-02\nsummary: Day one\nimage: diary/a.jpg\n---\nHello [[c:maybe]]';
  const e = h.parseDiaryEntry('2026-12-02-the-start.md', raw);
  assert.strictEqual(e.slug, '2026-12-02-the-start');
  assert.strictEqual(e.title, 'The start');
  assert.strictEqual(e.date, '2026-12-02');
  assert.strictEqual(e.summary, 'Day one');
  assert.strictEqual(e.image, 'diary/a.jpg');
  assert.match(e.html, /<span class="tbc">maybe<\/span>/);
});
test('parseDiaryEntry defaults missing fields', () => {
  const e = h.parseDiaryEntry('2026-12-05 Odd Name.md', 'Just text');
  assert.strictEqual(e.slug, '2026-12-05-odd-name');
  assert.strictEqual(e.title, '2026-12-05-odd-name');
  assert.strictEqual(e.date, '2026-12-05');
  assert.strictEqual(e.summary, '');
  assert.strictEqual(e.image, null);
});
test('loadDiary on empty or missing dir returns []', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'diary-'));
  assert.deepStrictEqual(h.loadDiary(d), []);
  assert.deepStrictEqual(h.loadDiary(path.join(d, 'nope')), []);
});
test('loadDiary sorts newest first and ignores _ files', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'diary-'));
  fs.writeFileSync(path.join(d, '2026-12-02-a.md'), '---\ntitle: A\n---\nx');
  fs.writeFileSync(path.join(d, '2027-01-10-b.md'), '---\ntitle: B\n---\ny');
  fs.writeFileSync(path.join(d, '_TEMPLATE.md'), '---\ntitle: T\n---\nz');
  const list = h.loadDiary(d);
  assert.deepStrictEqual(list.map(e => e.title), ['B', 'A']);
});
test('fixImagePaths points diary images at /images under the base', () => {
  assert.strictEqual(
    h.fixImagePaths('<img src="images/diary/a.jpg"><img src="../../images/diary/b.jpg">', '/from-sparks-catio'),
    '<img src="/from-sparks-catio/images/diary/a.jpg"><img src="/from-sparks-catio/images/diary/b.jpg">'
  );
  assert.strictEqual(h.fixImagePaths('<img src="https://x.com/a.jpg">', ''), '<img src="https://x.com/a.jpg">');
});
test('pageOutputPath keeps 404.html at the root for GitHub Pages', () => {
  assert.strictEqual(h.pageOutputPath('404.html'), '404.html');
});
test('sitemapXml lists full URLs', () => {
  const xml = h.sitemapXml('https://lomtom3.github.io/from-sparks-catio', ['/', '/catios/']);
  assert.match(xml, /<loc>https:\/\/lomtom3\.github\.io\/from-sparks-catio\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lomtom3\.github\.io\/from-sparks-catio\/catios\/<\/loc>/);
});
test('fixInternalLinks adds the base path to site links in diary entries', () => {
  assert.strictEqual(
    h.fixInternalLinks('<a href="/what-makes-a-good-catio/">x</a> <a href="https://x.com/">y</a>', '/from-sparks-catio'),
    '<a href="/from-sparks-catio/what-makes-a-good-catio/">x</a> <a href="https://x.com/">y</a>'
  );
  assert.strictEqual(h.fixInternalLinks('<a href="/design/">x</a>', ''), '<a href="/design/">x</a>');
});
