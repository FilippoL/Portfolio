---
layout: layouts/project.njk
title: "SmartBulb"
description: "A GNOME top-bar control for a Tapo L530 colour bulb, talking to it over the local network."
date: 2026-12-04
topics: [python, gnome-shell, home-automation]
kind: "Personal project"
repo: https://github.com/FilippoL/SmartBulb
cover: /images/work/smartbulb.png
---
SmartBulb puts a TP-Link Tapo L530 colour bulb in the GNOME top bar. The menu has a power switch, brightness and colour temperature sliders, a colour wheel, and a "Follow daylight" switch that dims the bulb after sunset. After setup, commands go over the local network rather than through the Tapo cloud.

## Two pieces

There is a small Python command-line tool, `bulb.py`, built on [python-kasa](https://github.com/python-kasa/python-kasa), and a GNOME Shell 46 extension that calls it. The CLI takes commands such as `on`, `brightness`, `temp`, `color` and `daylight`, and prints the bulb state as JSON after every one. That JSON is the whole interface between the two halves: the extension runs a subprocess, parses the reply and updates its switch, sliders and wheel.

The split means the device logic can be tried from a terminal without touching the desktop. When the menu says "Bulb unreachable", the first troubleshooting step is to run `bulb.py state` by hand and read the real error.

## Getting it to talk

The awkward part is authentication. Recent Tapo firmware logs in with a protocol called TPAP, which python-kasa 0.13.0 does not support. Turning on Third-Party Compatibility in the Tapo app makes the bulb accept KLAP, which the library does support. That switch is the first step in the README, because nothing else works without it, and a firmware update can flip the bulb back.

The second problem was latency. Letting the library discover the device takes about ten seconds. `bulb.py` passes a fixed KLAP connection config instead, which brings a call down to roughly 0.6 seconds.

## Living with a 0.6 second call

That number shaped the extension. A slider emits a change for every pixel of movement, so sends are debounced: nothing goes out until the slider has been still for 300 ms. Commands are also chained on a promise queue and run one at a time, so a later command cannot land before an earlier one.

The state is re-read every time the menu opens, so changes made from the phone app show up. While syncing from that state the extension sets a flag, so that moving its own sliders programmatically does not send the values straight back to the bulb. The wheel is drawn with Cairo as 360 thin wedges: hue around the circle, saturation from white in the centre to full colour at the rim. The colour is sent when you release, or when you drag off the wheel, so a pick is never left half done.

## Follow daylight

The schedule works like f.lux, but only for brightness. Every five minutes `bulb.py daylight` computes the sun's elevation with the NOAA approximation, from a latitude and longitude kept in a local `.env` file. Above 6 degrees the bulb sits at 100%, below -6 degrees at 30%, with a linear ramp in between.

Computing it locally avoids a network call, and GNOME's own sunrise data is only available with location services switched on. City-level coordinates are plenty.

Two small rules keep it from being annoying. The command does nothing if the bulb is off. And moving the brightness slider by hand turns the schedule off, so a manual choice is not undone five minutes later.

`test_daylight.py` is a handful of assertions: solar noon elevation in Rome at both solstices, a night value, a known sunset time and the three brightness cases. It runs with plain Python.

## Credentials

The bulb needs the Tapo account email and password for local authentication. They live in a `.env` file that is git-ignored, and the README says to `chmod 600` it because the password is in plain text. That is the weakest point of the setup, stated rather than hidden.

The extension finds `bulb.py` and its virtual environment by following its own symlink back into the project, which is why the install instructions say to link the folder and not copy it.

## What is left

The history is short, a single day of commits: project setup, CLI, extension, documentation, then colour and the daylight schedule. It has no record of bugs fixed after the fact, so I will not invent any.

The limits are clear enough. It was tested on one bulb model (L530E, hardware 3.0, firmware 1.4.4) on Ubuntu 24.04 with GNOME 46 on Wayland. Other GNOME versions are untested. It controls one bulb, at a fixed address, and the schedule levels are constants at the top of `bulb.py` rather than settings in the menu.
