# Verification — 30 November–2 December 2026

## Earlier v2 automated checks

- All 26 Node tests pass.
- JavaScript syntax checks pass for the game, UI, data, artwork and item-icon modules.
- A deterministic fifteen-day simulation buys seeds, grows flowers and fulfils orders without injecting currency, then finances a character, a new flower and a garden expansion.
- Tests cover exact harvest boundaries, inventory reservation/undo, quality recipes, spending limits, shared daily abilities, reward replay prevention, weather, five encounter variants, crafting and save migration/validation.

## Earlier v2 gameplay regression playthrough

- Loaded v1 browser progress into v2: day, currency, unlocked flower inventory and six beds were retained.
- Separately opened a fresh origin: only Odette and chamomile were unlocked, with 35 leaves, eight seeds and four beds.
- Planted and watered four beds, used Odette's daily ability, harvested twelve flowers and fulfilled three orders.
- Claimed the first chapter reward, purchased Snow for 130 leaves, equipped her, and confirmed rose plus five seeds were unlocked. Purchased five more rose seeds for 25 leaves.
- Crafted fertilizer from two normal flowers and two nectar. Grew chamomile and roses together, used normal and starred flowers in an order, and received Snow's larger payout.
- Completed the fourth order and advanced to day two. The rain encounter changed to Aurora, and the free helping option awarded its stated resources.
- Refreshed the page: character, purchases, currency and planted crops persisted.
- Inspected the garden, market, fairy collection and workshop in the available narrow and wide browser surfaces. Checked the then-current artwork integration. Version 2.1 replaces that artwork; see below. Screenshots are actual game captures.
- No browser errors or warnings were recorded in the tested flows.

## Version 2.1 interaction and artwork checks

- Existing day-two progress loads with its purchased fairies, seeds, flowers, money, beds and shared daily ability intact; displayed names use the new ten-name roster.
- The duplicated below-scene bed panel is removed. Eight native, keyboard-accessible buttons align with the garden beds in the canvas.
- Clicking a ready bed opens a menu without automatically harvesting. Harvest updates that same menu to seed selection.
- An empty seed stock disables planting. The menu's shop shortcut closes the dialog; buying a seed deducts its cost and enables planting after returning.
- Rain waters a newly planted seed automatically. Its menu moves to growing state and shows progress, care, fertilizer and potion actions.
- Fertilizer and a potion consume supplies, mark the crop as quality and finish growth; the menu updates to starred harvest.
- Original flower and fairy sprites render with transparent backgrounds in the world, shop and collection. No reference-picture files are requested by current source.
- The dialog can be dismissed with Escape. The UI retains focus when a selected action is replaced after planting or harvesting.
- At 390 × 844, dialogs fit the viewport without horizontal overflow. Enter activates the in-scene bed and planting actions, and focus moves to watering when the planted crop needs water.
- In a separate fresh browser origin, planted and manually watered chamomile, waited for the care action to unlock, then produced a starred crop. Refilled the can, harvested through the tools menu, fulfilled an order, bought the next bed for 55 leaves and watered two beds together. A reload retained the fifth bed, both crops, six water and nine leaves.
- At 1440 × 960, inspected the garden, contextual menu, fairy collection and species market. Shared atlas bounds work at both tested sizes; no browser console errors were recorded.
- JavaScript syntax checks and all 26 gameplay tests pass. Screenshots are refreshed from the running version.

## Earlier v2.1 Windows package — 1 December 2026

- Built the x64 WinForms/WebView2 host using the Windows .NET Framework compiler and pinned Microsoft.Web.WebView2 SDK 1.0.4370.26.
- The 4,450,304-byte EXE embeds all fourteen runtime game files, the managed WebView2 bindings, native loader and vendor notices. It does not need the source folder or a running HTTP server.
- Ran the packaged `--verify-to` check: payload SHA-256 and file count pass; WebView2 Runtime 158.0.4370.45 is detected. The current EXE checksum is in `downloads/SHA256SUMS.txt`.
- Launched the native window from the executable. Windows accessibility inspection and visual capture showed the complete garden, Odette, starting economy, in-scene bed controls and the new art at the local virtual origin.
- The full planting, care, upgrades and reload playthrough above was performed in the browser build. Native-window export/import and restart persistence have not been exhaustively tested. Both builds use the same gameplay and save code; desktop browser storage is intentionally separate.

