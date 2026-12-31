# Motion guidelines

Status: proposal. Timing values are starting points to tune by eye. Several rules draw on [impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0).

## Principles

1. **Things persist.** An element visible before and after a change moves. It does not fade out and reappear.
2. **Motion explains.** It shows where something came from, what caused a change, or what the music is doing.
3. **Input wins.** Any animation can be interrupted, reversed or skipped. Controls work during transitions.
4. **One focal moment.** Supporting motion is quieter than the lead.
5. **Audio is sacred.** Quality drops before audio does.

## Timing

| Type | Duration |
|---|---|
| Press and hover feedback | 100 to 150 ms |
| Routine state change | 150 to 300 ms |
| Panel, page or layout change | 300 to 500 ms |
| Track change artwork moment | 500 to 800 ms |
| Profile switch | 900 to 1600 ms, interruptible |

Exits are faster than entrances. Springs drive moved objects, and curves drive opacity and colour. Bounce is a profile's choice, never a default.

## Profile switch

1. **Gather** (about 15%): secondary elements leave, shared ones lift.
2. **Travel** (about 60%): shared elements move, resize and change material. The artwork leads and others follow slightly later.
3. **Settle** (about 25%): the new profile's own elements arrive around them.

| Element | Example |
|---|---|
| Artwork | Flat cover rotates in depth, becomes a record label, the disc forms around it |
| Progress | Straight line bends into a groove or a dial |
| Title | Moves as one block. Letterforms cross-fade, because morphing between fonts reads badly |
| Transport | Icons keep their positions relative to each other as their material changes |
| Queue | Visible rows travel, the rest fades |

This sequence needs a prototype before it becomes a rule. Where a provider forbids animating artwork, the cover stays still or cuts, and the composition moves around it.

## Physical media

- A record speeds up and slows down with inertia. It never starts at full speed.
- A disc turns while music plays and stops with it. The needle and the tape show the position, and move there after a seek. (Changed in 0.4.0.0: turning the disc itself with every seek looked like a fault.)
- Lighting stays fixed while the surface turns.

## Performance

- Animate transform and opacity. Measure layout before a transition, not during it.
- One WebGL canvas at a time. The player and full screen each make their own and free it when they close.
- Nothing renders when hidden, paused or idle.
- Three quality tiers (full, balanced, light), chosen by measured frame time and overridable.
- Frame budget at 60 fps is 16.7 ms. Aim for 10 ms of our own work.

## Accessibility

- Reduced motion is a designed alternative: cross-fades, a still record, no parallax or camera moves.
- No flashing above three times per second, including visualizers.
- The in-app setting can override the system one.

## Review checklist

- What does this motion explain?
- What happens if the user clicks halfway?
- How does it look at reduced motion and on the light tier?
- Was it recorded and watched at quarter speed?
