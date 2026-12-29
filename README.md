# Filippo Libardi - Portfolio Website

Modern, responsive portfolio showcasing AI research, graphics programming, and game development work.

## 🚀 Live Site

Visit the portfolio at: [filippolibardi.co.uk](https://filippolibardi.co.uk)

## 📋 Overview

Static site built with Eleventy and deployed to GitHub Pages. Fonts (Sofia Sans Condensed, IBM Plex Mono) are self-hosted from the `@fontsource` packages.

## ✏️ Editing content

| What | Where |
|---|---|
| Name, intro, socials, section headings, contact form, footer | `_data/site.json` |
| Current roles, publications, skills | `_data/roles.json`, `publications.json`, `skills.json` |
| Older projects (listed under /projects/) | `_data/archive.json` |
| About page text and photos | `_data/about.json` |
| Navigation and command palette | `_data/nav.json` |
| Essays | `articles/posts/<slug>.md` |
| Project posts, served at `/projects/<slug>/` | `work/<slug>.md` |
| GitHub heatmap | `_data/githubActivity.json`, written by `scripts/fetch-github-activity.mjs` |

## 🛠️ Local development

```bash
npm install
npm run serve   # http://localhost:8080
npm test        # build, then check internal links and legacy URLs
```

## 🚀 Deployment

A push to `gh-pages` runs `.github/workflows/deploy.yml`, which runs `npm test` and publishes `_site/`. `github-activity.yml` refreshes the heatmap data daily and triggers the same deploy.

## 📝 License

Portfolio template structure: Custom design
Content & Projects: © 2026 Filippo Maria Libardi

## 👤 Contact

- **Email**: pippo.libardi@gmail.com
- **GitHub**: [@FilippoL](https://github.com/FilippoL)
- **ResearchGate**: [Filippo Libardi](https://www.researchgate.net/profile/Filippo-Libardi)
- **LinkedIn**: [Filippo Libardi](https://linkedin.com/in/filippo-libardi)

---

Built with ❤️ for AI and graphics programming • Last updated: January 2026
