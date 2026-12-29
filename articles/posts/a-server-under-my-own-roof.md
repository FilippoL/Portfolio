---
layout: layouts/article.njk
title: "A Server Under My Own Roof"
description: "Self-hosting is where my arguments about decentralisation, repair, fermentation and value meet one real machine, limits included."
date: 2026-10-18
---
I have spent a fair amount of writing on decentralisation from the comfortable side, the side where you draw diagrams. This autumn I set up a server at home, and now some of the diagram has fans, disks and an electricity bill.

It is one ordinary Linux machine built from desktop hardware. Each application runs in its own container, described in text files, so I can read what is running and rebuild it without relying on memory. The whole map fits on a phone screen:

```text
my phone and laptop  other Mastodon servers
         |                     |
         +-----------+---------+
                     |
            single access layer
                     |
   +-----------------------------------+
   | one home server                   |
   |                                   |
   |  apps in containers:              |
   |   - Immich (photos)               |
   |   - Mastodon (one person)         |
   |   - status dashboard, shown       |
   |     on an old phone               |
   |                                   |
   |  server disks                     |
   |        |  nightly copy            |
   |        v                          |
   |  second disk (same machine)       |
   +-----------------------------------+
```

None of this is exotic. Other people wrote the software and gave it away. My part is choosing it, wiring it together and looking after it.

## Where the power sits

I [argued before](/articles/posts/power-of-decentralisation/) that topology shapes incentives, and that the real question is who has to ask permission from whom. For my photos the answer has changed. Immich does the job I would otherwise give to Google Photos or iCloud, and the files sit on a disk I can touch. For those copies, nobody else gets to rewrite the terms.

Posting is different, because [a node alone is nothing](/articles/posts/a-node-alone-is-nothing/). My Mastodon instance has one owner and is only interesting because it talks to other servers. That is the [federated option](/articles/posts/centralised-federated-or-peer-to-peer/), untidiness included. I wrote then that usage still gravitates to a few big instances, and adding a tiny one does not change that.

It is also not the direct line I described in [No Point Stands Alone](/articles/posts/no-point-stands-alone/). A message a server can read is not private, and private mentions on Mastodon are not end-to-end encrypted. I control the server at my end, but not the one at the other.

Nor does federation settle how people behave. I once noticed that [a feature means whatever the crowd decides it means](/articles/posts/reactions-werent-built-for-this/). My own server lets me set the rules of my corner, while the habits of the wider network still arrive through the door.

## Not a swarm

[Torrents](/articles/posts/what-torrents-already-proved/) survive because no single machine matters. My server is the opposite: a single machine that matters a great deal. One power cut, one dead disk or one bad update from me takes it all down. In its first weeks it dropped off the network for hours, and no principle brought it back. Another time the applications started before the disks were ready and came up looking at empty folders.

The nightly copy helps against a failed drive or my own mistakes. The second disk is in the same machine, so it does not help against theft, fire or a power surge that takes everything, and it does not cover everything on the server. I also still depend on other companies for my connection, my domain and my email.

What I gain is a smaller blast radius. In July 2024 a faulty CrowdStrike update disrupted [about 8.5 million Windows devices](https://blogs.microsoft.com/blog/2024/07/20/helping-our-customers-through-the-crowdstrike-outage/). In October 2025 an automated DNS fault in one database service in one Amazon region set off [some fourteen hours of disruption](https://aws.amazon.com/message/101925/). A month later [a database permissions change](https://blog.cloudflare.com/18-november-2025-outage/), with no attacker involved, took down much of Cloudflare's core traffic for hours. My failures are mine and small.

Some losses are aimed at you alone. In 2022 the New York Times reported on a father whose Google account was disabled after he photographed his sick toddler for a doctor. Police found no crime, and [Google still did not restore it](https://9to5google.com/2022/08/22/google-locked-account-medical-photo-story/). In 2024 Google Cloud accidentally deleted the private cloud of the Australian pension fund UniSuper, because [a parameter had been left blank](https://cloud.google.com/blog/products/infrastructure/details-of-google-cloud-gcve-incident). Backups that survived, including ones made with third-party software, were key to recovery. Keep a copy that does not share the fate of the original. My second disk only partly passes that test.

## Things you can open, cultures you tend

A server is not my [Lada Niva](/articles/posts/old-things-built-to-last/). It is layers of complex software I could never trace by hand. What carries over is that I am allowed to look. The configuration is there to read, and when something breaks there is a cause I can go and find.

It is closer still to [fermentation](/articles/posts/fermentation-is-living-culture/). You set the conditions, pay attention and accept that some batches die. A backup you have never restored is like a jar you have never opened: you are only assuming it is fine.

## Who keeps the value

Writing about [cocoa farmers](/articles/posts/cocoa-without-chocolate/), I concluded that what matters is who owns the step where the margin is. The stakes there are far harsher than anything involving my holiday photos, but the question travels. A platform holding your pictures and posts owns the step where they become a subscription, a feed or a product. At home I own that step, and pay for it in hardware, electricity and evenings.

That leaves a question I raised about [inheritance](/articles/posts/inheritance-as-a-smart-contract/): who holds the key when I no longer can? A server only I understand is a poor thing to leave behind. I have not solved that. Text files that describe each application are a start, but they help only someone who knows how to read them, and knows where the photos are.

Not everyone should run a server. But it matters that some can, so that families, schools and clubs have someone nearby who knows how, and that software and protocols stay open enough to allow it. It is like cooking: you can still eat out, but a town where nobody can make a meal is in trouble when the restaurants close.

If you want to start, export a copy of the thing you would most hate to lose. Then bring one service home, keep the old one until you trust the new one, and practise restoring before you need to.
