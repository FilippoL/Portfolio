---
layout: layouts/project.njk
title: "LadaExplorer"
description: "An offline guide to the Lada Niva: a 3D model you can see through, a graph of how the parts connect and a maintenance log."
date: 2026-10-08
topics: [React, three.js, Blender, Capacitor, Android]
kind: "Personal project"
---
LadaExplorer is a guide to the Lada Niva (VAZ-21214, the 1.7 injection) that works in a garage with no signal. It has a 3D car you can turn x-ray and pull apart, a graph of what each part connects to, a searchable copy of the manuals and a log of what you changed, when and for how much.

## The first plan

It started in October as a local web app split into six sub-projects, each with its own design: a foundation, a 3D viewer, moving mechanisms, the missing parts, a diary and a chat that knew the car. The stack was React and Vite in front, Express and SQLite behind, with a streaming chat against the Anthropic API.

The foundation, viewer and mechanisms got built. The body came from an existing low-poly model, repainted bordeaux. Hood, doors and boot were given real hinge pivots so they swing open instead of just disappearing, which was the first version's stand-in.

The problem was the inside. Searching for free, correctly licensed engine and interior models turned up very little: a battery and a steering wheel. The design for the next step concluded that searching again was pointless and the parts should be modelled by script.

One bug from that phase is worth keeping. three.js strips dots from node names when it loads a model, so `wheel.001` arrived as `wheel001` and lookups failed. The contract test passed anyway, because it read the raw file instead of going through the real loader. The fix renamed the keys and rewrote the test to load the model exactly as the app does.

## The rebuild

In December the viewer was replaced by an offline guide, and three decisions define it.

**The car is data.** One TypeScript file holds the systems, the parts, how force, fluid or signal flows through them, and the relations between parts: drives, bolts to, feeds, seals, signals. Every fact is paraphrased from a manual article listed as its source. A part's id is also the name of its 3D node, and tests check that every part has a node and every mechanical node has a part.

**The mechanical models are generated.** A Blender script builds them from primitives, laid out from the manual's descriptions. They are schematic: they show what is where and what moves, not true dimensions. Animation data travels inside the model file, so crank, rods, pistons and valves move in the app, with casings drawn see-through so you can watch.

**The manual is fetched, not shipped.** A Python script mirrors the vazbook.ru articles at build time, keeping only an allowlist of HTML tags, caching pages and pausing between requests. The text and figures belong to their owners, so the output is kept out of git and a built app is for personal use only.

The app is packaged for Android with Capacitor. The maintenance log lives on the device, exports and imports as JSON, and is validated on the way in so a bad file cannot overwrite good entries. Costs are summed in cents to avoid floating-point drift. The chat backend survives as an optional, development-only server.

## What is unfinished

Part descriptions are summaries and may be wrong, which matters for brakes, steering, suspension and fuel: check the manual before working on a car. LPG conversions are not covered. Uninstalling the app deletes the log, so export it first. And the source and licence of the original body model were never recorded, which has to be resolved before this can be shared properly.
