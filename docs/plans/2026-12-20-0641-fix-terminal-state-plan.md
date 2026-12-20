---
title: Enforce terminal positions in Dragon Chess
type: fix
status: completed
date: 2026-12-20
---

# Phase 8B terminal positions

[Phase 8A](../reviews/phase-8a-qualification.md) recorded play continuing after Draw. Keep chess.js adjudication, terminal Undo UI policy and controller Undo semantics. Leave release on hold.

1. Reproduce the two knight cycles and e2–e4 on the unchanged controller and production browser build. Verify the first return is playable and the second declares Draw. Retain red evidence.
2. Guard move discovery, preparation and direct commits using chess.js game-over state. Keep the transient attack lock separate so Restart still works. Apply terminal status to board input before selection, sound or attack preparation.
3. Check complete state and feedback across all five endings with controller and manager tests. Exercise mouse and touch, Restart and New Game independently, including a successful opening move after each.
4. Run the test plan's local gates, independent review, corrective tests and the unchanged GitHub matrix. Record evidence and limitations in the draft PR. Leave artwork and startup performance to separate work.
