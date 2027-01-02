# Development roadmap

Status, 2026-12-31, version 0.16.0.0: stages 1 to 3 are built, with five services and five Default interfaces instead of two. Physical media, artist pages, booklets, photobooks and virtual albums exist as well. **We are between stage 3 and stage 5**, in the preparation of profiles below. What has been seen working is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). Stages end at a gate, not a date. No gate has been formally passed yet, for example a day of listening without a fault.

## Now: profile architecture

| Milestone | What | State |
|---|---|---|
| **1. Preparation** | Audit, [architecture](PROFILE_ARCHITECTURE.md), [component map](PROFILE_COMPONENT_MAP.md), [migration plan](PROFILE_MIGRATION_PLAN.md) | Done, 2026-12-31 |
| **2. Foundation** | Steps 1 to 7 of the migration plan. The Defaults look as before | Done in 0.16.0.0, 2026-12-31 |
| **3. Editorial, brief** | References, type, grid, colours, motion, landscape and portrait. [Brief](profiles/EDITORIAL_DESIGN_BRIEF.md), [references](profiles/EDITORIAL_REFERENCE_ANALYSIS.md), [screens](profiles/EDITORIAL_SCREEN_SPECIFICATION.md), [motion](profiles/EDITORIAL_MOTION_SPECIFICATION.md), [plan](profiles/EDITORIAL_IMPLEMENTATION_PLAN.md) | Direction approved 2026-12-31, with colour from each record |
| **4. Editorial, build** | The first profile that is not a Default | Prototype of the album page in 0.17.0.0, [explained here](CHANGES_0.17.0.0.md). The rest waits for its review |

**Gate for milestone 2:** a new, empty profile needs one folder and one line. Twenty changes of profile on Windows with real music and no interruption. All five Defaults unchanged. **Passed on 2026-12-31**, with YouTube Music, signed out. Changing profiles with the other services was only tested with sample data.

**GitHub:** 0.16 was the first public version. 0.22 is the next one, uploaded as a test version.

### Y2K Chrome

| Milestone | What | State |
|---|---|---|
| **1. Research and plan** | [Brief](profiles/Y2K_CHROME_DESIGN_BRIEF.md), [references](profiles/Y2K_CHROME_REFERENCE_ANALYSIS.md), [materials](profiles/Y2K_CHROME_MATERIAL_SYSTEM.md), [hearts](profiles/Y2K_CHROME_HEART_SYSTEM.md), [motion](profiles/Y2K_CHROME_MOTION_SPECIFICATION.md), [physical media](profiles/Y2K_CHROME_PHYSICAL_MEDIA_DESIGN.md), [plan](profiles/Y2K_CHROME_IMPLEMENTATION_PLAN.md) | Written 2027-01-01. Revised after the second set of references |
| **2. Direction** | Review of the documents and [sketches](profiles/y2k-studies/README.md) | Approved on 2026-12-31, with the [second version](profiles/y2k-studies/README.md) of the sketches |
| **3. Prototype** | Background, chrome, one heart, glass, one liquid transition, measured on a real computer | Built in 0.19.0.0, [explained here](CHANGES_0.19.0.0.md). Measuring comes next. Holographic glass is not in it yet |
| **4. Build and check** | Pages, player, packaging, full screen, Linux | Not started |

Editorial stays open beside it: its album page, readable titles and movement are built, the rest of its pages wait for review.

### Experimental

| Milestone | What | State |
|---|---|---|
| **1. Research and plan** | [Brief](profiles/EXPERIMENTAL_DESIGN_BRIEF.md), [references](profiles/EXPERIMENTAL_REFERENCE_ANALYSIS.md), [screens](profiles/EXPERIMENTAL_SCREEN_SPECIFICATION.md), [motion](profiles/EXPERIMENTAL_MOTION_SPECIFICATION.md), [physical media](profiles/EXPERIMENTAL_PHYSICAL_MEDIA_DESIGN.md), [plan](profiles/EXPERIMENTAL_IMPLEMENTATION_PLAN.md) | Written 2027-01-01 |
| **2. Direction** | Review of the documents and [studies](profiles/experimental-studies/README.md) | Approved on 2027-01-01 |
| **3. Prototype** | Signs, player plate, album page, full screen, measured | Built in 0.23.0.0, [explained here](CHANGES_0.23.0.0.md). Its review comes next |
| **4. Build and check** | Other pages, printed things, options | Not started |

