#!/bin/zsh
set -eu
cd "$(dirname "$0")"
output="${1:-$PWD/build}"
mkdir -p "$output"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
base="$stage/Krill Tree.app"
mkdir -p "$base/Contents/MacOS" "$base/Contents/Resources/ui"
clang++ -std=c++17 -stdlib=libc++ -fobjc-arc -mmacosx-version-min=13.0 -O3 -framework WebKit -framework Cocoa App.mm -o "$base/Contents/MacOS/KrillTree"
cp Info.plist "$base/Contents/"
mkdir -p "$base/Contents/Helpers"
clang++ -std=c++17 -fobjc-arc -mmacosx-version-min=13.0 -O2 -framework Cocoa -framework WebKit Runner.mm -o "$base/Contents/Helpers/KrillDaily"
codesign -s - --force "$base/Contents/Helpers/KrillDaily"
cp Driver.js Witness.js "$base/Contents/Resources/"
cp -R ui/* "$base/Contents/Resources/ui/"
if [ -f KrillTree.icns ]; then cp KrillTree.icns "$base/Contents/Resources/"; fi
xattr -rd com.apple.FinderInfo "$base" 2>/dev/null || true
codesign -s - --force "$base"
codesign --verify --deep --strict "$base"

ditto --norsrc --noextattr "$base" "$output/Krill Tree.app"
# A synced Documents folder can attach Finder metadata to a new bundle
# during the copy, even when ditto skips the original extended attributes.
xattr -d com.apple.FinderInfo "$output/Krill Tree.app" 2>/dev/null || true
codesign --verify --deep --strict "$output/Krill Tree.app"
