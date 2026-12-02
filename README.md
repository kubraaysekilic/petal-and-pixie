# Petal & Pixie

<img src="assets/brand/icon-192.png" alt="Petal & Pixie lotus and butterflies" width="96" />

A cozy flower-shop game with a Turkish interface. Walk through the garden, grow flowers, greet customers and deliver bouquets. Start with Odette, four beds and eight chamomile seeds, then save for new flowers, fairies and equipment.

![The running game](docs/screenshot.jpg)

## Windows app

[Download Petal-and-Pixie.exe](https://github.com/kubraaysekilic/petal-and-pixie/raw/refs/heads/main/downloads/Petal-and-Pixie.exe) — a single 64-bit Windows executable, version 3.1. Double-click it to play in its own window; no Python, terminal or local server is needed. Uses .NET Framework 4.8 and the installed WebView2 Runtime. All game assets and the lotus icon are embedded.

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
- **Customers:** visitors walk in from the path, queue up and leave after service. Greet them nearby to reveal their order. Close the shop to pause new arrivals. Match exact recipes, colour requests or three-species arrangements; premium orders need a starred flower. Prepare a matching bouquet automatically or choose each flower yourself.
- **Service:** accepted orders earn a 5–8 leaf tip within 90 seconds, 2 within 180 seconds, then no speed tip. Every third fast service earns nectar. Customers remain patient; there is no failed-order penalty. Service time pauses outside the garden and while the app is hidden. Regular-customer friendship also increases the base payout.
- **Special packages:** three offers appear on the notice board each day; choose one. Bulk, quality and mixed-species packages consume the specified shelf stock. Walk the parcel to the board for leaves, nectar and 12 XP. Offers use flowers already unlocked at the start of that day.
- **Daily accounts:** review income, spending, net change, tips, harvests and tomorrow's weather before ending the day. Unclaimed daily rewards are shown as a reminder.
- **Garden care:** plant, water and harvest. Care after 35% growth guarantees starred flowers; fertilizer improves quality and yield, while potions finish growth immediately. Every fifth harvest of a species also earns stars.
- **Progression:** flower species cost 180–3,200 leaves and fairies cost 650–3,000, with level requirements. Each level takes 160 XP. Seeds remain consumable purchases. Unlock up to eight beds and improve watering, soil, the shop sign, beehive and water capacity. Six chapters, six achievements, daily tasks and a flower album track progress.
- **Workshop:** turn normal flowers and nectar into fertilizer, growth potions, tea or perfume. Sell products and surplus flowers directly, or reserve stock for bouquets.
- **Changing days:** sunshine helps yellow flowers, rain waters new seeds, a breeze improves sales, moonlight improves blue/purple flower quality, and festivals raise bouquet income. Every third day discounts seeds by 15%.
- **Visitors:** five rotating encounters offer a paid trade or a free helping option. Their rewards include seeds, quality flowers, nectar and workshop supplies.
- **Garden additions:** lanterns and a rose arch improve bouquet income; a decorated pond supplies nectar. Buy a beehive for daily honey or adopt Fındık, the squirrel, and feed it a flower for materials.
- **Recovery:** a forest trip every 45 seconds provides coins, nectar and seeds. An emergency seed gift prevents an empty garden from becoming a dead end.

![Playable fairy collection](docs/fairies.jpg)

## Controls

1. Walk with **WASD / arrow keys**, or **left-click the ground** to find a route around the shop, pond, beds and waiting customers. **E** interacts nearby; **Esc** cancels the current walk or unfinished action.
2. Click a bed **inside the scene**. A speech bubble points to it; actions become available when your fairy arrives. Plant, water, care for or harvest the crop. Click a locked bed to buy the next expansion. Walk to the **left pond bank** to refill the can; its menu also starts sequential watering and harvest tours.
3. Click a customer, walk over and take their order. **Tarife göre hazırla** assembles it from stock; alternatively click flowers on the shelf and use **★ Kaliteli** for starred stock. **Buketi çöz** returns every reserved flower. **Müşteriye götür** walks over and delivers only a matching bouquet.
4. Spend leaves in **Pazar**, choose a purchased character in **Periler**, and make or sell items in **Atölye**.
5. Collect task and achievement rewards from **Defter**. After four deliveries, end the day whenever you are ready. You can keep playing the same day; flowers never wilt and customers never abandon orders.
6. The question mark opens gameplay help. Click the weather to see its effect. Sound is optional and starts only after a click.

![Contextual garden bed menu](docs/plot-menu.jpg)

![Refilling at the pond](docs/pond.jpg)

![Taking a customer's order](docs/customers.jpg)

![Daily special packages](docs/commissions.jpg)

![Daily shop accounts](docs/day-summary.jpg)

![Flower market](docs/flower-market.jpg)

## Saves

Progress saves automatically in this browser under `petal-and-pixie-v2`, including position, visitors and service timers. The settings button supports JSON export, validated import, and a confirmed new-game reset. Version-one saves migrate currency, flowers, crops and upgrades into the new progression system; the original v1 storage entry remains intact. Older v2 saves gain the village state automatically. Purchases remain unlocked even below the new level requirements; XP is retained, but the displayed level uses the new 160-XP threshold.

Saves are local to the browser origin. `localhost` and `127.0.0.1`, different ports, and different devices have separate saves. Export before clearing browser storage. A visible notice appears if saving fails. Daily income and expense tracking begins when an older save is first opened in this version. Watered crops continue growing according to the device clock while the page is closed. Day changes are manual; there is no offline shop income or cloud synchronization.

## Development

Vanilla JavaScript ES modules, HTML, CSS, Canvas 2D, SVG and Web Audio. The app loads no external fonts, analytics or runtime services.

```text
src/data.js       Flower, fairy, upgrade, quest and encounter catalogs
src/game.js       Pure gameplay rules, economy and save migration/validation
src/main.js       UI, local saves, dialogs, audio and interactions
src/navigation.js Grid paths, obstacles, keyboard movement and proximity
src/village.js    Customer arrivals, queues, greetings and service tips
src/commissions.js Daily special packages and fixed species pools
src/garden-ui.js  Anchored bed, pond and customer menu contents
src/art.js        Canvas woodland, walking, watering, particles and weather
src/icons.js      Source-native pixel item icons
src/sprites.js    Shared transparent atlas rendering for UI and Canvas
src/sprite-data.js Sprite viewports; stable IDs preserve existing saves
assets/pixel/     Original fairy and flower atlases
assets/brand/     Owner-supplied lotus logo, PNG icons and Windows ICO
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

The 45 tests cover resource conservation, growth, quality, unlock costs and levels, character bonuses, recipe matching, one-time rewards, weather, crafting, save migration, routes and collisions, customer arrivals, proximity, service rewards and a fifteen-day progression simulation. See [verification notes](docs/VERIFICATION.md).

The layout adapts to narrow screens. Native buttons support keyboard play, visible focus, reduced animation and accessible labels. There are no real-money purchases.

## Artwork

The game uses two original transparent pixel-art atlases: ten fairies and nineteen flowers. Character and flower reference pictures informed the palette and mood; those input files are not shipped. The separately supplied lotus-and-butterfly logo is used directly, as requested, for the EXE, window, website and browser icons. The woodland, growth indicators, decorations and item icons are drawn in source code. See [asset notes](docs/ASSETS.md) and [art direction](docs/ART-DIRECTION.md). Screenshots show the running game.

The fairy names are **Odette, Aurora, Snow, Belle, Ariel, Merida, Tiana, Mulan, Elina and Rosella**. Existing character IDs, purchases, abilities and saved gardens remain compatible.

## Hosting

All paths are relative, so the folder can be served by any static web host. This repository contains source and screenshots; publishing source does not automatically enable GitHub Pages. There is no backend, multiplayer system or server-side protection against editing a local save.
