# From Sparks - Catio Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static "follow the build" website for a timber catio and aviary company, auto-built and published to GitHub Pages.

**Architecture:** Nunjucks templates (Twig-style) + SCSS + Markdown diary entries are assembled by `build.js` into `web/`. A GitHub Actions workflow runs the build on every push to `main` and deploys `web/` to Pages. Code organisation mirrors the owner's eddieandmatt project.

**Tech Stack:** Node 20, nunjucks, sass, marked, gray-matter, node:test.

**Spec:** `BUILD-BRIEF.md`

## Global Constraints
- Repo `lomtom3/from-sparks-catio`; Pages URL base path `/from-sparks-catio` (env `BASE_PATH`, default `""` locally).
- Scripts named `dev` / `watch` / `prod` (as eddieandmatt), plus `test` and `serve`.
- SCSS: `_settings`, `_variables`, `_mixins`, `_utilities`, `chrome/`, `components/` (partials prefixed `_`); mobile-first `respond-to(small|medium|large)` at 480/768/1024px.
- Templates: `templates/_layout.html`, `templates/chrome/`, `templates/components/_*.html`, `templates/index.html`, `templates/pages/*.html`.
- `[[c:text]]` -> `<span class="tbc">text</span>` (cyan). Nothing undecided stated as fact.
- Enquiry email: `tsjprints+catio@gmail.com`.
- No business plan, prices or competitor info on the site. No copied text/images.
- `web/` and `node_modules/` are git-ignored.

## Review Focus
1. Links under a base path: every internal link/asset must work at `/from-sparks-catio/...` -> test `url()` with and without base.
2. Diary file with missing front-matter fields (no summary/no image) must still build -> test `parseDiaryEntry` defaults.
3. Diary filenames with uppercase/spaces -> slug is lowercase-hyphenated -> test `slugFromFilename`.
4. `[[c:...]]` spanning punctuation or used twice in one line -> both converted -> test `tbcify`.
5. Empty diary/gallery folders -> pages render an "entries coming soon" state, build does not crash -> test `loadDiary` on empty dir.

---

### Task 1: Build tooling (core helpers + build + serve)

**Files:**
- Create: `package.json`, `.gitignore`, `lib/helpers.js`, `build.js`, `serve.js`, `test/helpers.test.js`

**Interfaces:**
- Produces (`lib/helpers.js`):
  - `tbcify(html: string) -> string`
  - `slugFromFilename(name: string) -> string` (`"2026-12-02 First Day.md"` -> `"2026-12-02-first-day"`)
  - `url(path: string, base: string) -> string` (`url('/catios/', '/from-sparks-catio')` -> `'/from-sparks-catio/catios/'`; `url('/', '')` -> `'/'`)
  - `parseDiaryEntry(filename: string, raw: string) -> {slug, title, date, summary, image, html}` (missing summary -> `""`, image -> `null`; html already tbcified)
  - `loadDiary(dir: string) -> Entry[]` newest first; `[]` if dir empty/missing
  - `pageOutputPath(templateName: string) -> string` (`'index.html'` -> `'index.html'`; `'pages/catios.html'` -> `'catios/index.html'`)
- Produces (`build.js`): `npm run prod` writes `web/` (pages, `web/diary/<slug>/index.html`, `web/dist/css/styles.css`, `web/dist/js/main.js`, `web/images/`). Nunjucks globals: `base`, `url`, `site`, `diary`, `year`. Filter `tbc`.

- [ ] Write `test/helpers.test.js` covering every Produces example above plus Review Focus 1-5.
- [ ] Run `npm test` -> FAIL (module missing).
- [ ] Implement `lib/helpers.js`, `build.js`, `serve.js` (static server on 8080 over `web/`), `package.json`, `.gitignore`.
- [ ] Run `npm test` -> PASS; `npm run prod` with a placeholder `templates/index.html` -> `web/index.html` exists.
- [ ] Commit: `Add static site build tooling`.

### Task 2: Styles, layout, chrome and Home page

