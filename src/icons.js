// Small source-native pixel items; the supplied character and flower files stay unchanged.
const p = {
  ink: "#68775b",
  leaf: "#8fa876",
  light: "#d9e4ad",
  wood: "#bd9471",
  cream: "#fff0c8",
  gold: "#deb669",
  pink: "#cf9cac",
  blue: "#9bbdc3",
  purple: "#aaa0c8",
};
const r = (x, y, w, h, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${p[c] || c}"/>`;
const shapes = {
  plots:
    r(2, 8, 22, 12, "wood") +
    r(4, 10, 18, 8, "#826e55") +
    r(8, 5, 2, 10, "leaf") +
    r(5, 5, 4, 2, "light") +
    r(17, 5, 2, 10, "leaf") +
    r(18, 3, 4, 3, "light"),
  watering:
    r(5, 9, 12, 11, "blue") +
    r(4, 7, 14, 3, "ink") +
    r(9, 4, 6, 2, "ink") +
    r(7, 5, 2, 4, "ink") +
    r(15, 5, 2, 4, "ink") +
    r(17, 12, 4, 3, "blue") +
    r(20, 8, 3, 6, "blue") +
    r(21, 7, 4, 2, "ink") +
    r(7, 11, 3, 7, "cream"),
  soil:
    r(5, 9, 15, 13, "wood") +
    r(7, 6, 11, 4, "cream") +
    r(10, 3, 5, 4, "wood") +
    r(11, 12, 3, 7, "leaf") +
    r(8, 12, 4, 3, "leaf") +
    r(14, 10, 4, 3, "light"),
  sign:
    r(3, 6, 20, 12, "wood") +
    r(5, 8, 16, 8, "cream") +
    r(6, 18, 3, 5, "wood") +
    r(17, 18, 3, 5, "wood") +
    r(11, 10, 4, 4, "pink") +
    r(12, 14, 2, 2, "leaf"),
  hive:
    r(6, 6, 14, 15, "gold") +
    r(4, 10, 18, 2, "wood") +
    r(4, 15, 18, 2, "wood") +
    r(5, 20, 16, 2, "wood") +
    r(10, 2, 6, 4, "gold") +
    r(11, 17, 4, 4, "ink") +
    r(21, 3, 3, 3, "cream"),
  well:
    r(5, 13, 16, 10, "blue") +
    r(3, 12, 20, 3, "cream") +
    r(5, 5, 2, 9, "wood") +
    r(19, 5, 2, 9, "wood") +
    r(3, 3, 20, 3, "wood") +
    r(12, 6, 2, 7, "gold") +
    r(8, 17, 6, 2, "cream") +
    r(15, 20, 4, 2, "cream"),
  lanterns:
    r(11, 2, 4, 3, "ink") +
    r(8, 5, 10, 2, "wood") +
    r(6, 7, 14, 13, "wood") +
    r(8, 8, 10, 10, "gold") +
    r(11, 10, 4, 6, "cream") +
    r(8, 20, 10, 2, "wood"),
  arch:
    r(3, 6, 3, 17, "wood") +
    r(20, 6, 3, 17, "wood") +
    r(5, 4, 16, 3, "leaf") +
    r(8, 2, 10, 2, "leaf") +
    r(3, 8, 3, 3, "pink") +
    r(20, 14, 3, 3, "pink") +
    r(10, 3, 3, 3, "cream"),
  pond:
    r(5, 11, 16, 10, "blue") +
    r(2, 13, 22, 6, "blue") +
    r(7, 13, 4, 2, "cream") +
    r(13, 15, 7, 3, "leaf") +
    r(15, 12, 3, 4, "pink") +
    r(16, 12, 1, 2, "cream"),
  pet:
    r(2, 5, 7, 13, "wood") +
    r(4, 3, 6, 3, "gold") +
    r(5, 7, 3, 7, "cream") +
    r(10, 12, 10, 8, "wood") +
    r(16, 7, 7, 9, "gold") +
    r(17, 4, 3, 5, "wood") +
    r(21, 10, 2, 2, "ink") +
    r(12, 20, 3, 2, "ink") +
    r(20, 19, 3, 2, "ink"),
  fertilizer:
    r(6, 9, 14, 13, "wood") +
    r(8, 6, 10, 3, "cream") +
    r(10, 3, 6, 3, "wood") +
    r(11, 12, 4, 5, "leaf") +
    r(9, 13, 8, 3, "light"),
  potion:
    r(9, 2, 8, 3, "wood") +
    r(10, 5, 6, 4, "blue") +
    r(6, 9, 14, 12, "blue") +
    r(8, 13, 10, 7, "purple") +
    r(8, 10, 2, 8, "cream") +
    r(11, 18, 6, 2, "pink"),
  tea:
    r(4, 10, 15, 10, "cream") +
    r(19, 11, 4, 2, "gold") +
    r(22, 12, 2, 5, "gold") +
    r(18, 17, 5, 2, "gold") +
    r(3, 20, 19, 2, "wood") +
    r(9, 3, 2, 5, "blue") +
    r(14, 1, 2, 6, "blue") +
    r(6, 12, 11, 2, "wood") +
    r(11, 15, 3, 3, "leaf"),
  perfume:
    r(10, 2, 6, 3, "gold") +
    r(11, 5, 4, 3, "wood") +
    r(6, 8, 14, 13, "pink") +
    r(8, 10, 2, 9, "cream") +
    r(10, 12, 8, 5, "cream") +
    r(13, 13, 2, 3, "purple"),
};
export function itemArt(id) {
  return `<svg class="item-art" viewBox="0 0 26 26" aria-hidden="true" shape-rendering="crispEdges">${shapes[id] || shapes.soil}</svg>`;
}
