#!/bin/sh
# Installs TAORUS on a 64-bit Linux computer, or updates it. Run it again for a newer version.
#   curl -fsSL https://github.com/Huzzama/TAORUS/releases/latest/download/install.sh | sh
#   curl -fsSL https://github.com/Huzzama/TAORUS/releases/latest/download/install.sh | sh -s -- --remove
# It unpacks the AppImage into your own home folder. No password is needed.
# The settings and sign-ins of TAORUS are never touched, not even by --remove.
set -eu

FROM="${TAORUS_FROM:-https://github.com/Huzzama/TAORUS/releases/latest/download}"
BIN="$HOME/.local/bin" HOME_OF="${XDG_DATA_HOME:-$HOME/.local/share}/taorus-app" APPS="${XDG_DATA_HOME:-$HOME/.local/share}/applications" ICONS="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/128x128/apps"

say() { printf '%s\n' "$*"; }
stop() { printf 'TAORUS was not installed: %s\n' "$*" >&2; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }

# Everything is in one function, so that a download that breaks off runs nothing.
main() {
  [ "$(uname -s)" = Linux ] || stop 'this script is for Linux.'
  if [ "${1:-}" = --remove ]; then
    rm -rf "$HOME_OF"
    rm -f "$BIN/taorus" "$APPS/taorus.desktop" "$ICONS/taorus.png"
    say 'TAORUS is removed. Your settings were left where they are.'
    return
  fi
  [ "$(uname -m)" = x86_64 ] || stop "there is no build for $(uname -m) yet, only for x86_64."
  # The age of the system: TAORUS is built on Ubuntu 24.04 and cannot run on anything older.
  libc=$(getconf GNU_LIBC_VERSION 2>/dev/null | awk '{ print $2 }') || true
  [ -n "$libc" ] || stop 'this Linux does not use glibc, for example Alpine. There is no build for it.'
  [ "$(printf '2.39\n%s\n' "$libc" | sort -V | head -n 1)" = 2.39 ] || stop "this system is too old (glibc $libc). It needs glibc 2.39, as in Ubuntu 24.04, Debian 13 or Fedora 40."
  have curl || stop 'curl is missing.'
  have sha256sum || stop 'sha256sum is missing.'

  file=taorus-linux-x86_64.AppImage

  dir=$(mktemp -d)
  trap 'rm -rf "$dir"' EXIT
  say "Downloading TAORUS, about 160 MB"
  curl -fL --progress-bar -o "$dir/$file" "$FROM/$file" || stop 'the download failed.'
  curl -fsSL -o "$dir/SHA256SUMS" "$FROM/SHA256SUMS" || stop 'the list of checksums is missing.'
  (cd "$dir" && grep " $file\$" SHA256SUMS | sha256sum -c - >/dev/null 2>&1) || stop 'the file does not match its checksum.'

  # Unpacked, because an AppImage as it is needs FUSE, which many systems do not have.
  chmod +x "$dir/$file"
  (cd "$dir" && "./$file" --appimage-extract >/dev/null) || stop 'the AppImage could not be unpacked.'
  mkdir -p "$BIN" "$APPS" "$ICONS" "$(dirname "$HOME_OF")"
  rm -rf "$HOME_OF.new" && mv "$dir/squashfs-root" "$HOME_OF.new"
  rm -rf "$HOME_OF" && mv "$HOME_OF.new" "$HOME_OF"
  # Not a link: AppRun looks for its parts beside the name it was called by.
  rm -f "$BIN/taorus"
  printf '#!/bin/sh\nexec "%s/AppRun" "$@"\n' "$HOME_OF" > "$BIN/taorus"
  chmod +x "$BIN/taorus"
  curl -fsSL -o "$ICONS/taorus.png" "$FROM/taorus.png" || say 'The icon could not be loaded.'
  cat > "$APPS/taorus.desktop" <<END
[Desktop Entry]
Type=Application
Name=TAORUS
Comment=Desktop client for music services
Exec="$HOME_OF/AppRun"
Icon=taorus
Categories=AudioVideo;Audio;Player;
END
  # Graphics drivers belong to the system, so these are the only parts that TAORUS does not bring along.
  libs=$(PATH="$PATH:/sbin:/usr/sbin" ldconfig -p 2>/dev/null || true)
  if [ -n "$libs" ]; then
    for l in libEGL.so.1 libGLESv2.so.2 libGL.so.1; do
      case "$libs" in *"$l"*) ;; *) say "Your system lacks $l, and without it the window stays closed. Fedora: sudo dnf install libglvnd-gles libglvnd-egl libglvnd-glx. Ubuntu and Debian: sudo apt install libgles2 libegl1 libgl1. Arch: sudo pacman -S libglvnd" ;; esac
    done
  fi
  say "TAORUS is installed. Open it from your menu, or type: $BIN/taorus"
}
main "$@"
