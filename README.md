# Portfolio

Source of [filippolibardi.co.uk](https://filippolibardi.co.uk), Filippo Libardi's personal site: AI research, graphics programming, game development projects, publications and articles. The repository dates from 2017; the site has been reworked since.

## Stack

[Eleventy](https://www.11ty.dev/) builds static HTML; the browser side is plain CSS and JavaScript. Features: a Ctrl/Cmd+K command palette, dark and light themes, a particle background, a GitHub contribution heatmap and a Formspree contact form.

## Running it

```sh
npm install
npm run serve   # http://localhost:8080
npm run build   # writes _site/
```

Some files are stored with Git LFS, so run `git lfs pull` after cloning.

## Deployment

A push to `gh-pages` builds and publishes to GitHub Pages (`.github/workflows/deploy.yml`). A daily workflow (`github-activity.yml`) refreshes `_data/githubActivity.json` using the `GH_ACTIVITY_TOKEN` secret.

## Layout

- `index.njk`, `about.njk` home and about pages
- `articles/` article list; posts are Markdown files in `articles/posts/`
- `_includes/` shared layouts
- `_data/nav.json` navigation and command palette links
- `_data/githubActivity.json` heatmap snapshot
- `assets/`, `images/` styles, scripts, images
- `Curriculum/` CV
- `Projects/` downloadable builds and documents of older projects

## Licence

`LICENSE.txt` is the Creative Commons Attribution 3.0 text. Page content and projects belong to their author.
