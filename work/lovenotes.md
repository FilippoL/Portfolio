---
layout: layouts/project.njk
title: "LoveNotes"
description: "A private Android app for two people to exchange end-to-end encrypted text, voice and photo notes, with no server code at all."
date: 2025-12-10
topics: [React Native, Expo, Firebase, Cryptography, Android]
kind: "Personal project"
repo: "https://github.com/FilippoL/LoveNotes"
---
LoveNotes is an Android app for exactly two people. You write, record or photograph notes into a deck, and your partner draws a new one every fifteen minutes. Drawn notes stay in a history. The waiting is the point: it is closer to opening letters than to chatting.

## The first version

The first build, in December 2025, was Expo and React Native with Firebase behind it, and its history is mostly a fight with binary data. Encrypting a voice recording on the phone and uploading it sounds routine. It took a long run of commits through blobs, array buffers, base64 strings, temporary files and two file system APIs before settling on storing the encrypted audio directly in Firestore. Recording had its own loop of fixes, where a previous recording object that had not been released would block the next one.

## The rebuild

A year later I redesigned it around three constraints: it has to be safe for strangers to use, cost nothing to run, and never show success for something that did not persist.

**No server code.** Cloud Functions would have made pairing and drawing easier to reason about, but they need a paid plan. So the security rules carry all the logic. Every change that touches several documents is a single batched write that the rules check as a whole.

That leads to some unusual constructions. The cooldown is enforced by a record that may only move forward fifteen minutes at a time, and the body of a note is unreadable to the partner until it has been drawn, so a modified client cannot skip the wait. Rate limiting without a server works the same way: each write must also move a throttle record that only moves every twenty seconds, and the record names what it pays for, so one move cannot cover a whole batch. The limit of one hundred notes per person comes from fixed document ids.

**Keys.** Notes are sealed with TweetNaCl using a key both partners derive from each other's public keys. The private key stays in the Android Keystore. A copy encrypted with a passphrase, using scrypt, allows moving to a new phone. Losing both the phone and the passphrase means losing the notes, and that was chosen over a server that could read them. scrypt in plain JavaScript took about half a minute on the phone, so it moved to native code.

The invite carries a fingerprint of the inviter's key, so the accepting phone can verify it. The reverse direction is not covered, which would let whoever controls the database swap a key. The answer is a safety code in Settings that both partners compare once.

**Features and release.** The second pass added history, one reaction per note, photo notes that are resized until they fit, an optional fingerprint lock and local alerts. Alerts are a background check about every fifteen minutes. Real push was rejected to avoid more setup or a paid plan, so they can be late, and the app says so.

GitHub Actions runs type checks, lint, tests and the security rules against an emulator, then publishes a signed APK on every merge to main. The app checks for a newer release when it starts.

A round of review findings closed rate limit bypasses, missed alerts and plaintext files left behind on the phone. A later fix stopped the deck from handing out old notes again: it now draws only new ones.

## Limits

It is Android only, installed from the releases page. Nothing stops a stranger from creating accounts and using up the free quota; the fix would be Firebase App Check, which needs a different Firebase SDK. Alerts under battery saving, the app lock and photo notes were still waiting for a check on a real phone when the project notes were last updated.
