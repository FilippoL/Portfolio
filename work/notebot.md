---
layout: layouts/project.njk
title: "NoteBot: making it run"
description: "My changes to a fork of Leo1212's Discord note taker: Docker with GPU, Gemini summaries and runtime stability fixes."
date: 2026-02-26
topics: [python, discord, whisper, docker]
kind: "Open source fork"
repo: https://github.com/FilippoL/NoteBot
---
NoteBot is a Discord bot that joins a voice call, transcribes what people say and sends a summary afterwards. It is not my project. The design and nearly all of the history belong to [Leo1212's NoteBot](https://github.com/Leo1212/NoteBot), GPL-3.0 licensed. My part is one commit on a fork, in February 2026, about getting it to run reliably.

## What was already there

Upstream built the core. When enough people are in a voice channel, the bot joins and records each speaker separately. After a stretch of silence, that speaker's audio is transcribed with a Whisper model through the Hugging Face pipeline, including a Swiss German variant. Transcripts, meetings and summaries are stored in MongoDB, and the summary is written by a GPT or local model and sent as a private message.

## Packaging

The original setup was a virtual environment, a system install of ffmpeg and a MongoDB container started by hand. I added a `Dockerfile` and a Compose file that starts the database and the bot together. The bot waits for a database health check, gets GPU access, and keeps the model cache and recordings on the host so that large models are not downloaded again after each rebuild.

## Gemini, and a summary that always arrives

I added Gemini as a third summariser next to OpenAI and local models. Because model names and SDKs move, the code tries the configured model and then a short list of alternatives, and works with whichever of the two Google SDKs is installed.

I also added a fallback that needs no model at all. If remote or local summarisation fails, or there are no transcripts, the bot writes a plain summary itself: participants, number of transcript entries, most active speakers and the last captured lines. A meeting then ends with something useful instead of an exception.

## Stability fixes

Voice connection was fragile. The handshake could come back with no encryption modes and raise an error. The bot now retries up to three times with a growing wait, then applies a 30 second cooldown per channel so that every voice state event does not start another attempt. If it cannot connect, it closes the meeting record it had just opened rather than leaving it open forever.

Transcription got a lock around the shared model pipeline, so several speakers going quiet at once take turns. A failed transcription is caught and logged, and the GPU cache is cleared, so one bad clip does not take the recorder down.

Smaller items: I cleared the forced decoder settings and moved the `transcribe` or `translate` choice to each call, so the original-language option is what controls it. Models now load before the bot logs in to Discord, instead of after it is already online. Voice events from bots are ignored before they are logged.

## A regression I left behind

Reading the diff again, moving the startup code had a side effect. Upstream called a function on startup that joins calls already in progress. In my version that call is commented out with a note that it might belong in the ready handler, and it was never put back. If the bot restarts in the middle of a meeting, it waits for the next voice state change before doing anything.

## What is unfinished

That reconnect step is the obvious one. There are also no tests, the Gemini SDK version is not pinned while most other dependencies are, and the GPU setup in Compose assumes an NVIDIA card, so a CPU-only machine needs that line removed.
