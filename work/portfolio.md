---
layout: layouts/project.njk
title: "This Portfolio"
description: "From hand-uploaded HTML in 2017 to an Eleventy site with a scheduled activity snapshot and a tabbed redesign."
date: 2017-06-16
topics: [eleventy, github-pages, design]
kind: "Personal project"
repo: https://github.com/FilippoL/Portfolio
---
This site is the oldest repository I still work on. The first commits are from June 2017 and are mostly "Add files via upload" and "Delete pic01.jpg": a static page managed through the GitHub web interface, followed by a long run of attempts at getting the `CNAME` file right.

## The early years

Later that summer the page grew boxes, images and new projects. After that it was touched in bursts: a restyle in late 2018, project additions, an ontology section that was added and removed the same day in 2019, then CV updates until 2021. In January 2026 I rebuilt it with a new design and a GitHub activity widget, and dropped a lot of weight on the way, including a Unity WebGL build and old IE stylesheets.

## Moving to Eleventy

In September 2026 I wrote a design spec and an implementation plan before touching the code. The goal was to go from one page with anchors to a few real pages without a client-side framework or a heavy build step. [Eleventy](https://www.11ty.dev/) fit: it compiles templates to plain HTML, so the navigation and layout live in one place and the output is still static files on GitHub Pages. The existing `assets`, `images`, `Curriculum` and `Projects` folders are passed through untouched, so old links keep working.

That round added separate Home, About and Articles pages, a Cmd/Ctrl+K command palette with a tappable button for touch devices, and a near-monochrome look with a monospace accent. A GitHub Actions workflow builds and deploys on every push to the `gh-pages` branch.

## The activity heatmap

This part took two attempts. The first replaced a list of repository cards with a contribution heatmap built in the browser from GitHub's public Events API. It only saw public pushes from roughly the last 90 days, so private work was missing.

The second version moved the work server-side. A scheduled Action runs once a day, queries the GraphQL `contributionsCollection` API with a read-only token, and commits a JSON snapshot of the last 91 days to `_data/`. Eleventy renders the grid and streak counts at build time. There is no client-side request, no rate limit to hit, and it works with JavaScript disabled. The script only adds a staggered reveal on top, using `setTimeout` because `requestAnimationFrame` could stall in a background tab.

Then it failed quietly. A push made with the default `GITHUB_TOKEN` does not trigger other push workflows, so the daily snapshot was committed and the site never rebuilt. The fix was to give the deploy workflow a manual trigger and have the activity workflow call it explicitly, only when the data actually changed.

## The tabbed redesign

The latest round is a larger change. The layout and interaction language follow [akiwip.work/projects](https://akiwip.work/projects/), with my own code, content and logo and freely licensed fonts. The spec sets these rules:

- A flat grey page, one-pixel rules, no radius and no shadows.
- A top tab bar where each page opens as a tab you can close to go up a level, and a left sidebar that collapses on narrow screens.
- Sofia Sans Condensed for titles and IBM Plex Mono for text, both self-hosted.
- A project list of full-width rows that expand on hover or keyboard focus. On touch, a tap goes straight to the page.
- A home page reduced to one large sentence and an outlined name spanning the width.

The information architecture becomes Home, Projects, Articles, Research, Play and About. The constraint I care most about is that everything already there has to survive, restyled: the typing line, CV download, roles, publications, heatmap, command palette, contact links, photos and articles. Existing public URLs must keep working.

Content also moves out of templates. Roles, publications and archived projects go into `_data/` files, and write-ups like this one become Markdown files with a small front matter contract. A project without a screenshot gets an SVG cover generated deterministically from its slug.

It stays static: no CMS, no server, no SPA framework and no analytics.

## What is unfinished

Some images in the archive are still served at their original size. The older history also leaves some clutter, such as large project archives committed directly to the repository.
