# BUILD BRIEF - From Sparks - Catio website

Read this before every task. It holds the design that was approved on 2026-12-02 and the owner's working rules.

## Working rules (owner's rules - always follow)
1. Explain what you're about to do and wait for approval before starting a task.
2. Never invent undecided content. Anything unconfirmed or AI-suggested is tagged cyan:
   - in Markdown/content: `[[c:text]]`
   - in templates: `<span class="tbc">text</span>`
3. When there's a choice, give 2-4 numbered options with a recommendation.
4. Keep verified, uncertain and suggested content clearly separate.
5. Before any push, give a git commit **summary** and **description**.
9. We work in metric: all sizes in millimetres. If the owner gives feet/inches, convert to mm on the 600 mm grid and show feet only as the conversion in brackets.
6. Nothing is ever deleted. Replaced files move to `_superseded/` (in the main business folder, and in Drive).
7. Code organisation follows the owner's eddieandmatt project (read only - never edit it).
8. The business plan never goes on the website. It lives in `../01-business-plan/`.

## Intent
A website to document the start of a bespoke timber catio and aviary company, built from a garage workshop.
It is worked on at the desk when there's time, so workshop time can go on building.
Until launch it's a "follow the build" site. At launch it becomes the company website (likely moving to Craft CMS then).

## Goals
- Look and feel like a real catio/aviary company, using the most common pages and categories from the research
  (`../02-research/2026-12-02_website-structure-research_v01.md`).
- A build diary that is quick to add to (one Markdown file per entry, photos alongside).
- Be ready to showcase and document the first catio build next year.

## Non-goals (for now)
- No business plan or competitor information on the site. (Updated 2026-12-02: estimated prices ARE allowed in the Design yours builder, with an 'estimate only, subject to official quote' disclaimer. Prices live in src/js/designer-prices.js.)
- No online shop, payments or quote calculator.
- No login or admin area.

## Anti-goals (would make this a failure)
- Copying any company's text, photos or design (Woodpecker or others). Structure only.
- Stating sizes, prices, guarantees or claims that haven't been decided - these stay cyan until confirmed.
- Anything that makes adding a diary entry fiddly.

## Constraints
- Free hosting: GitHub Pages, public repo `lomtom3/from-sparks-catio`.
- Static site only (no server). Owner pushes with GitHub Desktop.
- Enquiries: email link to `tsjprints+catio@gmail.com` until a proper form is set up.

## Approaches considered
| Approach | Trade-off | Decision |
|---|---|---|
| Craft CMS | Built-in admin and easy editing, but needs paid PHP hosting and setup | Later, when the company goes live |
| Static site, built automatically by GitHub on push | Free, nothing to run locally, small build script to maintain | **Chosen** (owner, option 1a) |
| Static site, built locally before each push | Simpler setup, but an extra step every time | Rejected |
| Squarespace / Wix | Fast but paid, less control | Rejected |

## Pages (approved)
| Page | URL | Content |
|---|---|---|
| Home | `/` | What we make, standard features, ranges, made to measure, latest diary entry, enquiry button |
| Catios | `/catios/` | Window box, Lean-to, Freestanding walk-in, Modular with tunnels, Bespoke |
| Aviaries | `/aviaries/` | Walk-in, With shelter + safety porch, Panels, Bespoke |
| Building types | `/building-types/` | Lean-to, pitched, freestanding, tunnels — concept drawings (in code) with example sizes based on standard lengths (added 2026-12-02) |
| Design yours | `/design/` | 3D builder: product, building type, width/depth, door, build options, extras. 1200 mm panels + one bespoke panel (>= 300 mm) or a timber infill strip (< 300 mm). Every mesh panel priced as a full panel + basic cost + fitting; extras on top. Disclaimer: estimate only, subject to official quote. (added 2026-12-02) |
| How it works | `/how-it-works/` | Modular panel system; enquiry > photos & measurements > sketch > quote > build > install |
| Options & accessories | `/options/` | Finishes, roof covers, shelves, ramps, tunnels, timber choice |
| Build diary | `/diary/` + `/diary/<entry>/` | Workshop setup, first build, progress |
| Gallery | `/gallery/` | Empty until builds exist |
| About | `/about/` | Story, workshop, why timber |
| Guides & FAQ | `/guides/` | Planning permission, cat-safe materials, care, ordering, bases |
| Contact | `/contact/` | Email enquiry, what photos/measurements to send |

Pre-launch: product sections show "coming 2027" style labels; all specifics are cyan.

## How it's built (decided)
Organised like eddieandmatt:
```
website/
├── BUILD-BRIEF.md
├── README.md
├── package.json            scripts: dev / watch / prod (same names as eddieandmatt)
├── build.js                assembles the site into web/
├── site.config.js          site name, email, menu
├── lib/helpers.js          small tested helpers used by build.js
├── test/                   automatic checks (npm test)
├── serve.js                local preview (http://localhost:8080)
├── content/
│   └── diary/              one Markdown file per entry: YYYY-MM-DD-title.md
├── src/
│   ├── js/main.js
│   ├── scss/
│   │   ├── styles.scss
│   │   ├── _settings.scss  _variables.scss  _mixins.scss  _utilities.scss
│   │   ├── chrome/         _desktop-navbar.scss  _mobile-navbar.scss  _footer.scss
│   │   └── components/     _banner.scss  _card-grid.scss  ... (one file per component, prefixed _)
│   └── images/             web-sized images (originals stay in ../05-build-diary/)
├── templates/              Nunjucks (Twig-style syntax, eases the later move to Craft)
│   ├── _layout.html
│   ├── chrome/             desktop-navbar, mobile-navbar, footer
│   ├── components/         _banner, _card-grid, _steps, _faqs, _diary-list ... (prefixed _)
│   ├── index.html
│   └── pages/              catios, aviaries, how-it-works, options, diary, gallery, about, guides, contact
├── web/                    BUILD OUTPUT (not committed): web/dist/css, web/dist/js, web/images
└── .github/workflows/deploy.yml   builds and publishes to GitHub Pages on every push to main
```
- SCSS: mobile-first, `respond-to(small|medium|large)` mixin, breakpoints 480/768/1024 (as eddieandmatt).
- Links use a base path so the site works at `lomtom3.github.io/from-sparks-catio/` and later on a custom domain.
- `[[c:text]]` in content is turned into cyan `tbc` spans by the build.

## Adding a diary entry (owner workflow)
1. Copy a file in `content/diary/`, rename it `YYYY-MM-DD-short-title.md`.
2. Edit the title, date, summary and text at the top.
3. Put web-sized photos in `src/images/diary/` and reference them.
4. Commit and push in GitHub Desktop. GitHub rebuilds the site automatically.

## Left to the builder
Visual style details (colours, fonts) within a natural timber/workshop feel - shown to the owner for approval and changeable in `_variables.scss`.
