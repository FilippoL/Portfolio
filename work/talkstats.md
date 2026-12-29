---
layout: layouts/project.njk
title: "TalkStats"
description: "Turns a WhatsApp chat export into charts, awards and a shareable summary, with the analysis running entirely in your browser."
date: 2025-12-17
topics: [TypeScript, React, FastAPI, Firestore, Data visualisation]
kind: "Personal project"
repo: "https://github.com/FilippoL/TalkStats"
---
TalkStats takes a WhatsApp chat export and turns it into a report: who writes the most, when people talk, which words and emojis keep coming back, how long replies take, and a set of awards. There is also the Bestemmiometro, a very serious meter for Italian blasphemy and English swearing. No account is needed.

## Version one: a server that did the work

The first version, in December 2025, was a FastAPI backend that parsed the upload and computed everything, with a React and Recharts front end. It grew fast: emoji statistics, Italian and English interfaces, PDF export, share links that expire after an hour, merging and removing authors. Sentiment analysis went in and then came out again.

Storage was where the design kept shifting. In-memory caching was the simple choice for a stateless deployment, but sessions expired under the user on Cloud Run and needed explicit handling. It moved to Redis to keep users properly isolated, then to Firestore, with large chats split into chunks.

Some bugs from that period are instructive. The emoji endpoint crashed because the code used the `emoji` module as a dictionary key where it meant the emoji character, a one-letter fix that a test now covers. Chart spacing took an embarrassing number of commits.

## The audit

In December 2026 I went back through it. The findings were the quiet kind, where the page looks fine and the answer is wrong:

- The activity trend compared the first and second half of the message list, which are always the same size. It now compares halves of the time span.
- The parser mishandled am/pm times, day-first versus month-first dates, first lines and media messages.
- Share expiry was not stored as a real timestamp, so the database could not delete expired documents.
- The server could serve files from outside its static directory.
- The dashboard was overwriting the text of the insights in the browser.

## Version two: the chat stays with you

Then I changed the architecture. Parsing and statistics moved into TypeScript and run in the browser, for both plain text and zip exports. The server analysis was deleted. The backend now serves the site and stores share links, nothing else.

This is the decision I would keep above all the others. A chat export holds other people's words, and the best way to look after them is to never receive them. A share link stores the report numbers, with names, counts and top words but not messages, and expires after an hour. The endpoint caps the size of what it accepts and keeps the snapshot as text, because Firestore rejects some shapes of nested data.

The parser decides the date order once per file, defaulting to day first, since a single ambiguous line cannot tell you which convention it uses. The report was redesigned at the same time, with a dark theme, awards, a comparison between two periods and a shareable "Wrapped" image.

CI runs the front end and back end tests, and a push to main deploys to Cloud Run.

## What is unfinished

Export formats vary by phone and locale, and the parser covers the ones I have handled, not all of them. Stopwords exist for English and Italian only, and the swear counter is a word list, with the blind spots that implies. The README has also drifted: parts of it still describe uploads being stored on the server, which stopped being true with the move to the browser. That is the next thing to fix.