## Limits

The automated simulation is a gameplay-rule check, not a long-term balance study. Browser coverage is a focused playthrough, not an exhaustive device or accessibility audit. This is a local-save static game; cloud saves, multiplayer, a backend and a live hosting deployment are outside this version. Remote publication status is recorded separately from these local checks.


## Version 3.1 — movement, service, commissions and accounts

- All 45 Node tests pass. New coverage includes static and moving obstacles, all eight bed approaches, pond and notice-board reachability, keyboard speed, staged arrivals, greetings, proximity-only deliveries, one-time tips, service streaks, automatic premium recipes and legacy save migration.
- Level gates and higher seed, species, fairy and upgrade costs are enforced by the gameplay model. Existing paid unlocks remain usable; XP is retained and levels use the new 160-XP threshold.
- Browser playthrough: planted and watered chamomile, walked to the pond and refilled from 7/8 to 8/8, harvested, greeted Aurora, assembled a bouquet and delivered it. The 29-leaf order plus 5-leaf tip changed the balance from 35 to 69. The customer left and the queue advanced.
- WASD movement, left-click destinations, anchored bed menus, Escape cancellation and a sequential watering tour were exercised through the UI. A reload retained crops, water, currency and service progress.
- A last-customer selection edge case has a regression test. Module and CSS URLs carry the release version so an update cannot combine new UI code with cached older modules.
- The new notice board was reached through its in-scene button. The tea-house commission consumed six normal roses and awarded exactly 80 leaves plus one nectar; the other two offers became unavailable for the day. A 25-leaf seed purchase then produced income 80, spending 25, net 55 and balance 104 in the daily report. Reload preserved the completed offer and finances.
- Automated checks reject wrong quality, insufficient stock, delivery away from the board, repeated claims and malformed save data. New flower purchases do not reroll that day's offers. Day changes reset offers and accounts without losing the balance or garden.
- At 390 × 844, the commission cards stack, the summary scrolls within the window and the page has no horizontal overflow. New screenshots are from the running game. No console errors or warnings appeared in the successful final playthrough.
- The supplied 2048 × 2048 RGBA logo is preserved byte-for-byte. PNG icons retain alpha; the ICO has valid 16/32/48/64/128/256 pixel PNG frames. Website header, favicon, touch icon, manifest and Windows resources use the same image.

The UI checks are focused playthroughs, not exhaustive balance or accessibility testing. Existing saves start accounting from the update; earlier transactions cannot be reconstructed.

## Version 3.1 Windows package — 2 December 2026

- The final x64 EXE is 7,210,496 bytes, assembly version 3.1.0.0. It embeds 23 runtime site files, including the commission module and shared branding.
- The packaged `--verify-to` check returned PASS. Payload SHA-256: `4c9979933941a67181fd7ecfa5d9c68849cda68dbf0730227013fe3f11c3a877`. WebView2 Runtime 158.0.4370.45 was detected.
- Executable SHA-256: `08e7ae232c339ec7850a8616c5614766a1f3679eefe7692584cafdde6cd88d59`, also recorded in `downloads/SHA256SUMS.txt`.
- Opened the final EXE with the existing desktop test profile. The native accessibility tree showed day 1, 200 leaves, 14 nectar, level 2, four mature beds, eight served customers and the new special-order-board control. Previously played progress survived the update.
- `docs/windows-app.jpg` is the earlier version-3 native-window capture showing the lotus window icon and garden. The new commissions and accounts are shown in the browser screenshots. Cross-device save transfer and all native input combinations have not been exhaustively tested.
