# Verification — 30 November 2026

## Automated checks

- All 26 Node tests pass.
- JavaScript syntax checks pass for the game, UI, data, artwork and item-icon modules.
- A deterministic fifteen-day simulation buys seeds, grows flowers and fulfils orders without injecting currency, then finances a character, a new flower and a garden expansion.
- Tests cover exact harvest boundaries, inventory reservation/undo, quality recipes, spending limits, shared daily abilities, reward replay prevention, weather, five encounter variants, crafting and save migration/validation.

## Browser playthrough

- Loaded v1 browser progress into v2: day, currency, unlocked flower inventory and six beds were retained.
- Separately opened a fresh origin: only Mira and chamomile were unlocked, with 35 leaves, eight seeds and four beds.
- Planted and watered four beds, used Mira's daily ability, harvested twelve flowers and fulfilled three orders.
- Claimed the first chapter reward, purchased Lale for 130 leaves, equipped her, and confirmed rose plus five seeds were unlocked. Purchased five more rose seeds for 25 leaves.
- Crafted fertilizer from two normal flowers and two nectar. Grew chamomile and roses together, used normal and starred flowers in an order, and received Lale's larger payout.
- Completed the fourth order and advanced to day two. The rain encounter changed to Nil, and the free helping option awarded its stated resources.
- Refreshed the page: character, purchases, currency and planted crops persisted.
- Inspected the garden, market, fairy collection and workshop in the available narrow and wide browser surfaces. Checked flower-chart clipping and character images. Screenshots are actual game captures.
- No browser errors or warnings were recorded in the tested flows.

## Limits

The automated simulation is a gameplay-rule check, not a long-term balance study. Browser coverage is a focused playthrough, not an exhaustive device or accessibility audit. This is a local-save static game; cloud saves, multiplayer, a backend and a live hosting deployment are outside this version. Remote publication status is recorded separately from these local checks.
