---
layout: layouts/project.njk
title: "RouterTools"
description: "Command-line scripts that read and change a Vodafone Station home router, so settings no longer depend on clicking through its web UI."
date: 2026-12-29
topics: [Python, Networking, Automation, CLI]
kind: "Personal project"
---
RouterTools is two Python scripts for reading and changing a Vodafone Station from the command line. It is small, it is specific to one router model and firmware, and most of what I learned from it is about how a consumer router behaves when you talk to it without its own web page.

## Standing on someone else's login

The router has no public API. It has a web interface, and that interface loads data from JSON pages and posts forms back to them. Rather than reverse the authentication myself, I built on `aiovodafone`, the library Home Assistant uses for this router. It detects the device type, logs in, handles the CSRF dance and sends headers that look like a browser. That last part matters: the router's web server answers with a 400, or simply resets the connection, to requests that don't.

On top of the library, `router.py` offers a handful of commands:

- `devices` lists clients, connected ones first.
- `status` prints uptime, firmware, WAN and Wi-Fi details.
- `raw` reads any settings page by name.
- `fetch` and `crawl` download the UI's own files.
- `post` writes a form back to a settings page.

The crawl and fetch commands are how I find out what to send. The field names for any setting are in the page's own JavaScript, so the workflow is: download the script, read which fields it posts, replay them.

## Keeping it from doing damage

A tool that can write to a router can also take the house offline, so a few decisions are about restraint.

The crawler only issues GET requests, and it skips any path that looks like logout, reset, restart, reboot, factory, upgrade, firmware, delete or remove. It caps the number of pages it visits. The `fetch` command waits a second between requests.

Output is filtered too. A settings dump from a home router can contain Wi-Fi keys and similar, so any field whose name looks like a password, key, token or serial number is skipped or masked before it is printed. Credentials come from environment variables, never from the repository.

Writes first take the same lock the web UI takes before saving, then post the form, so the script behaves like the page it imitates.

## Static leases

The one finished write operation is in `static_dhcp.py`: reserving fixed addresses for devices. It has a wrinkle. The router saves LAN settings and the lease list in a single request. Sending only the list is not an option, so the script reads the current LAN settings back from the router, sends them unchanged, and puts the new reservation list next to them. The list replaces whatever was there.

Because of that, there is a `--dry-run` flag that prints the request body and stops. The reservations themselves live in a JSON file that is ignored by git, with an example file committed in its place.

## Quirks worth writing down

Three behaviours are recorded in the README because each one looks like a bug in your own code until you know it:

- Applying LAN changes drops the router for about twenty seconds and the reply never arrives. The client raises a disconnect error, and the only way to know whether it worked is to read the setting back.
- The reported uptime runs far slower than real time, and the reboot cause field is stale. Neither one can be used to prove the router restarted.
- Some pages, the access control list among them, return fixed placeholder data and silently ignore writes.

## What is unfinished

It has been tested on one device with one firmware version. There are no automated tests; checking a change means running it against the real router. `post` is deliberately raw: you assemble the form body yourself. And the code reaches into private methods of the underlying library to get at pages it does not expose, which means an upgrade of that library could break it. That is an acceptable trade for a script I run at home, and it would not be for anything else.
