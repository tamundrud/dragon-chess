---
title: Verified foreground installation
type: feat
status: active
---

# O3 — Verified foreground installation

## Product contract

Follow [the roadmap](../ROADMAP.md) and [offline-first plan](offline-first.md). From the production menu an adult can prepare, cancel, resume and check this browser or standalone store separately. Claim readiness only for a controlled, complete release. Keep online play available on failure. Stop for owner and physical-device review. No deployment, gameplay, asset, deadline, O4 styling, O5 decoding or O6 update changes.

## Implementation and checks

1. Extend O2 packaging with a root worker carrying the exact generated descriptor. Check the running module URL against its shell. Use Web Locks for one writer across tabs and a release-specific Cache Storage namespace. Reject automatic replacement of a complete release until O6. Claim clients on first activation, never force activation or reload. Route only known GETs from a marked release. Verify local resolution through a worker message before commit.
2. Keep acquisition in the foreground page. Rehash reusable entries, download only missing or invalid files with four bounded lanes, reject bad status, redirects, sizes and hashes. Read back all bodies, check board metadata, check control, then publish one marker. Preserve valid complete data on interruption. Surface persistence and quota outcomes, allow cancellation and repair. Check membership and identity on launch.
3. Exercise failures with deterministic units and a production server. Repeat the O1 persistent-profile experiment with the actual worker, stopped origin, eight captures and audio. Record timings, memory, bytes, failures and recovery. Review independently, fix and rerun, then check all CI projects on the draft.

## Risks

Storage eviction remains possible after any check. Unsupported contexts stay online only. Keep other releases and unrelated caches untouched. Rehearse device closure, airplane mode and storage separation before O4.
