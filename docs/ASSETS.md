# Artwork and assets

The project owner supplied the ten fairy portraits and the flower guide on 30 November 2026 for integration into this game. The original PNG files were copied unchanged. This repository does not claim that those images were drawn by hand in JavaScript, and does not assign a separate third-party reuse license to the supplied illustrations.

| Game character | Supplied file suffix / theme |
| --- | --- |
| Mira | 18_56_41-7 — golden fairy with straw hat |
| Nil | 18_56_35-1 — green lotus fairy |
| Lale | 18_56_36-2 — pink flower fairy |
| Flora | 18_56_37-3 — spring fairy with mint hair |
| Aurora | 18_56_38-4 — peach gown and star wand |
| Defne | 18_56_39-5 — teal leaf fairy |
| Moka | 18_56_40-6 — mushroom fairy |
| Hazel | 18_56_42-8 — autumn leaf fairy |
| Amber | 18_56_43-9 — caramel fairy |
| Ember | 18_56_44-10 — orange-haired forest mage |

`assets/flowers-guide.png` is the supplied 971 × 1619 flower chart. `src/data.js` defines nineteen UI crop rectangles. Nested SVG viewports clip out chart labels and rules without modifying the bitmap. Flower names and gameplay values are game content, not botanical advice.

`src/art.js` draws the woodland and small world objects on a 640 × 360 integer grid. `src/icons.js` draws pixel item icons as SVG rectangles. The original `assets/rose.svg`, `daisy.svg` and `lavender.svg` remain as source-native icons; the rose is used in the brand and favicon.

`docs/screenshot.jpg`, `fairies.jpg` and `flower-market.jpg` are browser captures of the running v2 game. No generated concept images are presented as gameplay screenshots.
