---
layout: layouts/project.njk
title: "Exhibitly"
description: "A two-sided marketplace connecting artists with space owners to show physical artwork in real venues. Built, not yet launched."
date: 2025-12-04
topics: [nextjs, fastapi, postgresql, google-cloud]
kind: "Personal project"
---
Exhibitly is a web platform for a simple exchange: artists have work that needs walls, and people with walls can show it. Each side has its own profile and listings. They can find each other, chat, and sign an agreement for a loan. The repository is private, and the product has not been deployed.

## Architecture

The frontend is Next.js 14 with TypeScript, Tailwind and Zustand, with English and Italian locale routing. The backend is FastAPI with SQLAlchemy and Alembic on PostgreSQL, with the pgvector extension for image similarity. Live chat and notifications run over Socket.IO.

Messages are still sent over REST and the server emits them after the database commit. That keeps one write path and one set of rules; if the real-time layer is down, only liveness is lost.

## How it grew

The first commits in December 2025 laid down authentication, profiles, listings, reviews, messaging, a matching engine and image search within days. Work resumed in March 2026 with the agreement workflow and its tests. In August I wrote a full product spec, then worked through it in phases, each with a written plan: a solid foundation, a deployable skeleton, a design system, feature completion, then marketplace and launch hardening.

## Decisions worth keeping

**Matching** is a plain scoring function from 0 to 100: dimensions 40 points, availability 20, location 20, foot traffic 10, lighting 10. Missing dimensions earn partial credit, so filtering on them in SQL would silently drop valid matches. That is why it stays in Python.

**Agreements** need two signatures and only become active when both sides have signed. Activating one takes the artwork and the wall out of circulation, and closing it puts them back in the same transaction.

**Deleting an account** anonymises the row instead of removing it. Cascading foreign keys would otherwise destroy the other person's signed agreements, chat threads and reviews.

**Image similarity** uses colour histograms stored as vectors. Raw histograms turned out brittle: two almost identical colours on either side of a bin boundary came out maximally different. A test caught it, and smoothing across neighbouring bins fixed it.

**Uploads** are decoded and re-encoded before storage. That strips EXIF data, including the GPS position a phone photo of a venue wall can carry, and discards anything appended to the file.

## What went wrong

The history has some good lessons.

Logging in through a real browser bounced you straight back to the login page. A security cookie was scoped to the API path, so the frontend code could not read it. The backend tests missed it because their client does not filter cookies by path.

Reloading any protected page logged you out. The route guard redirected before the session had been restored.

Matching crashed exactly when it mattered: database numeric values arrived as `Decimal` and were added to a float. It failed only when both sides had dimensions, which is the normal case.

The frontend container would have built successfully and been dead on arrival, with development addresses baked into the bundle because the build arguments were never declared. The build now refuses to run without them.

And CI stayed red after a large merge because the test database image lacked pgvector. The commit message says it plainly: running the same commands locally is not the same as checking CI.

## From Render to Google Cloud

The deployment was first written for Render and never connected. At the end of September it was replaced with a plan for Google Cloud: Terraform, Cloud Run, Cloud SQL, Cloud Storage, and Cloud Tasks with Cloud Scheduler in place of Redis and a worker. Stripe donations, SMS delivery, third-party analytics and Sentry came out at the same time, with email delivery and map tiles kept as documented exceptions. The API runs as a single instance with a single worker, because chat and rate limiting hold state in memory.

## What is unfinished

It has never run in production. The deployment documents list what has not been verified against a real cloud project. Phone verification is hidden until an SMS provider exists. Matching loads all candidates into memory, which is fine for a small dataset and would not be for a large one. The demo data is seeded, not real users.
