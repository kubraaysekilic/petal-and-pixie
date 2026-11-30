# Petal & Pixie

A cozy flower-shop game with a Turkish interface. Start with Odette, four garden beds and eight chamomile seeds. Grow flowers, fulfil bouquets, earn leaves, and choose how to expand your garden.

![The running game](docs/screenshot.jpg)

## Windows app

[Download Petal-and-Pixie.exe](https://github.com/kubraaysekilic/petal-and-pixie/raw/refs/heads/main/downloads/Petal-and-Pixie.exe) — a single 64-bit Windows executable, about 4.5 MB. Double-click it to play in its own window; no Python, terminal or local server is needed. Uses .NET Framework 4.8 and the installed WebView2 Runtime. All game assets are embedded.

Keep the `PetalPixie-data` folder beside the EXE to preserve saves. Browser saves can be transferred through the in-game JSON backup controls. See [Windows instructions and build source](docs/WINDOWS.md).

## Play locally

Python 3 serves the files; there are no runtime packages or build steps.

```sh
git clone https://github.com/kubraaysekilic/petal-and-pixie.git
cd petal-and-pixie
python -m http.server 5175 --bind 127.0.0.1
```

Open **http://127.0.0.1:5175/**. ES modules require HTTP, so opening `index.html` directly will not work. Stop the server with Ctrl+C.

## Growing the shop

- **19 flowers:** each has its own seed cost, growth time, sale value and colour family. Buy a species once, then replenish its consumable seeds.
- **10 playable fairies:** Odette is available at the start. Every purchased fairy includes a signature flower and five seeds, a passive bonus and a daily ability. Switching characters is free; the ability allowance is shared across characters.
- **Bouquets:** three customers are available at a time. Match exact recipes, colour requests or three-species arrangements. Later premium orders require at least one starred flower. Regular customers leave larger tips.
- **Garden care:** plant, water and harvest. Care after 35% growth guarantees starred flowers; fertilizer improves quality and yield, while potions finish growth immediately. Every fifth harvest of a species also earns stars.
- **Progression:** unlock up to eight beds, improve watering, soil, the shop sign, the beehive and the well. Six chapters, six achievements, daily tasks and a flower album track progress.
- **Workshop:** turn normal flowers and nectar into fertilizer, growth potions, tea or perfume. Sell products and surplus flowers directly, or reserve stock for bouquets.
- **Changing days:** sunshine helps yellow flowers, rain waters new seeds, a breeze improves sales, moonlight improves blue/purple flower quality, and festivals raise bouquet income. Every third day discounts seeds by 15%.
- **Visitors:** five rotating encounters offer a paid trade or a free helping option. Their rewards include seeds, quality flowers, nectar and workshop supplies.
- **Garden additions:** lanterns and a rose arch improve bouquet income; a decorated pond supplies nectar. Buy a beehive for daily honey or adopt Fındık, the squirrel, and feed it a flower for materials.
- **Recovery:** a forest trip every 45 seconds provides coins, nectar and seeds. An emergency seed gift prevents an empty garden from becoming a dead end.

![Playable fairy collection](docs/fairies.jpg)

## Controls

1. In **Bahçe**, click a garden bed **inside the scene**. Its menu offers seeds and planting, watering, care, fertilizer, potions or harvest according to its current state. Click a locked bed to buy the next expansion. The watering-can button beside the weather opens refill, water-all and harvest-all controls.
2. Choose a customer. Click flowers on the shelf to fill the bouquet. **★ Kaliteli** switches to quality stock. **Buketi çöz** returns every reserved flower; **Teslim et** activates only for a matching order.
3. Spend leaves in **Pazar**, choose a purchased character in **Periler**, and make or sell items in **Atölye**.
4. Collect task and achievement rewards from **Defter**. After four deliveries, end the day whenever you are ready. You can keep playing the same day; flowers never wilt and customers never abandon orders.
5. The question mark opens gameplay help. Click the weather to see its effect. Sound is optional and starts only after a click.

![Contextual garden bed menu](docs/plot-menu.jpg)

![Flower market](docs/flower-market.jpg)

## Saves

Progress saves automatically in this browser under `petal-and-pixie-v2`. The settings button supports JSON export, validated import, and a confirmed new-game reset. Version-one saves migrate currency, flowers, crops and upgrades into the new progression system; the original v1 storage entry remains intact.

Saves are local to the browser origin. `localhost` and `127.0.0.1`, different ports, and different devices have separate saves. Export before clearing browser storage. A visible notice appears if saving fails. Watered crops continue growing according to the device clock while the page is closed. Day changes are manual; there is no offline shop income or cloud synchronization.

## Development

Vanilla JavaScript ES modules, HTML, CSS, Canvas 2D, SVG and Web Audio. The app loads no external fonts, analytics or runtime services.

```text
src/data.js       Flower, fairy, upgrade, quest and encounter catalogs
src/game.js       Pure gameplay rules, economy and save migration/validation
src/main.js       UI, local saves, dialogs, audio and interactions
src/art.js        Canvas woodland, weather, beds and purchased decorations
src/icons.js      Source-native pixel item icons
src/sprites.js    Shared transparent atlas rendering for UI and Canvas
src/sprite-data.js Sprite viewports; stable IDs preserve existing saves
assets/pixel/     Original fairy and flower atlases
assets/           Source-native SVG icons
tests/            Node built-in gameplay test suite
docs/             Screenshots from the running app and verification notes
desktop/          C# WinForms/WebView2 host and pinned SDK build script
downloads/        Tested Windows executable and SHA-256 checksum
```

Node.js 22 or newer is needed only for tests:

```sh
npm test
```

The 26 tests cover consumption and conservation of resources, exact growth timing, quality, unlock costs, character bonuses, recipe matching, one-time rewards, weather, encounters, crafting, save validation/migration, and a fifteen-day progression simulation. See [verification notes](docs/VERIFICATION.md).

The layout adapts to narrow screens. Native buttons support keyboard play, visible focus, reduced animation and accessible labels. There are no real-money purchases.

## Artwork

Version 2.1 uses two newly generated transparent pixel-art atlases: ten original fairies and nineteen flowers. Reference pictures informed the colour palette and cozy mood; those input files are no longer shipped in the current version. The woodland, growth indicators, decorations and item icons are drawn in source code. See [asset notes](docs/ASSETS.md) and [art direction](docs/ART-DIRECTION.md). Screenshots show the running game.

The fairy names are **Odette, Aurora, Snow, Belle, Ariel, Merida, Tiana, Mulan, Elina and Rosella**. Existing character IDs, purchases, abilities and saved gardens remain compatible.

## Hosting

All paths are relative, so the folder can be served by any static web host. This repository contains source and screenshots; publishing source does not automatically enable GitHub Pages. There is no backend, multiplayer system or server-side protection against editing a local save.
