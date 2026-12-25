# Krill Tree

Krill Tree is a macOS companion for [Krillion](https://krillion.io/). Enter a word to see which answers it could reach, then compare those estimates with corrections actually scored in the game.

![The match tree connects one spelling to seven prompts. The map on the right shows results for nine dives.](docs/match-tree.png)

## Build and run

Use a Mac running macOS 13 or later with Apple's Command Line Tools and a recent SDK. The app uses Cocoa, WebKit, Objective-C++ and local JavaScript. No API keys or package installation are needed to build it.

```sh
git clone https://github.com/dobromiriiliev/krill-tree.git
cd krill-tree
./build.sh
open "build/Krill Tree.app"
```

The build produces an ad hoc signed app for your Mac. On launch, Krill Tree opens the bundled results and checks the public [answer archive](https://krillionanswers.top/krillion-answer-finder) for recent dives. The first analysis can take a little time. Saved archive data is available offline.

## Explore the data

| View | What it shows |
| --- | --- |
| Deep Cut rates | Observed hits divided by conclusive trials for each word. Switch between Endless history and scheduled Daily results. |
| Verified | The entered word, correction, game score and prompt. Search by word or topic. |
| Match tree | One proposed parent spelling and the closest answers for seven prompts. Choose a branch to see its rules. |
| K-means | Groups of related answers or words that cover similar prompts. Switch between 2D and 3D. |
| Rule tree | The decisions behind an estimate, including ties, direct matches and the allowed number of edits. |
| Rankings | Which candidate spellings cover the most archived prompts under the selected model. |

### What counts as a hit?

The **observed rate** counts a hit only when Krillion suggests a different spelling and awards exactly 85 points for that answer. Other scores, direct matches, spelling warnings and explicit misses count as trials. The 100-point tier is separate. Unknown responses are excluded. Replays count each word once per prompt. A dash means no conclusive trials.

For example, TONOS corrected to Toro, Toho and Togo on three of seven prompts in Endless #1. That measures one set of prompts. The historical samples use shortened topic labels and report dates to the day. The repository contains neither the game screenshots nor the archive database.

The **local model** estimates coverage of the 85- and 100-point tiers. A spelling trie searches short candidates by edit distance. Longer candidates use a guided search that can miss a better spelling. Classic generally drops a final s and permits a second edit for words of eight to ten letters. Strict keeps the s and allows at most one edit. Neither model has access to Krillion's private aliases.

K-means groups normalized letter-pair counts or binary prompt coverage. Ten deterministic starts compete on squared distance. Principal component analysis projects the result into two or three dimensions for display. Drag the 3D view to rotate it. The nearest actual member labels each group.

## Optional guest testing

**Building and opening the app leaves scheduling off on a fresh installation.** The archive model runs locally. Using **Record a test** opens a separate guest window for manual play. The manual recorder stores scored corrections only, so those records are excluded from the rate.

To enable automatic Daily testing, place a copy of the built app in your user Applications folder. For a first installation, run these commands from the repository.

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

### Soundings visualizations

The four bundled 3D score surfaces play on demand. Each peak corresponds to a prompt and its height follows the points awarded. Exact values appear underneath. If a local Soundings Math CLI is available at `~/.local/bin/math3d`, the helper can also render four perspectives after a new scored dive. The external renderer is optional and is distributed separately.

## Test and contribute

With Node.js and Apple's Command Line Tools installed, run `./test.sh`. The tests use historical and synthetic inputs and do not play a live game. To check the clustering against saved reports after an archive sync, run `node cluster.test.cjs "$HOME/Library/Application Support/Krill Tree"/report-v5-*.json`.

The native application starts in `App.mm`. Search and scoring live in `Tree.hpp` and `Analysis.h`. `Runner.mm`, `Driver.js` and `ui/trials.js` handle guest testing. The interface follows atomic design, starting with shared controls in `ui/atoms.js` and `ui/molecules.js`.

Issues and pull requests are welcome. Include a minimal example and the checks you ran. Leave personal game logs, cookies, downloaded answer sheets and build products out of contributions.

## License

Krill Tree is available under the [MIT License](LICENSE). This independent companion has no affiliation with Krillion. The game, its branding, the external answer archive and the Soundings Math engine belong to their respective owners.
