---
layout: layouts/project.njk
title: "TradingAgent"
description: "A research project on whether language models can make useful, checkable calls about market news, with deterministic code keeping them on a short leash."
date: 2026-11-09
topics: [Python, LLM agents, SQLite, Evaluation]
kind: "Research project"
---
TradingAgent is a research project that asks a narrow question: when news breaks, can a language model say something useful about what happens next, and can I tell whether it did? It runs on paper only. My own roadmap states the expectation plainly: after costs, the agent will most likely match or trail simply buying the index. The goal is a clean, auditable forward test and an analyst that explains itself, not an edge.

## Code first, model second

The first thing built had no model in it at all. A deterministic core came first: a validated schema for trade intents, a SQLite ledger where each event carries a hash of the previous one, a kill switch, a set of risk checks loaded from a config file, a cost overlay that makes paper fills less flattering, and an executor with a shadow mode that records what it would have done.

The rule that shaped everything is that code sizes and gates, and the model only proposes. Parameters with no sourced value are marked as trial parameters in the config, so a guess does not quietly turn into a fact.

A review pass tightened it: configuration is validated for ranges and types on load, bad market data is rejected, gaps in config fail closed, and the ledger takes its write lock before appending to the chain.

## Three designs for the brain

The first brain made one model call per news item. It saw no prices and returned a direction, a horizon, a rationale, what would invalidate it and a plain-language lesson, so that every decision could teach me something.

Then it became a panel. A cheap model screened each item, two stronger ones voted only when the screen wanted a trade, and two matching votes were required. I added a short bull and bear debate before the voters. I kept voting over a single judge because every voter then leaves a forecast that can be scored.

The third design replaced the panel with a shorter chain, routed through OpenRouter: triage, draft, rebuttal, final. The rebuttal comes from a different vendor's model, and its job is to argue the draft is wrong: already priced in, weak source, what would move the other way. Independent agents debating at length were rejected on cost, with no good evidence that it adds accuracy. This version writes calls only. Nothing places orders.

## Not trusting the inputs

News text is untrusted. It is sanitized, marked as data and never followed as instruction; decoding entities before stripping tags closes an easy way to smuggle markup into the prompt. The process that talks to models refuses to start if it can see broker keys. Each call logs the model, the provider that served it, a hash of the prompt and the token count, and changing a model or prompt starts a new trial. Results from before and after are not pooled.

Draft and final calls are scored separately against the index, and against the dumb baseline of always saying "up". Without that, a model that sounds insightful is indistinguishable from one that is.

## What broke

The news provider changed its source underneath me, so the allowlist dropped everything and the collector stored nothing. I added the new source and then a second feed, so that one vendor cannot empty the pipeline on its own. A test that compared a fixed date with wall-clock timestamps started failing once that date passed. And market data from a free feed turned out to be unreliable enough to distort sizing, including quotes with no ask at all.

The first live run of the new chain was one synthetic event: four calls, about four cents, with the cheap model rate limited twice before succeeding. I then switched the judge to a cheaper model for the test period.

## What is next

The latest addition is a small web page to watch the pipeline, pause it and cap how many events reach the judge, with every change recorded in the same ledger. The honest open item is evidence. The pipeline has not yet run through enough real sessions to measure cost or error rate, and it has nowhere near enough matured calls to judge them.
