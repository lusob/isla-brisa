export const worlds = [
  {
    name: "Isla Brisa",
    map: "route",
    title: "Guardián de la brisa",
    accent: 0x28b99b,
    boost: 0,
  },
  {
    name: "Isla Ascua",
    map: "ember",
    title: "Guardián del volcán",
    accent: 0xff6942,
    boost: 180,
    stages: [
      ["Bahía Carbón", 16, 83],
      ["Senda Cobriza", 24, 58],
      ["Paso de Obsidiana", 46, 48],
      ["Villa Candela", 78, 74],
      ["Meseta Roja", 85, 43],
      ["Cráter Solar", 76, 20],
      ["Palacio de la Llama", 50, 9],
    ],
    names:
      "Hugo Ada Enzo Ona Axel Gala Dante Celia Saúl Inés Héctor Mara Ares Vega Helio".split(
        " ",
      ),
    pools: [
      [37, 4, 58, 77, 155, 255, 390],
      [75, 76, 112, 208, 248, 306],
      [78, 59, 229, 136, 244],
      [65, 126, 257, 392, 467],
      [146, 6, 149, 373, 250],
      [244, 383, 485, 643, 493],
    ],
  },
  {
    name: "Isla Aurora",
    map: "frost",
    title: "Guardián de la aurora",
    accent: 0x82cdff,
    boost: 360,
    stages: [
      ["Puerto Nieve", 13, 80],
      ["Pinar Azul", 19, 49],
      ["Lago Espejo", 45, 60],
      ["Villa Boreal", 80, 72],
      ["Glaciar Celeste", 74, 41],
      ["Pico Polar", 82, 17],
      ["Palacio de Cristal", 51, 11],
    ],
    names:
      "Nil Luna Noel Eira Finn Coral Kairos Elia Galo Bianca Atlas Astrid Elio Selene Zenith".split(
        " ",
      ),
    pools: [
      [7, 86, 133, 220, 393, 363, 215],
      [9, 91, 395, 131, 460, 473],
      [245, 471, 134, 87, 359],
      [124, 448, 282, 121, 196],
      [144, 249, 380, 381, 484],
      [382, 483, 150, 644, 493],
    ],
  },
];
export function squad(world, id, original) {
  const w = worlds[world];
  if (!world) return original[id - 1];
  const chosen = [w.names[id - 1]];
  w.pools.forEach((pool, k) => {
    let j = Math.min(
      pool.length - 1,
      Math.floor(((id - 1) * pool.length) / 15),
    );
    if (k < 4) j = (j + k + id) % pool.length;
    while (chosen.includes(pool[j])) j = (j + 1) % pool.length;
    chosen.push(pool[j]);
  });
  return chosen;
}
