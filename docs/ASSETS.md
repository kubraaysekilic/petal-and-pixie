# Artwork and assets

Version 2.1 replaces the previously integrated reference pictures with newly generated, original game artwork. The owner's pictures were used only for style direction: small friendly fairies, botanical details, soft colours and pixel outlines. The source reference files are not included in the current game tree or source ZIP. Earlier Git commits retain their original history.

## Original atlases

Both images were created with the built-in image generation tool in **generation mode**, with transparent backgrounds. The generated PNG bytes and alpha channels are preserved. No character is a crop from an owner's reference picture.

| File | Contents | Dimensions |
| --- | --- | --- |
| `assets/pixel/fairies.png` | 5 × 2 atlas, ten original full-body fairies | 1536 × 1024 RGBA |
| `assets/pixel/flowers.png` | 5 × 4 atlas, nineteen flowers and one blank cell | 1254 × 1254 RGBA |

`src/sprite-data.js` contains viewport coordinates measured from each sprite's alpha bounds, excluding isolated transparent-edge specks. `src/sprites.js` shares those viewports between SVG UI rendering and Canvas drawing. The scene uses actual species artwork for mature crops, and unframed fairies stand in the woodland. Raster files are not resampled or background-removed in code.

| Display name | Stable save ID | New design |
| --- | --- | --- |
| Odette | `mira` | Honey bob, chamomile beret and yellow petal apron |
| Aurora | `nil` | Teal bob, raindrop hood and blue-flower dress |
| Snow | `lale` | Dusty rose buns and layered rose petals |
| Belle | `flora` | Sage braids, blossom crown and watering can |
| Ariel | `aurora` | Lavender bob, crescent clip and star wand |
| Merida | `defne` | Leaf cap, green cape and seed satchel |
| Tiana | `moka` | Mushroom beret, red tunic and basket |
| Mulan | `hazel` | Auburn buns, autumn leaves and ochre dress |
| Elina | `amber` | Caramel ponytail, cream apron and teacup |
| Rosella | `ember` | Copper pixie cut, fern crown and forest staff |

The stable IDs deliberately differ from the display names so existing v2 saves retain ownership, friendship, daily powers and the active fairy.

The nineteen flowers follow the catalogue order: chamomile, rose, lavender, pansy, nasturtium, borage, dianthus, violet, daylily, marigold, cornflower, chive blossom, primrose, lilac, dandelion, elderflower, hibiscus, pale viola and crocus. Names and values are game content.

## Source-native art and screenshots

`src/art.js` draws the woodland and small world objects on a 640 × 360 integer grid, with walking, watering, floating rewards, butterflies and chimney smoke. `src/icons.js` draws pixel item icons as SVG rectangles. The original `assets/rose.svg`, `daisy.svg` and `lavender.svg` remain source-native botanical icons.

## Shared application icon

Version 3.1 uses the owner's explicitly supplied lotus-and-butterfly image as the application logo. `assets/brand/logo.png` preserves the original 2048 × 2048 RGBA bytes. Unlike the character and flower references, this image was requested for direct use.

`desktop/build-icons.ps1` performs size and format conversion only, preserving transparency: PNGs at 192 and 512 pixels, and `app.ico` containing 16, 32, 48, 64, 128 and 256 pixel frames. The Windows executable, window/taskbar, browser favicon, touch icon, web manifest, page header and README all use this artwork. Re-run the icon script after replacing `logo.png`, then rebuild the EXE.

The JPG files in `docs/` are captures of the running game, including its garden, contextual bed menu, fairy collection and flower market. The generation brief is recorded in [ART-DIRECTION.md](ART-DIRECTION.md).
