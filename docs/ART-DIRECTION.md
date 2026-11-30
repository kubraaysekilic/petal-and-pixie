# Art direction — 30 November 2026

Production assets were made with the **built-in image generation tool**, using new-image generation and `transparent_background: true`. The supplied references were not passed as editable images or copied into the output. The following is the production prompt brief, with the intended slot order recorded for maintenance.

## Fairy atlas brief

Create one unified sprite atlas for an original cozy fairy florist game. New original designs rather than replicas of supplied characters. Landscape 1536 × 1024; exactly five columns and two rows. Ten centred full-body fairies at the same scale with generous transparent gutters. No text, labels, grid, frames, backdrop, checkerboard, ground shadows or glows.

Use crisp low-resolution pixel-art styling, nearest-neighbour appearance, a restrained 20–30-colour palette, dark plum/olive outlines, compact round heads roughly half the figure height, large dark eyes with tiny highlights, rosy cheeks, small smiles and butterfly wings. Muted sage, cream, dusty pink, lavender and warm honey colours. Keep silhouettes legible at game scale.

Slot order, left to right, top row then bottom row:

1. Honey bob, chamomile beret, yellow petal apron and flower basket.
2. Midnight teal bob, drop-shaped hood, aqua dress and a blue flower.
3. Dusty rose twin side buns and a pink layered petal dress.
4. Sage braids, blossom crown, peach apron and watering can.
5. Lavender-white bob, crescent clip, ivory/lilac bell dress and star wand.
6. Dark green curls, leaf cap, cape, mint overalls and seed bag.
7. Chestnut bob, red mushroom beret, cream/red tunic and basket.
8. Dark auburn buns, leaf/acorn crown and ochre dress.
9. Caramel side ponytail, cream flower bow, apron and teacup.
10. Copper pixie hair, fern crown, green cape, orange hem and forest staff.

Actual output: **1536 × 1024 RGBA**, saved as `assets/pixel/fairies.png`. The display names were assigned afterwards; they are not instructions to imitate named film characters.

## Flower atlas brief

Create one unified original botanical sprite atlas. Square composition; five columns and four rows, nineteen flower sprites with the last cell blank. At least 25% transparent padding around each sprite. No backdrop, glow, shadow, frame, grid, writing or chart labels. Request a 1024-square layout, with consistent 32 × 40 or 40 × 40 pixel-art appearance, enlarged with crisp nearest-neighbour edges.

Use muted olive/plum outlines, three-tone shading, no gradients, and a coherent cream, yellow, dusty rose, lavender, periwinkle, sage and apricot palette. Give each flower a recognisable petal shape with a short stem and leaves; lavender and lilac may be small sprigs. Species in reading order: chamomile, rose, lavender, pansy, nasturtium, borage, dianthus, violet, daylily, marigold, cornflower, chive blossom, primrose, lilac, dandelion, elderflower, hibiscus, pale viola, crocus; final cell empty.

Actual output: **1254 × 1254 RGBA**, saved as `assets/pixel/flowers.png`. Runtime viewports use these actual dimensions, not the requested dimensions.

## Integration checks

- Preserve original generated PNG bytes and transparency.
- Share sprite bounds between menu cards and the canvas scene.
- Keep stable gameplay IDs; change only display names.
- Inspect pale and dark sprites on the actual garden and card backgrounds.
- Keep generation notes in documentation, outside player-facing UI.
