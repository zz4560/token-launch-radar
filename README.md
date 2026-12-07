# token-launch-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/zz4560/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/zz4560/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Launch Radar — a dashboard ranking the 100 token-less protocols from a frozen DefiLlama snapshot by implied launch value, with a farm plan for each. Which protocols with no token yet would be worth the most if they launched one, ranked from a sealed snapshot of every protocol DefiLlama tracks (758 protocols, snapshot 2026-11-14).

The board covers the whole 40-protocol watchlist (TVL $50M+, no token, not a wrapped/staked/bridged product) plus the 60 next-best no-token protocols below the floor. Implied value = TVL × a category-matched market-cap/TVL multiple from the tokenized peers in the snapshot (shrunk toward the global median), with a flat 50% launch haircut. The method, its formula and its limits are documented in METHOD.md and in the dashboard itself. Every value is a model-implied estimate, never a prediction; the dashboard is research, not financial advice.

## Run it

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/dashboard/ in a desktop browser. No build step, no network needed — the dashboard is plain HTML, CSS and JavaScript and reads board.json from the same folder.

## What is here

- `board.json` — the 100 ranked rows: rank, protocol, category, chains, TVL, 7d change, implied value (with low/high range, multiple used, peer count), and a farm plan.
- `dashboard/` — the static dashboard: sortable board, a detail view for every protocol, and filters (category, chain, TVL range, token status).
- `METHOD.md` — the implied-value method, its assumptions and its limits.
- `main.ts` (Node 22, standard library only) hands the entry in: it copies `dashboard/`, `board.json`, `METHOD.md` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
