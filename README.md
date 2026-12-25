# Krill Tree 5.0

**Which words does [Krillion](https://krillion.io/) autocorrect into Deep Cuts?** Krill Tree is a Mac app that lets you test one word across past dives and see how often it earned 85 points in real games.

**[Download Krill Tree 5.0 for Mac](https://github.com/dobromiriiliev/krill-tree/releases/download/v5.0/Krill-Tree-5.0-macOS.zip)** · [Get started](#get-started) · [Screenshots](#screenshots) · [Build from source](#build-from-source)

**TONOS scored 3 Deep Cuts in 7 prompts (42.9%)** in the included Endless #1 sample. Krillion turned the same word into **Toro**, **Toho** and **Togo**, each worth 85 points. This rate covers one dive, including replays.

[![Krill Tree 5.0 showing TONOS selected, three 85-point peaks and the seven individual game results.](docs/deep-cut-rates.png)](docs/deep-cut-rates.png)

## Get started

Download the ZIP, unzip it and open **Krill Tree** on macOS 13 or later. The ZIP includes a universal build for Apple silicon and Intel Macs. The download is ad hoc signed and has no Apple notarization. If macOS blocks it, [build it locally](#build-from-source).

1. **Check a real result.** In **Deep Cut rates**, choose **Endless #1** and **All attempts**, then select **TONOS**. The rows below show all seven prompts, including the four misses.
2. **Try your own word.** Open **Match tree** and type one word into **Test a word**. Each branch shows a possible answer for one prompt. Pick a branch to see the spelling changes.
3. **Try it in Krillion.** Choose **Copy & open Krillion** and paste the word in the game. Krillion handles the actual correction and scoring.

The sample results open immediately. The first archive analysis can take a little time. [Automatic guest testing](#optional-guest-testing) is off on a fresh install.

## Screenshots

Version 5.0 brings back the look of early desktop software with pixel icons, raised buttons and navy tabs. Select a screenshot to see it at full size.

### Recorded game results

Search for `tonos` under **Verified** with **Scored** selected. Choose a row to inspect the correction, prompt and points. Switch to **All** to include misses.

[![Verified search results for TONOS showing Toro for wine varieties, Toho for interjections and Togo for coastal nations.](docs/verified.png)](docs/verified.png)

### Local predictions

These four views use the same spelling, **marandas**, across nine saved dives. The model estimates 32 hits in 63 prompts. The **Verified** tab shows what Krillion actually awarded.

| Match tree | Rule tree |
| --- | --- |
| [![One parent spelling branches to seven possible answers for a dive.](docs/match-tree.png)](docs/match-tree.png) | [![The highlighted route follows the spelling and scoring rules for one prompt.](docs/rule-tree.png)](docs/rule-tree.png) |
| Follow a branch from your word to a possible answer, or switch to the [3D view](docs/match-tree-3d.png). | See why a match counts, how many letters changed and what happened in the game. |
| **K-means** | **Rankings** |
| [![A 3D plot groups 28 predicted spellings into three clusters.](docs/k-means.png)](docs/k-means.png) | [![Rankings show the top spellings, hits per dive and additional prompts covered by backup words.](docs/rankings.png)](docs/rankings.png) |
| Rotate the plot to explore groups of similar answers. | Compare coverage by word and see which backup adds the most prompts. |

## How scoring works

**Deep Cut rates** count a hit only when Krillion suggests a different spelling and awards exactly 85 points for that answer. Other scores, direct matches, spelling warnings and explicit misses count as trials. A 100-point answer has its own tier. Unknown responses are excluded. Replays count each word once per prompt. A dash means no conclusive trials.

**Local predictions** include both the 85- and 100-point tiers. A spelling trie searches short candidates by edit distance. Longer candidates use a guided search that can miss a better spelling. Classic generally drops a final s and permits a second edit for words of eight to ten letters. Strict keeps the s and allows at most one edit. Neither model has access to Krillion’s private aliases.

**K-means** groups answers by shared letter pairs or parent words by the prompts they cover. The app tries ten starting arrangements and keeps the one with the smallest sum of squared distances to the group centers. Principal component analysis projects the groups into two or three dimensions. The closest member to each center gives the group its label.

The historical samples use short topic labels and dates rounded to the day. The repository excludes original game screenshots and the answer database. The app checks the public [answer archive](https://krillionanswers.top/krillion-answer-finder) on launch. Saved data is available offline.

## Build from source

Use macOS 13 or later with Apple’s Command Line Tools and a recent SDK. Krill Tree uses Cocoa, WebKit, Objective-C++ and local JavaScript. No API keys or additional packages are required.

```sh
git clone https://github.com/dobromiriiliev/krill-tree.git
cd krill-tree
./build.sh
open "build/Krill Tree.app"
```

The default build targets your Mac. Use `KRILL_UNIVERSAL=1 ./build.sh` to build both the app and its Daily helper for Apple silicon and Intel.

## Optional guest testing

Choose **Verified** → **Record a test** to open a separate guest window for manual play. The manual recorder stores scored corrections only, so those records are excluded from the rate.

To enable automatic Daily testing, [build from source](#build-from-source) and run the following commands from the repository for a first installation.

```sh
mkdir -p "$HOME/Applications"
ditto "build/Krill Tree.app" "$HOME/Applications/Krill Tree.app"
./schedule.sh enable
```

Enabling the scheduler can start today's game immediately. It installs a per-user LaunchAgent named `local.dobi.krill-tree.daily`. A local check runs at login and every 15 minutes. The helper looks for a new Daily Dive from 12:07 am Eastern while the Mac is awake, logged in and online. It can run while the main app is closed. The expected number is based on Daily #162 on December 24, 2026. A number mismatch, site change, or network interruption can prevent a run.

The helper uses a separate WebKit guest session and the visible game controls. It sends guesses to Krillion. The seven first tries rotate daily among TONOS, SONOS, RONOS, BONOS, TOROS, TONAS and TUNOS. After an explicit rejection the helper can try up to two more words. First tries are shown separately because follow-ups face prompts that defeated an earlier word. A reserved dive is never restarted.

Use **Pause** to stop testing. To remove the schedule and preserve local results, run the following command.

```sh
./schedule.sh disable
```

Game sessions use the external site's rules and availability. Only enable automatic play where permitted. Local history and cached results live under `~/Library/Application Support/Krill Tree/`. The app does not upload that folder to GitHub.

## Soundings visualizations

The four bundled 3D score surfaces play on demand. Each peak corresponds to a prompt and its height follows the points awarded. Exact values appear underneath. If a local Soundings Math CLI is available at `~/.local/bin/math3d`, the helper can also render four perspectives after a new scored dive. The external renderer is optional and is distributed separately.

## Interface

The classic desktop layout uses Trebuchet MS, Verdana and Tahoma, local pixel icons and keyboard-accessible controls. The five CSS layers under `ui/styles/` separate shared values, individual controls, combined controls, full panels and responsive layouts. Start with `tokens.css` for colors, fonts and spacing.

## Test and contribute

With Node.js and Apple's Command Line Tools installed, run `./test.sh`. The tests use historical and synthetic inputs and do not play a live game. To check the clustering against saved reports after an archive sync, run `node cluster.test.cjs "$HOME/Library/Application Support/Krill Tree"/report-v5-*.json`.

The native application starts in `App.mm`. Search and scoring live in `Tree.hpp` and `Analysis.h`. `Runner.mm`, `Driver.js` and `ui/trials.js` handle guest testing. The interface follows atomic design, starting with shared controls in `ui/atoms.js` and `ui/molecules.js`.

Issues and pull requests are welcome. Include a minimal example and the checks you ran. Leave personal game logs, cookies, downloaded answer sheets and build products out of contributions.

## License

Krill Tree is available under the [MIT License](LICENSE). This independent companion has no affiliation with Krillion. The game, its branding, the external answer archive and the Soundings Math engine belong to their respective owners.
