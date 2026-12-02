# From Sparks - Catio website

The website for a bespoke timber catio and aviary company, documenting the business from the very start.
Live site: https://lomtom3.github.io/from-sparks-catio/

Design and working rules: see [BUILD-BRIEF.md](BUILD-BRIEF.md). Text shown in cyan on the site is not yet confirmed.

## How it works
- Pages are templates in `templates/` (Twig-style Nunjucks), styles in `src/scss/`, script in `src/js/`.
- Diary entries are Markdown files in `content/diary/`.
- `build.js` puts it all together into `web/` (not committed).
- Every push to `main` makes GitHub build and publish the site automatically (`.github/workflows/deploy.yml`).

## One-time setup on GitHub
Repo > **Settings** > **Pages** > *Build and deployment* > Source: **GitHub Actions**.

## Add a diary entry
1. In `content/diary/`, copy `_TEMPLATE.md` and rename it `YYYY-MM-DD-short-title.md`.
2. Edit the title, date and summary at the top, then write the entry underneath.
3. Put web-sized photos in `src/images/diary/` (originals stay in `../05-build-diary/`) and add them with
   `![description](images/diary/photo-name.jpg)`.
4. Commit and push in GitHub Desktop. The site updates a minute or two later.

## Preview on your own computer (optional - needs Node.js installed)
```
npm install
npm run dev      # build into web/
npm run serve    # open http://localhost:8080
npm run watch    # rebuild automatically while editing
npm test         # run the checks
```
