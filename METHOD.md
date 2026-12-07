# Token-radar method — how the implied values are built

Source: the frozen DefiLlama snapshot in `token-radar-01-kit/input/snapshot.json`
(as of 2026-11-14, 758 protocols with TVL >= $5M). The snapshot
carries no ranking, no implied value and no farm plan. Everything below is derived
from its ten fields, nothing else.

## The question

For each protocol with **no token yet**, what would its token plausibly be worth
*if* it launched one — judged against the tokens that already trade?

## The formula

```
implied_value = TVL x multiple_used x (1 - 0.50)
```

1. **Peer multiple.** For every protocol in the snapshot that *has* a token with a
   recorded market cap (128 peers), compute market-cap / TVL.
2. **Winsorize.** Peer multiples are capped at the global 95th percentile
   (5.13x) so a handful of tiny-TVL outliers (the largest raw multiple
   in the file is 400x) cannot drag a category median around.
3. **Category median.** Take the median multiple of the tokenized peers *in the same
   category*. Global median across all peers is 0.214x
   (p25 0.044x, p75 1.043x).
4. **Shrinkage.** Categories have thin peer sets (several have 1–2 peers, four have
   none). The multiple actually used blends the category median toward the global
   median, weight 3 on the global side:
   `multiple_used = (n x category_median + 3 x global_median) / (n + 3)`.
   A category with one peer ends up ~75% global median; a category with 15 peers
   is barely moved. Categories with no tokenized peers at all use the global
   median outright and are flagged `peer_fallback: true` on the row.
5. **Launch haircut: 50%.** A token may never launch, may launch at a lower
   multiple than its peers, and faces vesting and unlock dilution. Every implied
   value is cut in half for that uncertainty. The 50% is a judgment, not a
   measured quantity — it is applied uniformly so the ranking stays a ranking
   on TVL x multiple, not on haircut guesses.
6. **Range.** Each row also carries a low/high range from the category's p25/p75
   multiples (shrunk the same way), after the same 50% haircut.

## What the ranking is — and is not

- It ranks **relative** implied launch value: bigger TVL in a category the market
  already values highly scores higher. It is a screening tool, not a valuation.
- **It is not a prediction.** No row's token exists. The dashboard labels every
  value "model-implied estimate". Nothing here is financial advice.
- **Linearity is assumed.** Implied value scales linearly with TVL; the method
  applies no size discount, no growth adjustment and no momentum adjustment.
  The 7-day TVL change is shown as context (and quoted in each farm plan), never
  as a value input.
- **Peer quality varies.** The clearest example: Risk Curators' only tokenized
  peer is a single small-TVL protocol, so its category median is shrunk ~75%
  toward the global median. Rows in thin-peer categories carry wider uncertainty
  — the detail view shows the peer count for every row.

## Coverage

- **Watchlist: 40/40.** All 40 slugs from the snapshot's `watchlist` are on the
  board (TVL >= $50M, no token, not version-marked, not wrapped/staked/bridged).
- **Extension: 60 rows.** Protocols below the $50M
  floor that pass the same field-level rules (no token; category not Bridge /
  Canonical Bridge / Liquid Staking / Liquid Restaking / Restaked BTC / CEX;
  name not version-marked; no whole word wrapped/staked/staking; not
  exchange-branded). Two judgment calls, documented here:
  - The extension is **below the floor only**. Twenty protocols at or above
    $50M pass the field-level rules but are *not* on the house watchlist —
    the house screened them out on information this file does not carry
    (DefiLlama's parent-protocol field, which the snapshot omits). They are
    left out rather than second-guessed.
  - **Cross Chain Bridge is also excluded** from the extension as a bridged
    product, although the house's field-level rule names only Bridge and
    Canonical Bridge. In this snapshot it changes nothing: no below-floor
    Cross Chain Bridge protocol passes the other rules.
  - The parent-protocol screen cannot be re-applied to the extension at all —
    the field is not in the snapshot — so an extension row could in principle
    be a sub-product. That is a stated limit of the extension, not of the
    watchlist.
- **Total: 100 rows**, ranked by implied value descending.

## Category peer table

| Category | Peers (n) | Median multiple | Multiple used (shrunk) |
|---|---:|---:|---:|
| AI Agents | 2 | 0.605 | 0.370 |
| Basis Trading | 7 | 0.654 | 0.522 |
| Bridge | 6 | 0.557 | 0.442 |
| CDP | 3 | 0.169 | 0.191 |
| CEX | 9 | 0.075 | 0.110 |
| Canonical Bridge | 8 | 0.746 | 0.601 |
| Chain | 1 | 3.026 | 0.917 |
| Collateral Management | 1 | 5.130 | 1.443 |
| Cross Chain Bridge | 4 | 1.220 | 0.789 |
| DOR | 1 | 0.090 | 0.183 |
| Decentralized AI | 1 | 2.060 | 0.675 |
| Derivatives | 2 | 2.162 | 0.993 |
| Dexs | 11 | 0.342 | 0.315 |
| Dual-Token Stablecoin | 1 | 0.032 | 0.168 |
| Indexes | 3 | 0.148 | 0.181 |
| Launchpad | 1 | 0.131 | 0.193 |
| Lending | 15 | 0.132 | 0.146 |
| Leveraged Farming | 1 | 0.172 | 0.203 |
| Liquid Restaking | 2 | 0.183 | 0.201 |
| Liquid Staking | 9 | 0.041 | 0.084 |
| Liquidity Manager | 1 | 0.015 | 0.164 |
| NFT Marketplace | 1 | 2.002 | 0.661 |
| Onchain Capital Allocator | 2 | 0.012 | 0.133 |
| Options | 1 | 1.515 | 0.539 |
| Payments | 2 | 0.181 | 0.201 |
| Prediction Market | 1 | 5.130 | 1.443 |
| Privacy | 3 | 0.969 | 0.591 |
| RWA | 9 | 0.275 | 0.260 |
| Restaking | 2 | 0.025 | 0.138 |
| Risk Curators | 1 | 2.975 | 0.904 |
| Staking Pool | 2 | 0.002 | 0.129 |
| Token Locker | 2 | 2.598 | 1.167 |
| Yield | 9 | 0.191 | 0.197 |
| Yield Aggregator | 4 | 0.151 | 0.178 |

Categories with no tokenized peers (median shown as global 0.214x,
flagged on each row): CeDeFi, Insurance, Stablecoin Wrapper, Collateral Markets.

## Farm plans

Each row's plan is generated from that protocol's own snapshot fields only:
its category (which action the protocol is for), its chains (where to do it) and
its 7-day TVL change (momentum context). No points program, airdrop, yield
figure or strategy detail is claimed — the snapshot contains none of those, so
each plan says so where relevant and tells the reader to check the protocol's
own announcements. The dashboard is research, not financial advice.
