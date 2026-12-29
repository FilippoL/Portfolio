---
layout: layouts/project.njk
title: "Five by Five"
description: "A very old shooter for the BBC micro:bit, played on twenty-five lights and steered by tilting the board."
date: 2017-06-16
section: Play
sectionUrl: /play/
kind: "Browser port"
repo: https://github.com/FilippoL/MicroBitShooter
cover: /images/play/five-by-five.jpg
launch: /play/five-by-five/
launchLabel: Play
permalink: /play/five-by-five/about/
---
This is a very old project. I keep it as it was, mistakes included.

## Context

The original, MicroBitShooter, dates from when my degree introduced me to microcontrollers. It has been on GitHub since June 2017.

## How it was built

Written with the micro:bit Python API. You tilt the board to move your pixel on the 5x5 display and press A or B to shoot the falling enemy. Each hit scores a point and makes the enemies faster, and the game ends if you collide with one. A separate script was used to calibrate the accelerometer.

## The port

The version here simulates the board in JavaScript.
