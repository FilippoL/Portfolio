---
layout: layouts/project.njk
title: "Hilltop"
description: "A very old Unity sniping game made for an AI for Games course, built around steering behaviours."
date: 2018-04-28
section: Play
sectionUrl: /play/
kind: "Browser port"
repo: https://github.com/FilippoL/UnityHuntingGame
cover: /images/play/hilltop.jpg
launch: /play/hilltop/
launchLabel: Play
permalink: /play/hilltop/about/
---
This is a very old project. I keep it as it was, mistakes included.

## Context

The original, UnityHuntingGame, was made in Unity 2017 for an Artificial Intelligence for Games course.

## The design report

The report set the idea out like this: "a three-dimensional shooter where the character is a hunter" with a fixed position on top of a hill, seeing only through the sight. Animals wander and graze until something happens. Some stick together, and if one is alerted by a noise the others run as well. Some might chase you.

## How it was built

Animals are driven by steering behaviours (seek, wander, evade, leader-based flocking) and a finite state machine.

## The port

New JavaScript and art. Some speeds and distances are estimates, and the wind comes from a random side.
