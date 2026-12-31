# TAORUS on Linux

TAORUS comes as an **AppImage** for 64-bit Intel and AMD computers. It brings its own web view and audio parts, so the same file works on different systems.

## Install, update, remove

The line with `curl` is on the page **Releases** of the repository and in the [README](../README.md#install-on-linux). It downloads the AppImage, compares its checksum, and unpacks it into `~/.local/share/taorus-app`. It asks for no password and changes nothing outside your home folder.

- **Update:** run the same line again.
- **Remove:** the same line with `| sh -s -- --remove`. Settings and sign-ins stay.
- **Without the script:** download the `.AppImage`, make it executable and open it. This needs FUSE. The script does not.

## What it needs

- glibc 2.39 or newer: Fedora 40, Ubuntu 24.04, Debian 13, or a current Arch and its relatives. The script checks this.
- Graphics libraries of the system (`libEGL`, `libGLESv2`, `libGL`). A normal desktop has them. The script says so if one is missing.

## What works

| Service | On Linux |
|---|---|
| YouTube Music | Plays, tested signed out |
| Deezer | Samples of 30 seconds were heard signed out. Whole songs with an account: not tested |
| TIDAL, Spotify, Apple Music | Pages open. **Whole songs will probably not play**, because these services need a copy protection (Widevine) that the Linux web view does not have |

## What was tested

2026-12-31, version 0.16.0.0, built on Ubuntu 24.04. In Fedora 45 and Ubuntu 24.04, in a container with a virtual screen and a virtual sound card: install with the script, first page, home, playing from YouTube Music, sound measured on Fedora. **Not tested:** a real desktop with a graphics card, Wayland, signing in, other systems.

## How a release is made

`.github/workflows/linux.yml` runs when something reaches the branch `main`. If the number in `VERSION` has no release yet, GitHub tests the source, builds the AppImage and creates the release. To make the next one, raise the version (`node scripts/version.mjs set 0.17.0.0`), add it to the changelog and push.
