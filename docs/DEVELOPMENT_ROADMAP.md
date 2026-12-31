# Development roadmap

Status, 2026-12-31, version 0.16.0.0: stages 1 to 3 are built, with five services and five Default interfaces instead of two. Physical media, artist pages, booklets, photobooks and virtual albums exist as well. **We are between stage 3 and stage 5**, in the preparation of profiles below. What has been seen working is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). Stages end at a gate, not a date. No gate has been formally passed yet, for example a day of listening without a fault.

## Now: profile architecture

| Milestone | What | State |
|---|---|---|
| **1. Preparation** | Audit, [architecture](PROFILE_ARCHITECTURE.md), [component map](PROFILE_COMPONENT_MAP.md), [migration plan](PROFILE_MIGRATION_PLAN.md) | Done, 2026-12-31 |
| **2. Foundation** | Steps 1 to 7 of the migration plan. The Defaults look as before | Done in 0.16.0.0, 2026-12-31 |
| **3. Editorial, brief** | References, type, grid, colours, motion, landscape and portrait | Next. Needs your references |
| **4. Editorial, build** | The first profile that is not a Default | Needs milestones 2 and 3 |

**Gate for milestone 2:** a new, empty profile needs one folder and one line. Twenty changes of profile on Windows with real music and no interruption. All five Defaults unchanged. **Passed on 2026-12-31**, with YouTube Music, signed out. Changing profiles with the other services was only tested with sample data.

Y2K Chrome, Liquid Glass and Experimental come after Editorial, one at a time.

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
