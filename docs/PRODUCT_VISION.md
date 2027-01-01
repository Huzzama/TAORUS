# Product vision

Working name: TAORUS (not final). Status: draft for review, 2026-12-27.

## What it is

An open-source desktop music client whose main feature is how it looks, moves and feels. It connects to music sources people already use and presents them through radically different visual profiles. It is a third-party client, in the family of SONE and YouTube Music Desktop. It is not a streaming service, does not build a catalogue and does not replace TIDAL or YouTube Music. Users connect the accounts and subscriptions they already have.

## The experience

One application, one account, one library, and several radically different ways to be inside it:

- **TIDAL Default** and **YouTube Music Default**: familiar starting points, and the first milestone.
- **Y2K** (later): liquid 3D hearts, chrome, iridescent surfaces, fluid motion.
- **Editorial** (later): driven by typography.
- **Minimal** (later): restraint, composition and precise motion.

Each should feel like a different application while sharing the same playback, library and state. The later profiles are examples of where this goes, not work to start now.

## Who it is for

People who care about album art, physical media and interface craft, and who find the standard streaming clients interchangeable. Linux users are the first audience, because official desktop clients are weakest there. This audience is an assumption; no user research has been done.

## What makes it different

1. **Profiles are complete interfaces.** Each defines its own layout, navigation, typography, materials, motion and interaction. A profile is not a colour theme.
2. **Changing profile is an event.** The cover, title, controls and queue keep their identity and travel to their new form.
3. **Music has a physical presence.** Vinyl, CD and cassette objects are generated from the music being played.
4. **The interface is honest.** It shows only what the active source can really do.

## Principles

- The visual experience is the product, and it must never make playback less reliable.
- Local first: no server of ours, no paid infrastructure, no telemetry by default.
- No provider and no profile is privileged in the core.
- Portrait and landscape are both designed, not one adapted from the other.
- Accessibility holds in every profile, including the experimental ones.

## The main tension

The research found a conflict between this vision and the providers' published rules. TIDAL's design guidelines say not to crop, animate or overlay album artwork, not to synchronise content with moving images, and not to show TIDAL content beside similar services. Its developer terms bar products that function substantially the same as TIDAL. YouTube and Spotify have related rules. Details and sources are in [PROVIDER_CAPABILITIES.md](PROVIDER_CAPABILITIES.md).

The features most central to this product (artwork that transforms, procedural vinyl made from covers, visualizers) are the ones most restricted on official streaming APIs. On 2026-12-27 the owner settled this by choosing to build an unofficial client, like SONE and YouTube Music Desktop. That frees the design but carries terms and account risks, described in [INTEGRATION_OPTIONS.md](INTEGRATION_OPTIONS.md).

## First milestone

As requested: a solid, extensible foundation with working TIDAL Default and YouTube Music Default experiences.

What the research supports today: all of it in principle, using each service's web player in the background. TIDAL on Linux depends on DRM support in the desktop shell.

## Not goals

- Downloading or recording streams, or bypassing DRM, ads or subscriptions.
- Showing an official website inside a window and calling it a client. Official players may run in the background, but the interface is ours.
- Passing as an official TIDAL or YouTube product.
- Many profiles before the foundation works.
