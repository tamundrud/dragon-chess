# R3 · The surprise coronation

This revision follows the approved storyboards on PR #38 at 224bc89. R2 is accepted. Its defender art, charge, slip and capture choreography stay unchanged.

The owner accepted both redesigned celebrations, including their artwork, choreography and original audio. [Device playback checks](../r2-r3/README.md#private-distribution-checkpoint) remain open.

## Replay walkthrough

1. Play e2–e4, e7–e5, f1–c4, b8–c6, d1–h5, g8–f6, h5×f7. Let the capture finish. Watch Fireworm sneeze the crown over Stoick’s eyes, then look for the peek, the cheer and the hug.
2. Choose **Play Again**. Play f2–f3, e7–e5, g2–g4, d8–h4. Listen for two knocks, the answering boot and the tail hit. Check that Mogadon's crown lands on the helmet and the aurora portrait stays up until **Main Menu**.
3. Replay the capture mate. Skip the attack, then Skip the coronation separately. Try Escape and touch. Listen for any trailing sounds. Rotate during the fireworks. Make sure the controls remain reachable.
4. Compare Normal (5.6 seconds), Fast (2.8 seconds), Instant, disabled animation, reduced motion and mute. Static modes go straight to the portrait without a fanfare. Try an offline relaunch after preparation.
5. Repeat g1–f3, g8–f6, f3–g1, f6–g8 twice. Expect the neutral result, locked board and existing Restart and menu controls.

## Boundaries

The game commits the final move before the presentation. Only checkmate opens a modal. The expanding ring starts at the last square projected by BoardScene. Sixteen painted poses per faction follow elapsed time, with additional timed fireworks and confetti. The controls are HTML and remain available if media fails. The sound mixes are original and local. See [art](../../../public/art/finale/PROVENANCE.md) and [audio](../../../public/assets/audio/PROVENANCE.md).

Check acting, pacing, clarity, volume and touch comfort on hardware. Automated browser captures cannot settle those questions.

## Review clips and limits

[Hooligans](Hooligans.mp4) · [Meatheads](Meatheads.mp4)

The clips show the production game in Chromium at 360 × 800. The capture advances a controlled clock in 80 ms steps. The local mate cue and faction fanfare were mixed into each clip separately. These clips illustrate staging and synchronization. They cannot measure real-time frame rate or device audio latency. They predate the final keyboard, announcement, draw and audio-loading fixes. The paintings and choreography are unchanged.

## Verification

The Compound Engineering review used local reviewers. Cross-model tools were unavailable. Follow-up changes name the result dialog for screen readers, block held Enter from triggering Play Again, stop the mate sound on early Skip, identify the fifty-move draw and avoid preloading victory music when the system requests reduced motion.

The final build passed the offline inventory audit with 107 resources and 36,075,459 installation bytes. Type checking and lint passed. Vitest passed 427 tests in 29 files. On the preceding production build, desktop Chromium passed both coronations, both capture completion paths, settings during capture, muted Skip, Fast rotation, the three static modes and repetition recovery. Phone emulation verified that both portrait and landscape controls fit and both navigation actions work. Real devices and assistive technology remain owner checks.

On the final production build, the held-Enter regression passed. A fresh key press was required to replay. Both phone projects passed touch Skip on the mating capture followed by a separate victory Skip. The offline test exceeded the original two-minute scenario limit during capture. With the combined test allotted five minutes, it passed in 2.8 minutes, including the cold service-worker responses for both the Meatheads painting and music. No production deadlines changed.

The Fireworm cancellation check first missed the stop event because Web Audio ran to completion while the test clock was paused. The test now loops only the fixture's flame sample until Skip. The isolated rerun passed, including the original stop, ambience, single-commit and Undo assertions. Game audio playback for captures is unchanged.
