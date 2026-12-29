---
layout: layouts/project.njk
title: "Palestra"
description: "An installable, local-first workout tracker: plans, sets, rest timers, records and history in vanilla JavaScript."
date: 2026-09-25
topics: [pwa, javascript, local-first]
kind: "Personal project"
repo: https://github.com/FilippoL/palestra
---
Palestra ("gym" in Italian) is a small web app for tracking workouts. You pick a plan and a day, log each set, and the rest timer starts on its own. It installs to the home screen, works offline and keeps everything on the device. You can [try it here](https://filippol.github.io/palestra/); the interface is in Italian.

## No build, no backend

The whole app is plain HTML, CSS and JavaScript with no dependencies. `index.html` holds markup and styles, `app.js` the state, rendering and events, `data.js` the preset plans, `draw.js` the exercise illustrations and `sw.js` the offline cache. Serving the folder with any static server is enough, and GitHub Pages does that job.

State is one object saved to `localStorage`. There is no account and no server, so nothing leaves the phone unless you export it.

The service worker uses stale-while-revalidate: it answers from the cache at once and refreshes the copy in the background. The app opens immediately with no signal, and picks up a new version on a later load.

## Drawing the exercises

Instead of photos or videos, each movement is two stick-figure poses, start and finish, described as coordinates in `draw.js` and rendered as SVG with the relevant equipment. It keeps the app tiny and every drawing consistent.

## Growing the app

The first version, on 25 September 2026, had plans, weights, rest timers and history. Four days later two larger changes landed.

The first added warm-up, running, single-leg, single-shoulder and bodyweight plans. That needed more than new data. Timed sets got their own countdown that ticks the set and starts the rest. Running exercises log kilometres and minutes instead of kilos and reps, and show pace and speed. Guided warm-ups walk through each step with spoken cues from the browser's speech synthesis.

The second added export and records. A session, week, month or the full history can be shared as text or downloaded as CSV with one row per set. Calories are an estimate, based on activity values or distance and the body weight in settings. Records track the heaviest weight and an estimated one-rep max per exercise, with an alert when you beat one mid-workout.

## Not breaking existing data

With no server, every change to the data shape has to be handled on the phone. Preset plans carry a version number: when a returning user's saved version is older, only the newer plans are added, and their edits and history stay as they are. A preset that was deleted can be added back from the Tools tab.

Small things matter in a gym. The app requests a screen wake lock during a workout, uses sound and vibration for timers, and asks for confirmation before anything destructive. If saving fails, for instance because storage is full, it says so instead of losing data silently.

## What is unfinished

The history is four commits and records no bug fixes, so there is nothing to report there.

The limits come from the design. Data lives in one browser on one device: clearing site data removes it, and there is no sync, only backup export and import. The interface is Italian only. The repository has no automated tests. The cache name in the service worker is bumped by hand, which is easy to forget. Calorie and one-rep max figures are estimates and should be read that way.

The code is MIT licensed.
