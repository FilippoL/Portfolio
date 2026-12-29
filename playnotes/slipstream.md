---
layout: layouts/project.njk
title: "Slipstream"
description: "A very old two-player take on Tron, first written in C++ on plain OpenGL."
date: 2017-06-16
section: Play
sectionUrl: /play/
kind: "Browser port"
repo: https://github.com/FilippoL/MultiplayerTron
cover: /images/play/slipstream.jpg
launch: /play/slipstream/
launchLabel: Play
permalink: /play/slipstream/about/
---
This is a very old project. I keep it as it was, mistakes included.

## Context

The original, MultiplayerTron, has been on GitHub since June 2017.

## How it was built

A two-player 3D game on a custom engine, written in plain OpenGL 3.x with no additional graphics library. The rendering uses HDR and a framebuffer object. SDL2 handles the window, Assimp loads models and FMOD plays audio.

## The port

The original's media files are not in the repository, so it no longer runs as is. This is new code and art. The computer opponent, the map and the pointer to the other craft are additions.
