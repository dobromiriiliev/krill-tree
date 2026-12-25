#!/bin/zsh
set -eu
label=local.dobi.krill-tree.daily
domain="gui/$(id -u)"
agent="$HOME/Library/LaunchAgents/$label.plist"
helper="$HOME/Applications/Krill Tree.app/Contents/Helpers/KrillDaily"
case "$1" in
  enable)
    test -x "$helper"
    mkdir -p "$HOME/Library/LaunchAgents"
    temp=$(mktemp)
    trap 'rm -f "$temp"' EXIT
    /usr/bin/plutil -create xml1 "$temp"
    /usr/bin/plutil -insert Label -string "$label" "$temp"
    /usr/bin/plutil -insert ProgramArguments -json '[]' "$temp"
    /usr/bin/plutil -insert ProgramArguments.0 -string "$helper" "$temp"
    /usr/bin/plutil -insert ProgramArguments.1 -json '"--run"' "$temp"
    /usr/bin/plutil -insert RunAtLoad -bool YES "$temp"
    /usr/bin/plutil -insert StartCalendarInterval -json '[{"Minute":7},{"Minute":22},{"Minute":37},{"Minute":52}]' "$temp"
    /usr/bin/plutil -lint "$temp"
    /bin/launchctl bootout "$domain/$label" 2>/dev/null || true
    /usr/bin/install -m 600 "$temp" "$agent"
    /bin/launchctl bootstrap "$domain" "$agent"
    ;;
  disable)
    /bin/launchctl bootout "$domain/$label" 2>/dev/null || true
    rm -f "$agent"
    ;;
  *) echo "Use schedule.sh enable or schedule.sh disable"; exit 64;;
esac
