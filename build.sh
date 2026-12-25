#!/bin/zsh
set -eu
cd "$(dirname "$0")"
output="${1:-$PWD/build}"
mkdir -p "$output"
# Local builds target the current Mac. Release builds include both architectures.
archs=()
if [[ "${KRILL_UNIVERSAL:-0}" == 1 ]]; then
    archs=(-arch arm64 -arch x86_64)
fi
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
base="$stage/Krill Tree.app"
mkdir -p "$base/Contents/MacOS" "$base/Contents/Resources/ui"
clang++ "${archs[@]}" -std=c++17 -stdlib=libc++ -fobjc-arc -mmacosx-version-min=13.0 -O3 -framework WebKit -framework Cocoa App.mm -o "$base/Contents/MacOS/KrillTree"
cp Info.plist "$base/Contents/"
mkdir -p "$base/Contents/Helpers"
clang++ "${archs[@]}" -std=c++17 -fobjc-arc -mmacosx-version-min=13.0 -O2 -framework Cocoa -framework WebKit Runner.mm -o "$base/Contents/Helpers/KrillDaily"
codesign -s - --force "$base/Contents/Helpers/KrillDaily"
cp Driver.js Witness.js "$base/Contents/Resources/"
cp -R ui/* "$base/Contents/Resources/ui/"
if [ -f KrillTree.icns ]; then cp KrillTree.icns "$base/Contents/Resources/"; fi
xattr -rd com.apple.FinderInfo "$base" 2>/dev/null || true
codesign -s - --force "$base"
codesign --verify --deep --strict "$base"

# Copy to a new bundle, so files removed between versions do not get
# merged back into the signed resources of a repeat build.
dest="$output/Krill Tree.app"
pending=$(mktemp -d "$output/.krill-build.XXXXXXXX")
next="$pending/Krill Tree.app"
ditto --norsrc --noextattr "$base" "$next"
xattr -d com.apple.FinderInfo "$next" 2>/dev/null || true
# iCloud can immediately reattach FinderInfo on the destination.
# Compare every file with the strictly verified temporary build.
diff -qr "$base" "$next"
codesign --verify --deep "$next"
if [[ -e "$dest" || -L "$dest" ]]; then
    if [[ -L "$dest" || "$(plutil -extract CFBundleIdentifier raw "$dest/Contents/Info.plist")" != local.dobi.krill-tree ]]; then
        echo "Cannot replace an unrelated bundle at $dest" >&2
        exit 1
    fi
    mv "$dest" "$pending/previous.app"
fi
if ! mv "$next" "$dest"; then
    if [[ -d "$pending/previous.app" ]]; then mv "$pending/previous.app" "$dest"; fi
    exit 1
fi
xattr -d com.apple.FinderInfo "$dest" 2>/dev/null || true
codesign --verify --deep "$dest"
rm -rf "$pending"
