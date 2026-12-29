---
layout: layouts/project.njk
title: "Space Planner"
description: "From my games development bachelor: a tool to organise a space, when I wanted to build something useful rather than playful."
date: 2017-06-16
section: Play
sectionUrl: /play/
kind: "Original project"
repo: https://github.com/FilippoL/RoomPlanner
cover: /images/play/room-planner.jpg
launch: /play/room-planner/
launchLabel: Open
permalink: /play/room-planner/about/
---
This is a very old project. I keep it as it was, mistakes included.

## Context

I made this during my bachelor in game development. I wanted to try building something useful rather than playful, so it is a tool to organise a space and not a game.

## What it does

From the original documentation: you choose the size of the room (at a scale of 1:50 or 1:25), the flooring, and where each object goes. Every piece of furniture has a brand and a price, the tool keeps the overall total, and you can download a picture of the finished plan.

## How it was built

It is written from scratch with the native canvas API, with no external libraries. The idea was that you could drop it into any website with a canvas tag and one JavaScript file.

The documentation was candid about its state: "This version of the tool is not completed yet; it is just the skeleton of what it could be."

## In this version

I added touch support, undo, and moving, resizing and removing furniture, and shrank the floor image.
