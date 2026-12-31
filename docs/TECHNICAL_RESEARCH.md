# Technical research

Checked 2026-12-27. Desk research, except where [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) reports a test. Provider findings are in [PROVIDER_CAPABILITIES.md](PROVIDER_CAPABILITIES.md), and the playback method in [INTEGRATION_OPTIONS.md](INTEGRATION_OPTIONS.md).

Labels: **Confirmed** (official source or code), **Reported** (third party), **Assumption** (our judgement, needs a test).

## Verdict

| Question | Answer |
|---|---|
| Rust core | Good fit. Adapters, storage and system integration all have maintained crates |
| Tauri 2 | Possible. Linux rendering and in-window playback both need a test before we commit |
| Tauri 2 with DRM streaming in the window | Not a safe bet on Linux |
| Sophisticated animation and 3D | Feasible in WebGL2 on all targets. WebGPU cannot be required on Linux yet |

## Desktop shell

Tauri uses the system's web view: WebView2 on Windows, WKWebView on macOS, WebKitGTK on Linux. We would therefore ship to three rendering engines, and our primary platform has the riskiest one.

**Linux evidence**
- Tauri [documents](https://v2.tauri.app/develop/debug/linux-graphics/) blank windows, resize flicker and crashes, and a silent WebGL slowdown on some setups, with workarounds that can disable the fast rendering path. (Confirmed)
- WebKitGTK is improving. Version 2.54 made a new Skia-based compositor the default, and [Igalia](https://speakerdeck.com/mariospr/igalia-and-webkit-status-update-and-plans-2026) reports large MotionMark gains on a Raspberry Pi 4. (Confirmed as their claim)
- One team [left WebKitGTK](https://blogs.lupyd.com/blog/tauri-webrtc-video-calls-linux-cef/) for a bundled Chromium, mainly for WebRTC, which we do not need. Their Linux package is about 207 MB. (Reported)

| Shell | For | Against |
|---|---|---|
| **Tauri 2, system web view** (stable, 2.13.1) | Small, Rust-native, stable | Three engines, Linux graphics risk, no dependable Widevine on Linux (Assumption: we found only third-party reports) |
| **Tauri 3 with Chromium (CEF)** | One engine everywhere, Rust-native | [Alpha](https://dev.to/ahmadazimi/tauri-v3-alpha-explained-decoupled-webview-runtimes-wry-vs-cef-and-the-v2-migration-guide-51dj), no release date, large package, we own Chromium security updates. Widevine support unverified |
| **Electron, castLabs build** | One mature engine. [Widevine works on Windows, macOS and Linux](https://github.com/castlabs/electron-releases) | Large, Node main process beside a Rust core. DRM adds signing steps on Windows and macOS |
| **Native Rust UI (wgpu)** | Full GPU control | We would build text, accessibility and layout ourselves. YouTube's player still needs a web view |

**Proposal, updated 2026-12-27:** Tauri 2 stays preferred. SONE shows it can carry a serious client on Linux, at the cost of a patched WebKitGTK. TIDAL's web player needs Widevine, so Linux may need a small Electron helper for TIDAL. Decide after the tests, and keep the Rust core free of Tauri types, so the shell can be replaced. Run the rendering spike first. If Linux fails, compare Tauri 3 with CEF against Electron. If TIDAL grants full playback with DRM, revisit the shell at that point.

## Rendering

- **WebGL2** is the baseline. (Assumption: available in all three web views; the spike must confirm it is hardware-accelerated.)
- **WebGPU:** in Chrome it is on by default on Windows and macOS, and on Linux only for some Intel and NVIDIA setups. Safari has it from macOS 26. [Reported](https://www.utsubo.com/blog/webgpu-threejs-migration-guide). We found no confirmation for WebKitGTK. Use it later as an enhancement.
- **three.js** (MIT) is the most complete 3D option. Its WebGPU renderer is still called experimental in the manual, and custom GLSL does not run on it. Use the WebGL renderer now.
- **Compositing limit** (Assumption): WebGL cannot sample live HTML, so real refraction of interface content needs that content drawn in the canvas. Glass-style profiles must be designed with this in mind.

| Library | Role | Verdict |
|---|---|---|
| three.js | Vinyl, CD, cassette, lit scenes | Use |
| OGL | Small WebGL layer | Fallback if three.js is too heavy |
| PixiJS | 2D sprites | Not needed at first |
| wgpu in a native layer | GPU work outside the web view | Avoid: mixing native and web surfaces is fragile (Assumption) |

## Frontend framework

The transition engine must own elements across profile changes, so it should not depend on any framework's lifecycle.

| | Svelte 5 | Solid 2 | React 19 | Vue 3 |
|---|---|---|---|---|
| Update model | Compiled, fine-grained | Fine-grained | Re-render and reconcile | Fine-grained with virtual DOM |
| 3D binding | Threlte | Weaker | React Three Fiber, strongest | TresJS |
| Fit with your reference repos | Framework-agnostic ones | Same | Best: Looseleaf and Liquid Glass are React | Same as Svelte |

**Proposal:** Svelte 5 with TypeScript, with the stage engine as plain TypeScript. React is the right choice if you want to reuse the React reference libraries directly or value its contributor pool most. All are MIT licensed.

## Animation

| Technique | Use | Note |
|---|---|---|
| Custom FLIP with springs | Profile switching | Interruptible, works with real elements. Core of our engine |
| Web Animations API | Ordinary interface motion | Built in |
| Motion (MIT) | Springs and sequencing | Candidate helper |
| View Transitions | Simple page changes | [In all three engines since October 2025](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available). Works on snapshots, so unsuited to live 3D and interruption (Assumption) |
| GSAP | Complex timelines | Free, but its [licence](https://gsap.com/community/standard-license/) is not a standard open-source one. It bars use in no-code animation builders that compete with Webflow and is silent on redistribution in open-source apps |

**Proposal:** keep GSAP out of the core. A user-facing profile editor could come close to its prohibited use. It can be reconsidered for a single profile after a licence check.

## Audio (local and self-hosted)

**Out of scope since 2026-12-27**, because the services' own players handle audio. The decoding, output and tag crates are not needed. Media keys, credentials, storage and Discord still are.

Rust decodes and plays, so audio is independent of rendering.

| Need | Crate | Version, licence |
|---|---|---|
| Decoding | symphonia | 0.6.1, MPL-2.0 |
| Output | cpal | 0.18.2, Apache-2.0 |
| Tags | lofty | 0.26.0, MIT or Apache-2.0 |
| Media keys and now-playing | souvlaki | 0.9.3, MIT |
| Credentials | keyring | 4.2.0, MIT or Apache-2.0 |
| Storage | rusqlite | 0.44.0, MIT |
| Discord | discord-rich-presence | 1.2.0, MIT |

The equaliser sits between decoding and output. The visualizer receives a small spectrum summary at display rate, not raw audio. Format coverage, gapless playback and bit-perfect output need tests.

## Reference repositories

| Repository | Licence | Use here |
|---|---|---|
| unslop | CC BY 4.0 | Design review process, spacing and copy rules. Credit required |
| impeccable | Apache-2.0 | Design critique, motion rules |
| dimensional-drawing | MIT | Component spec sheets |
| shadcn/ui | Not opened in this pass | Component structure |
| canvas-ui | MIT + **Commons Clause** | Study only. Components may not be redistributed, so do not copy them into an open-source repository |
| liquid-glass | MIT | WebGL2 glass technique, React |
| looseleaf | MIT | Paper and hand-drawn profile ideas |
| GSAP | Custom | See above |
| tegaki | MIT | Handwritten titles |
| hairline | MIT | Line figures that react to the pointer |
| ascii | MIT | Terminal-style profile |
| css-doodle | MPL-2.0 | Generative patterns |
| spectral.js | MIT | Pigment-like mixing for vinyl colour |
| glsl-studies | MIT | WebGL2 material studies for vinyl, foil and paper |
| anatomy | MIT | Isometric explanatory figures |

## Tests to run before committing

1. **Rendering on Linux:** 1,000-row list, one 3D vinyl, one full-screen shader and a 12-element transition in WebKitGTK on Intel, AMD and NVIDIA. Pass: 60 fps, no crash on resize.
2. **The same scene** in WebView2 and WKWebView.
3. **YouTube Music web player in a background view** in Tauri and Electron: sign-in, play, pause, seek, track change, one hour unattended.
4. **TIDAL web player in a background view**, same checks, plus DRM and the quality delivered.
5. **Audio access:** can a visualizer read each player's audio?

## Not verified

- TIDAL's Developer Guidelines page (it did not finish loading) and the Last.fm API terms.
- WebGPU and Widevine in current WebKitGTK, from a primary source.
- Several TIDAL forum threads were read as saved copies from October 2026.
