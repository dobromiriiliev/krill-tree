# Krill Tree 5.2

**[Download Krill Tree 5.2 for Mac](https://github.com/dobromiriiliev/krill-tree/releases/download/v5.2/Krill-Tree-5.2-macOS.zip)** · [macOS blocked the app?](#if-macos-blocks-krill-tree) · [Release notes](https://github.com/dobromiriiliev/krill-tree/releases/tag/v5.2)

Krill Tree helps you find one word that [Krillion](https://krillion.io/) can autocorrect to several Deep Cuts. Pick the answers you want, follow the branches to see which corrections worked in real games, or browse words ranked by their predicted 85-point hits.

**One word, three Deep Cuts.** In the included Endless #1 sample, Krillion corrected **TONOS** to **Toro** for wine varieties, **Toho** for interjections and **Togo** for coastal nations. Each earned 85 points on a different prompt.

[![The shared parent tree connects TONOS to three recorded 85-point answers. The panel alongside lists recorded and predicted Deep Cuts.](docs/shared-parent.png)](docs/shared-parent.png)

## New in 5.2

- **[Find a shared parent](#find-a-shared-parent)** lets you check multiple answers, keep your picks as you search and find the closest word to type.
- **[Inspect each branch](#how-to-read-a-branch)** to see the letter changes and the supporting prompt. If one word can only reach some answers, the tree keeps the misses visible.
- **[Best Deep Cuts](#best-deep-cuts)** separates recorded 85-point corrections from local predictions. Filter for five-letter words or select a suggestion to open its tree.

[Get started](#get-started) · [Word list and K-means](#word-list-and-k-means) · [Screenshots](#screenshots) · [How scoring works](#how-scoring-works) · [Build from source](#build-from-source)

## Get started

Krill Tree runs on **macOS 13 or later**, on Apple silicon and Intel Macs. [Download the ZIP](https://github.com/dobromiriiliev/krill-tree/releases/download/v5.2/Krill-Tree-5.2-macOS.zip), unzip it and drag **Krill Tree** to **Applications**. Open the app and follow the [macOS opening instructions](#if-macos-blocks-krill-tree) if you see a verification warning.

1. **Recreate the tree above.** Once the archive loads, click **Find parent** → **Try Toro, Toho & Togo** → **Find parent**.
2. **Check the evidence.** Select the **Toro** branch, then **Show game result** to see the original prompt and score.
3. **Try a word in Krillion.** In **Match tree**, choose **Copy & open Krillion** and paste the word into the game. Krillion decides the correction and score for that prompt.

The sample results open immediately. The first archive analysis can take a little time. [Automatic guest testing](#optional-guest-testing) is off on a fresh install.

## If macOS blocks Krill Tree

The Mac download has an ad hoc signature and no Apple notarization. Use these steps only if macOS **cannot verify the developer** or **cannot check the app for malicious software**, and you trust the [original GitHub release](https://github.com/dobromiriiliev/krill-tree/releases/tag/v5.2) and are confident the download is intact.

1. Unzip the download, drag **Krill Tree** to **Applications** and double-click it. If the verification warning appears, dismiss it with **Done** or **Cancel**.
2. Choose **Apple menu → System Settings → Privacy & Security**. Scroll down to **Security** and find the message naming **Krill Tree**.
3. Click **Open Anyway**. On some versions, click **Open** first. Confirm the prompt and authenticate if asked. macOS remembers the exception for this app.

**Can’t see Open Anyway?** It appears for about an hour after an opening attempt. Try opening Krill Tree again, then return to Settings. On a managed Mac, your administrator may restrict this option.

**Stop if macOS says the app is damaged, will damage your computer, or contains malware.** Leave that warning in place. See [Apple’s guide to opening Mac apps safely](https://support.apple.com/en-us/102445) and [its instructions for an unknown developer](https://support.apple.com/guide/mac-help/open-a-mac-app-from-an-unknown-developer-mh40616/mac). You can also [build Krill Tree from source](#build-from-source).

## Find a shared parent

1. Click **Find parent** on the home screen, or press **⌘L** and choose **Find parent**.
2. Check two or more target words. Switch to **Deep Cut answers** for recorded and predicted answers. You can search again without losing your selection. To add a missing target, type up to 12 English letters and select the new row.
3. Click **Find parent** or press **⌘Return**. The root shows the word to type. Select a branch to see the spelling changes and any supporting prompt. Choose **Edit selection** to change targets or **View dive** for the usual seven-prompt tree.

[![The Find parent tab with Togo, Toho and Toro checked in the searchable Deep Cut answers list.](docs/choose-targets.png)](docs/choose-targets.png)

### How to read a branch

- **Recorded** means Krillion actually corrected this parent to that answer. The score belongs to the specific prompt shown.
- **Predicted** means the archive has a unique nearest answer for the matching prompt.
- **Spelling only** means the edit distance fits, but no unique correction to that target has been found in the selected prompts or the recorded games.
- **Out of range** or **Same stem** marks a miss. If a full match is impossible, the tree shows the largest reachable subset and keeps the missed targets visible.

The search explores spelling prefixes up to ten letters, including invented words. It excludes the chosen targets as inputs. It favors the most reachable targets, then the most recorded corrections. Next it minimizes the longest branch and then the sum of edits across reachable targets. Ties favor support from the archive shortlist, more predicted 85s, shorter words and finally alphabetical order. A recorded correction can establish a match beyond the model’s edit limit. A single guess can yield different answers on different prompts.

## Best Deep Cuts

Click **Best Deep Cuts** on the home screen or in **Word list**. Select a word in **Recorded 85s** to inspect the game results. The count uses distinct prompts, so replaying one prompt cannot inflate it. Select a word in the prediction table to explore its tree.

In the ten saved dives below, **VARANGAS** leads with **25 predicted Deep Cuts in 70 prompts**. Three other words tied on hits, but VARANGAS reached all ten dives. These estimates change with the archive and spelling model.

[![Best Deep Cuts lists recorded words above predictions. VARANGAS reaches ten dives and MASHERAS, NARANGAS and ZARANGAS each reach nine.](docs/best-cuts.png)](docs/best-cuts.png)

The prediction list counts a prompt only if the nearest answer is unique, needs at least one edit and is worth exactly 85 points. Equal counts favor more dives reached, then shorter words and alphabetical order. Use **5 letters** to find short options. The broader **All 85+ hits** total also includes direct matches, safe ties and the 100-point tier. Game aliases and competing answers can change what Krillion accepts.

## Word list and K-means

**Try TONOS in four groups.** Once the archive loads, click **Word list** at the top right of any tab or press **⌘L**. Choose **K-means** under **Open in**, set **K** to **4**, then search for **TONOS** and press **Return**.

- **Browse words.** Filter by **Daily words**, **5 letters** or **8–10 letters**. Click a row or use **↑** and **↓** followed by **Return**. Press **Esc** to close the list. You can also open a word in **Match tree**, **Rule tree** or **Rankings**.
- **Change the grouping.** Click **2–6** beside **K-means** to change the number of groups for the current word. **Deep Cuts** groups predicted answers by shared letter pairs. **Parent words** groups candidates that match similar prompts. The chart shows how many groups the available data supports.
- **Compare the Daily words.** Use **Quick picks** to switch between TONOS, SONOS, RONOS, BONOS, TOROS, TONAS and TUNOS. The list shows local estimates. For actual scores, open **Deep Cut rates** and choose **K-means** beside a word’s results to explore its predictions.

[![Word list with all seven Daily words, their estimated hits and dives reached, and K-means set to four groups.](docs/word-list.png)](docs/word-list.png)

## Screenshots

Select a screenshot to see it at full size.

### Recorded game results

In **Deep Cut rates**, choose **Endless #1** and **All attempts**, then select **TONOS**. The sample covers a single dive including replays. TONOS earned a Deep Cut on **3 of 7 prompts (42.9%)**. The rows beneath the chart show all four misses too.

[![Deep Cut rates for TONOS with three 85-point peaks and all seven game results.](docs/deep-cut-rates.png)](docs/deep-cut-rates.png)

Search for `tonos` under **Verified** with **Scored** selected. Choose a row to inspect the correction, prompt and points. Switch to **All** to include misses.

[![Verified search results for TONOS showing Toro for wine varieties, Toho for interjections and Togo for coastal nations.](docs/verified.png)](docs/verified.png)

### Local predictions

These views follow **MARANDAS** across ten saved dives. The model estimates **35 hits at 85 points or more** in 70 prompts. Of those, **23** meet the narrower [Best Deep Cuts](#best-deep-cuts) criteria.

| Match tree | Rule tree |
| --- | --- |
| [![One parent spelling branches to seven possible answers for a dive.](docs/match-tree.png)](docs/match-tree.png) | [![The highlighted route follows the spelling and scoring rules for one prompt.](docs/rule-tree.png)](docs/rule-tree.png) |
| Follow a branch from your word to a possible answer, or switch to the [3D view](docs/match-tree-3d.png). | See why a match counts, how many letters changed and what happened in the game. |
| **K-means** | **Rankings** |
| [![A 3D plot groups 29 predicted spellings into three clusters.](docs/k-means.png)](docs/k-means.png) | [![Rankings show the top spellings, hits per dive and additional prompts covered by backup words.](docs/rankings.png)](docs/rankings.png) |
| Rotate the plot to explore groups of similar answers. | Compare coverage by word and see which backup adds the most prompts. |

## How scoring works

**Deep Cut rates** count a hit only when Krillion suggests a different spelling and awards exactly 85 points for that answer. Other scores, direct matches, spelling warnings and explicit misses count as trials. A 100-point answer has its own tier. Unknown responses are excluded. Replays count each word once per prompt. A dash means no conclusive trials.

**The standard Match tree and Rankings** include both the 85- and 100-point tiers. A spelling trie searches short candidates by edit distance. Longer candidates use a guided search that can miss a better spelling. Classic generally drops a final s and permits a second edit for words of eight to ten letters. Strict keeps the s and allows at most one edit. Neither model has access to Krillion’s private aliases.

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

With Node.js and Apple's Command Line Tools installed, run `./test.sh`. The tests use historical and synthetic inputs and do not play a live game. To check the clustering against saved reports after an archive sync, run `node cluster.test.cjs "$HOME/Library/Application Support/Krill Tree"/report-v6-*.json`.

Run the same report check with `node parent.test.cjs` to validate 85-point predictions. The shared parent search lives in `Parent.hpp` and the results view in `ui/parent.js`. The native application starts in `App.mm`. Search and scoring live in `Tree.hpp` and `Analysis.h`. `Runner.mm`, `Driver.js` and `ui/trials.js` handle guest testing. The interface follows atomic design, starting with shared controls in `ui/atoms.js` and `ui/molecules.js`.

Issues and pull requests are welcome. Include a minimal example and the checks you ran. Leave personal game logs, cookies, downloaded answer sheets and build products out of contributions.

## License

Krill Tree is available under the [MIT License](LICENSE). This independent companion has no affiliation with Krillion. The game, its branding, the external answer archive and the Soundings Math engine belong to their respective owners.
