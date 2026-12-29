# Element inventory (site before the redesign)

`site.*` = `_data/site.json`, and so on. Strings holding HTML need `| safe`.

## Every page (`_includes/base.njk`)
| Element | Content / behaviour | Source |
|---|---|---|
| head | title, meta description, author "Filippo Maria Libardi", favicon `/images/favicon.ico`, Google Fonts (replace with self-hosted) | page front matter, `site.title`, `site.description`, `site.name` |
| Top nav | "FL" logo to `/`, section indicator (`navIndicator` front matter) | base.njk |
| Palette trigger "⌘K" | opens command palette; aria-label "Open navigation (Cmd+K)" | base.njk |
| Theme toggle | sun/moon SVG, `data-theme` on `<html>`, localStorage `theme`, default dark | base.njk, portfolio.js |
| Command palette | Cmd/Ctrl+K, filter input "Jump to...", up/down/Enter, Esc, backdrop click, label + type per row | `nav` (rewritten for the new pages) in `<script id="nav-data">`; command-palette.js |
| Particle background | canvas `#particle-canvas`, 45 linked dots, theme-aware | portfolio.js |
| Footer | copyright; GitHub, ResearchGate, CV | `site.footer` |

## Home (`index.njk`)
| Element | Source |
|---|---|
| H1 name | `site.name` |
| Typing line with blinking cursor | `site.typingPhrases` (hardcoded in portfolio.js: 100ms type, 50ms delete, 2s pause) |
| Subtitle, two lines | `site.subtitle`, `site.tagline` |
| "View Projects", "Download CV" (new tab) | `site.heroLinks` |
| About teaser + "More about me →" | `site.intro`, `site.introLink` |
| Current Roles: heading, logo, org, role, description, "Visit Website" | `site.sections.roles`, `roles[]` (`years` is empty: not shown today) |
| Featured Projects: 6 cards with image, hover overlay link, tags, title, description, links | `site.sections.projects`, `archive[]` (`year` is new, from the repo dates) |
| "View All Projects on GitHub" | `site.sections.projects.moreLink` |
| Publications: 3 cards with year, type, title, authors, venue, abstract, ResearchGate/PDF/Code | `site.sections.publications`, `publications[]` |
| "View Full ResearchGate Profile" | `site.sections.publications.moreLink` |
| Personal Projects: GitHub heatmap (`$ git log --since=…` prompt with total, cells with title tooltips and 5 buckets, commits, PRs, streak or "no active streak right now", longest streak, "Full profile →", snapshot timestamp, empty state) | `site.sections.activity`, `githubActivity`; wording stays in the template (`index.njk` lines 312-331); filters `contributionBucket`, `isoDateTime`; staggered reveal in github-heatmap.js (`#github-activity .heatmap-grid`, `.heatmap-cell`, `pre-reveal`, `is-visible`) |
| Skills: 3 marquee rows (right, left, right), icon/emoji/inline SVG (viewBox `0 0 24 24`), tooltip; items duplicated in markup for the loop | `site.sections.skills`, `skills[]` |
| Contact form (Formspree): name, `_replyto`, `_subject`, message, hidden `_next`, honeypot `_gotcha`, `#form-status`, AJAX submit states, `?success=true` message | `site.sections.contact`, `site.contactForm`; portfolio.js |
| Contact list: Email, GitHub, ResearchGate, LinkedIn | `site.socials` |

## About (`about.njk`), URL `/about/`
| Element | Source |
|---|---|
| "About Me", two paragraphs | `about.heading`, `about.intro[]` |
| Portrait | `about.portrait` |
| "Off Screen": text and photo groups in order (2 fermentation photos uncropped, 4 Niva photos), captions, inline link to an article | `about.offScreen.heading`, `about.offScreen.blocks[]` (`type: text\|photos`) |
| "Read my articles →" | `about.closingLink` |

## Articles
| Element | Source |
|---|---|
| `/articles/`: heading "Articles", "Thoughts on AI, graphics programming, and engineering", list of date, title, description, empty state "No articles yet — check back soon." | `articles/index.njk`, `collections.articles` |
| Post: "← All articles", date, title, body | `_includes/layouts/article.njk`, `articles/posts/*.md` |

## Other JS
- portfolio.js: `data-aos` fade-in on scroll, smooth scroll for `#` links, image error placeholder. It assumes the theme toggle, canvas, typing span and contact form exist on every page (it throws where they do not).
- scroll-spy.js: updates the nav indicator from home sections.
- `assets/js/{main,util,jquery.scrolly.min}.js`, `assets/css/{main,font-awesome.min}.css`, `assets/sass/`: not referenced by any page.

## Build facts for the templates
- Project posts: `work/*.md`, layout `layouts/project.njk` (to be written), URL `/projects/<slug>/`, `collections.work` newest first.
- Markdown is not processed by Nunjucks.
- Filters: `readableDate`, `isoDate`, `slugHash` (unsigned 32-bit int from a slug, for generated covers), `contributionBucket`, `isoDateTime`, `dump`.
- Fonts in `/assets/fonts/`: `sofia-sans-condensed-{latin,latin-ext}-{400,500,700}-normal.woff2`, `ibm-plex-mono-{latin,latin-ext}-{400-normal,400-italic,500-normal,700-normal}.woff2`.
- `nav` links to `/projects/`, `/research/`, `/archive/`, `/about/#contact`: those pages and `id="contact"` on About must exist or `npm test` fails.

## Never linked or already broken
- `/Curriculum/papers/*.pdf`: the three publication PDF links 404 today (files never committed). `check-site.mjs` only warns.
- `/Projects/*` downloads and several files in `images/` (for example `Filippo_Maria_visualcv_resume.pdf`) are published but linked from no page.
- ClusTEQ (until July 2026) appears only in the about text, not in `roles`.