**Files:**
- Create: `src/scss/styles.scss`, `_settings.scss`, `_variables.scss`, `_mixins.scss`, `_utilities.scss`, `chrome/_desktop-navbar.scss`, `chrome/_mobile-navbar.scss`, `chrome/_footer.scss`, `components/_banner.scss`, `components/_card-grid.scss`, `components/_features.scss`, `components/_cta.scss`; `src/js/main.js` (mobile menu toggle); `templates/_layout.html`, `templates/chrome/desktop-navbar.html`, `mobile-navbar.html`, `footer.html`; `templates/components/_banner.html`, `_card-grid.html`, `_features.html`, `_cta.html`; `templates/index.html`

**Interfaces:**
- Consumes: Task 1 globals `base`, `url`, `site`, `diary`.
- Produces: `site.nav` list (10 pages, BUILD-BRIEF order) in `build.js`; components callable via `{% include %}` with `set` variables: banner(`title`, `intro`), card-grid(`cards: [{title, text, href}]`), features(`items`), cta(`heading`, `text`).

- [ ] Build: `npm run prod`; open `http://localhost:8080` via `npm run serve` -> Home renders, nav shows all 10 pages, mobile menu toggles under 768px, enquiry button is `mailto:tsjprints+catio@gmail.com`, `.tbc` text shows cyan.
- [ ] Commit: `Add styles, layout, navigation and home page`.

### Task 3: Content pages

**Files:**
- Create: `templates/pages/catios.html`, `aviaries.html`, `how-it-works.html`, `options.html`, `gallery.html`, `about.html`, `guides.html`, `contact.html`; `templates/components/_steps.html`, `_faqs.html`; `src/scss/components/_steps.scss`, `_faqs.scss`

**Interfaces:**
- Consumes: Task 2 components; steps(`steps: [{title, text}]`), faqs(`faqs: [{q, a}]`).

Content: Catios = Window box, Lean-to, Freestanding walk-in, Modular with tunnels, Bespoke. Aviaries = Walk-in, With shelter + safety porch, Panels, Bespoke. How it works = enquiry > photos & measurements > design sketch > quote > build > install. Guides FAQ: planning permission (cyan - to verify), cat-safe materials (cyan), care, ordering, bases. All sizes/prices/guarantees cyan. Gallery: empty state.

- [ ] Build + serve -> every nav link resolves (no 404), each page has its listed sections.
- [ ] Run link check: `node build.js --check-links` -> exit 0 (add `--check-links` to build.js: scans `web/**/*.html` for internal hrefs, fails on missing targets).
- [ ] Commit: `Add catio, aviary and information pages`.

### Task 4: Build diary

**Files:**
- Create: `templates/pages/diary.html`, `templates/diary-entry.html`, `templates/components/_diary-list.html`, `src/scss/components/_diary.scss`, `content/diary/2026-12-02-the-start.md`, `content/diary/_TEMPLATE.md` (skipped by loader: names starting `_`)

**Interfaces:**
- Consumes: `loadDiary`, `parseDiaryEntry`, global `diary`.

First entry facts only: project started 2 Dec 2026; folders, repo and website plan set up; first build planned for 2027.

- [ ] Add test: `loadDiary` ignores `_TEMPLATE.md`. Run `npm test` -> FAIL then PASS after change.
- [ ] Build + serve -> `/diary/` lists entry; entry page renders; Home shows latest entry.
- [ ] Commit: `Add build diary with first entry`.

### Task 5: Deploy workflow + README

**Files:**
- Create: `.github/workflows/deploy.yml`; Modify: `README.md`

Workflow: on push to `main`: checkout, setup-node 20, `npm ci`, `npm test`, `BASE_PATH=/from-sparks-catio npm run prod`, upload `web/` with `actions/upload-pages-artifact`, deploy with `actions/deploy-pages`. README: what the site is, `npm install`, `npm run serve`, how to add a diary entry (from BUILD-BRIEF), one-time Pages setting (Settings > Pages > Source: GitHub Actions).

- [ ] Locally `BASE_PATH=/from-sparks-catio npm run prod && node build.js --check-links` -> exit 0.
- [ ] Commit: `Add GitHub Pages deploy workflow and README`.
