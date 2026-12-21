#!/bin/bash
set -euo pipefail
version=${1/-/~}
dpkg --validate-version "$version"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
app="$stage/usr/lib/tallyfox"
mkdir -p "$stage/DEBIAN" "$app/scripts" "$app/apps/web/public" out
cat > "$stage/DEBIAN/control" <<EOF
Package: tallyfox
Version: $version
Architecture: all
Conflicts: nanoboard
Replaces: nanoboard
Maintainer: Tom George Ampiath <tgampiath@gmail.com>
Depends: python3 (>= 3.10), python3-gi, gir1.2-gtk-3.0, xdg-utils, google-chrome-stable | chromium | chromium-browser
Description: Local-first task boards, calendars, notes and whiteboards
EOF
cp -r apps/web/dist "$app/apps/web/"
cp apps/web/public/pwa-512x512.png "$app/apps/web/public/"
cp scripts/{serve-local,file-picker,open-local-file}.py "$app/scripts/"
install -Dm755 packaging/linux.py "$stage/usr/bin/tallyfox"
install -Dm644 LICENSE "$stage/usr/share/doc/tallyfox/copyright"
install -Dm644 apps/web/public/pwa-512x512.png "$stage/usr/share/icons/hicolor/512x512/apps/tallyfox.png"
install -Dm644 packaging/tallyfox.desktop "$stage/usr/share/applications/tallyfox.desktop"
dpkg-deb --root-owner-group --build "$stage" "out/tallyfox_${version}_all.deb"
