# Dragon Chess audio provenance

All files in this directory are original audio synthesized for Dragon Chess using the original 2026-12-09 sound library workflow. Codex generated the waveforms, sound design and original music for this project. No external recordings, samples, loops, voices, scores or attribution requirements apply. The editable source and export process are in `scripts/audio/render.py`. FFmpeg encodes 44.1 kHz mono PCM as 64 kbps MP3. `SHA256SUMS` identifies each export.

| Cue files | Source and editing |
| --- | --- |
| `select`, `select_alt`, `move`, `move_alt`, `capture`, `undo` | Decaying wood resonances and filtered noise. Alternate takes vary the fundamental. |
| `menu`, `check`, `mate` | Original tuned bronze, short horn and wood motifs. The status motifs were arranged specifically for this game. |
| `victory_w`, `victory_w_fast` | Whistle, breath, sneeze, bronze clonk, synthetic laughter and a bright doubled horn fanfare. |
| `victory_b`, `victory_b_fast` | Shield taps, stomp, tail thump and low horns with a rising drum roll. Both factions have dedicated 5.6 s and 2.8 s mixes with a downbeat at 3.45 s or 1.725 s. |
| `windwing`, `dive`, `pounce`, `chirp`, `drill`, `bubble`, `glider`, `shield`, `short_air` | Filtered noise, periodic pulses and pitch envelopes layered to suggest wings, leather, wood and breath. |
| `inhale`, `ignite`, `flame`, `killer_flame` | Shaped noise and synthesized throat harmonics. The presenter can end the stream at the visual cutoff. |
| `light_hit`, `wing_hit`, `pounce_hit`, `drill_hit`, `pop_hit`, `glider_hit`, `shield_hit`, `soot_hit`, `firework_hit`, `trill` | Synthetic wood, spring, bronze and spark transients with tapered tails. |
| `harbor`, `hearth`, `lyre` | Original wind, wave/hearth accents, and an original plucked motif with live-style detuning. Each uses the full decoded buffer as its loop, with tapered or silent edges. Harbor and hearth masters are 8 s each. Lyre is 16 s. |

The owner approved the sound direction before implementation. Batch 4 and 5 candidate motion uses shared Foley timed to its existing landmarks. Pawn Foley follows the approved shield and shoulder storyboard. Production motion approval and physical-device audio acceptance are recorded separately.
