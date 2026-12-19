#!/bin/bash
# Build from the checkout using a disposable Python environment on a Mac.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(python3 -c 'import json; print(json.load(open("apps/web/package.json"))["version"])')
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
test -f apps/web/dist/index.html
work=$(mktemp -d)
mount="$work/mounted"
cleanup() {
    if [[ -d "$mount/Tallyfox.app" ]]; then hdiutil detach "$mount"; fi
    rm -rf "$work"
}
trap cleanup EXIT
identity=${MACOS_SIGN_IDENTITY:-}
sign=()
case "${1:-}" in
    --test) identity="" ;;
    --release)
        [[ "$identity" == "Developer ID Application: "* ]] || {
            echo "Set MACOS_SIGN_IDENTITY to a Developer ID Application identity." >&2
            exit 1
        }
        : "${MACOS_NOTARY_PROFILE:?Set the notarytool keychain profile}"
        sign=(--codesign-identity "$identity")
        ;;
    *) echo "Usage: bash packaging/macos.sh --test|--release" >&2; exit 1 ;;
esac

# Reuse the desktop service and file validation without bundling the checkout.
cp scripts/serve-local.py "$work/desktop_server.py"
cp scripts/open-local-file.py "$work/file_links.py"
icons="$work/Tallyfox.iconset"
mkdir "$icons"
for size in 16 32 128 256 512; do
    for scale in 1 2; do
        suffix=""
        if [[ $scale == 2 ]]; then suffix="@2x"; fi
        sips -z "$((size * scale))" "$((size * scale))" apps/web/public/pwa-512x512.png \
            --out "$icons/icon_${size}x${size}$suffix.png" >/dev/null
    done
done
iconutil -c icns "$icons"
stage="$work/stage"
app="$stage/Tallyfox.app"
python3 -m PyInstaller --noconfirm --windowed --onedir --name Tallyfox \
    --workpath "$work/build" --specpath "$work" --distpath "$work/dist" \
    --paths "$work" --add-data "$PWD/apps/web/dist:web" \
    --osx-bundle-identifier com.tomampiath.tallyfox --icon "$work/Tallyfox.icns" \
    ${sign[@]+"${sign[@]}"} packaging/macos.py
mkdir "$stage"
mv "$work/dist/Tallyfox.app" "$app"
ln -s /Applications "$stage/Applications"
python3 - "$app/Contents/Info.plist" "$version" <<'PY'
import plistlib, sys
from pathlib import Path
plist = Path(sys.argv[1])
info = plistlib.loads(plist.read_bytes())
info.update(CFBundleVersion=sys.argv[2], CFBundleShortVersionString=sys.argv[2],
            LSUIElement=True, CFBundleURLTypes=[dict(
                CFBundleURLName="Tallyfox file", CFBundleURLSchemes=["tallyfox-file"])])
plist.write_bytes(plistlib.dumps(info))
PY

notarize() {
    xcrun notarytool submit "$1" --keychain-profile "$MACOS_NOTARY_PROFILE" --wait
    xcrun stapler staple "$2"
    xcrun stapler validate "$2"
}
if [[ -n "$identity" ]]; then
    codesign --force --timestamp --options runtime --sign "$identity" "$app"
    ditto -c -k --keepParent "$app" "$work/app.zip"
    notarize "$work/app.zip" "$app"
    spctl --assess --type execute --verbose "$app"
else
    codesign --force --sign - "$app"
fi
codesign --verify --deep --strict "$app"
dmg="$work/Tallyfox-$version-macos-$(uname -m).dmg"
hdiutil create -quiet -volname Tallyfox -srcfolder "$stage" -format UDZO "$dmg"
if [[ -n "$identity" ]]; then
    codesign --timestamp --sign "$identity" "$dmg"
    notarize "$dmg" "$dmg"
    spctl --assess --type open --context context:primary-signature --verbose "$dmg"
fi
hdiutil verify "$dmg"
hdiutil attach -quiet -readonly -nobrowse -mountpoint "$mount" "$dmg"
codesign --verify --deep --strict "$mount/Tallyfox.app"
"$mount/Tallyfox.app/Contents/MacOS/Tallyfox" --smoke-test
hdiutil detach "$mount"
if [[ -n "$identity" ]]; then
    mkdir -p out
    cp "$dmg" out/
    shasum -a 256 "out/$(basename "$dmg")"
else
    echo "Test passed. Discarding the unnotarized image."
fi
