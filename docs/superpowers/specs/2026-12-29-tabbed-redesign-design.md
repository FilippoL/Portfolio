# Tabbed redesign

Re-engineer the site to the layout and interaction language of https://akiwip.work/projects/,
with our own code, content, logo and freely licensed fonts. Do not copy their assets or text.
Stays a static Eleventy site on GitHub Pages. No server.

## Visual language (measured on the reference, CSS px at a 3430px wide viewport; scale fluidly)
- Page bg #dedede, ink #222, 1px solid #222 rules, no radius, no shadows. 24px outer frame.
- Condensed grotesque, UPPERCASE for nav/titles (reference uses Trade Gothic Next Condensed,
  licensed: use Sofia Sans Condensed, self-hosted). Body/metadata: IBM Plex Mono, self-hosted.
- Top tab bar 60px: logo tab (~310px, slanted right edge like a folder tab), then a tab for the
  current page with a × that returns up one level. Detail pages stack a second tab
  (PROJECTS × | TITLE ×).
- Left sidebar ~310px: nav rows 60px, 20px text, active row inverted (#222 bg). Pinned at the
  bottom: "Have a project, a job or an idea in mind? Let's talk" with a boxed → button.
- The frame fills the viewport; content scrolls inside it.
- List page: full-width rows ~80px, 32px uppercase title left, ~48px greyscale thumbnail right.
  Rows fade in staggered on load. Hover (and keyboard focus) expands a row to ~470px: title and
  mono description left, tags/year/kind in a mono column in the middle, large colour image right,
  boxed "ENTER →" button flush bottom-left. On touch a tap goes straight to the page.
- Detail page: sidebar is replaced by an info column (~590px): boxed ← button, title, mono
  tags + year, kind, description, repo link. Article/post body fills the right area.
- Home: empty canvas, one large uppercase sentence (40px) bottom-left, and below a rule a giant
  outlined (stroke only) "FIL ______ LIB" spanning the width.
- About: photo column left with mono "/ caption", large uppercase paragraph bottom right,
  "ALSO ON" icon strip top right, then timeline rows (org | years + role | mono description).
- Below ~800px: sidebar collapses into a horizontal/drawer nav; everything remains reachable.

## Information architecture
Home, Projects, Articles, Research, Archive (older projects), About.
Every element that exists today must survive, restyled, possibly extended: hero text and typing
line, CV download, current roles, projects, publications, GitHub activity heatmap, command
palette, contact/social links, about text and photos, articles. Existing public URLs must keep
working (/about/, /articles/, /articles/posts/<slug>/, /Curriculum/CV.pdf, /Projects/*).

## Content model (the contract between agents)
- Essays: `articles/posts/<slug>.md`, existing front matter (layout, title, description, date).
- Project posts: `work/<slug>.md`, URL `/projects/<slug>/`, front matter:
  `layout: layouts/project.njk`, `title`, `description` (<= 30 words), `date` (YYYY-MM-DD, last
  activity), `tags` is reserved by Eleventy so use `topics: [..]`, `kind` (e.g. "Personal
  project"), `repo` (only if the GitHub repo is public), `cover` (optional, `/images/work/..`).
  No cover means the frontend generates a deterministic SVG cover from the slug.
- Structured content now hardcoded in index.njk/about.njk moves to `_data/`:
  `site.json` (name, tagline, typing phrases, intro, email, socials[], cvUrl),
  `roles.json` ([{org, years, role, description, url}]), `publications.json`,
  `skills.json` (only if present today), `archive.json` (older projects, [{title, description,
  year, image, links[]}]). Keep every current item and its text.
- Collections: `articles` (newest first), `work` (newest first).

## Non-goals
No CMS, no server, no SPA framework, no analytics, no push or deploy.
