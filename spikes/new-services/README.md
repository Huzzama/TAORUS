# New services test

Throwaway experiment, not part of the application. It loads the official pages of Spotify, Apple Music and Deezer in hidden windows and checks whether they play there.

Run with `cargo run --release`, with `CARGO_TARGET_DIR` outside synced folders. Open one page, sign in, start a song, press Test.

You sign in on the official pages. The test never sees your password. It keeps what worked and how long a song played in `results.jsonl`, not which songs. Nothing is uploaded.

This use is unofficial and unsupported by the services, and could lead them to restrict an account. Prefer one you can afford to lose.