Editorial, Y2K Chrome and Experimental are complete since 2027-01-01. All five music services are integrated.

### Liquid Glass

Built in 0.24.0.0. [Direction](profiles/LIQUID_GLASS.md).

### Neumorphism

Built in 0.25.0.0, complete since 2027-01-02. [Direction](profiles/NEUMORPHISM.md).

### Material 3 with a twist

Built in 0.26.0.0. [Direction](profiles/MATERIAL.md).

## Stage 0: Decide and de-risk

- Direction is decided: an unofficial client. The playback method (D1) was approved on 2026-12-27, with small tests first. Other decisions are in [ARCHITECTURE.md](ARCHITECTURE.md#decisions-needing-approval).
- Run the tests in [INTEGRATION_OPTIONS.md](INTEGRATION_OPTIONS.md#tests-that-settle-this) and the rendering tests in [TECHNICAL_RESEARCH.md](TECHNICAL_RESEARCH.md#tests-to-run-before-committing).
- Create the git repository, preferably **outside OneDrive**. Sync clients can lock or conflict with `.git` and build folders.
- Choose a licence.

**Gate:** shell chosen from measurements, playback route settled.

## Stage 1: Foundation

- Rust workspace, typed command and event boundary, continuous integration on three systems.
- Capability and policy model, with a fake provider for tests.
- YouTube Music adapter over the background player, queue, media keys. It comes first because it needs no DRM test to pass (assumption, checked in stage 0).
- Plain development interface with no styling ambitions.

**Gate:** plays a YouTube queue for a day without a fault. The core runs without the interface.

## Stage 2: First default interface (TIDAL-inspired)

- Screenshot study, brief, then design in landscape and portrait.
- Home, search, album, artist, playlist, queue, now playing.
- TIDAL adapter over the background player: search, library, credits, lyrics, playback.

**Gate:** you would choose to use it. The interface correctly hides or explains what TIDAL does not provide.

## Stage 3: Second default interface (YouTube Music-inspired)

- The second profile, built without changing the core.
- First version of the stage engine: switching between the two profiles.

**Gate:** both profiles work with both providers. If the core needed profile-specific changes, fix that before moving on.

This completes the first milestone.

## Stage 4: Depth

- Last.fm. (Playlist editing and synced lyrics are already built.)
- Cinematic profile switching at full quality. Decision P4 in the profile architecture.

## Stage 5: First profile of our own: Editorial

Prepared by the milestones above.

- One profile only, from your references, from brief to finish.
- It should break the layout assumptions of the first two. That is its purpose as a test.

## Later

Discord, more profiles, equaliser and visualizers where audio is readable, statistics, MCP. Third-party profiles only after a security design.

## Risks

| Risk | Impact | Response |
|---|---|---|
| A service blocks or objects to the client | Adapter stops or must be removed | Adapters are separate, optional and quick to update |
| A user's account is suspended | Harm to users | Clear warning before sign-in, no ad blocking or downloading, test with secondary accounts |
| A website redesign breaks an adapter | Playback stops until fixed | Small adapters, daily automated check |
| WebKitGTK is too slow or unstable | Core promise fails on Linux | Test first, shell is replaceable |
| Visual ambition outruns capacity | Nothing ships | One profile at a time, each with a gate |
| Provider rules change | Features break | Recheck terms at the start of each integration |
| Contributor or user expects downloads or ad blocking | Legal exposure | State the non-goals in the README |
