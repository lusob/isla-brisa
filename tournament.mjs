import { worlds } from "./worlds.mjs";
export const stages = [
  ["Muelle Coral", 13, 82],
  ["Bosque Mango", 26, 52],
  ["Puente Bruma", 49, 63],
  ["Villa Molino", 81, 66],
  ["Risco Ámbar", 71, 40],
  ["Cumbre Nevada", 80, 17],
  ["Palacio del Sol", 47, 10],
];
export const formats = [
  "Al ganar, rival más fácil",
  "Al ganar, rival más difícil",
  "Suizo por puntos",
];
export const trainers = [
  ["Nico", 16, 75, 77, 12, 18, 143],
  ["Lía", 10, 47, 123, 15, 12, 127],
  ["Bruno", 66, 95, 57, 106, 107, 68],
  ["Iris", 92, 89, 42, 93, 94, 105],
  ["Teo", 7, 91, 55, 121, 130, 9],
  ["Maya", 43, 103, 70, 45, 71, 3],
  ["Kai", 25, 82, 135, 125, 145, 26],
  ["Nerea", 35, 40, 78, 122, 36, 149],
  ["Leo", 27, 112, 59, 28, 142, 248],
  ["Vera", 63, 80, 97, 65, 282, 150],
  ["Álex", 37, 126, 78, 257, 146, 244],
  ["Jade", 1, 76, 470, 123, 148, 384],
  ["Darío", 4, 306, 59, 475, 6, 383],
  ["Alba", 86, 87, 471, 124, 144, 245],
  ["Orion", 133, 376, 373, 448, 381, 483],
];
export const scoreText = (n) => String(n).replace(".5", "½").replace("0½", "½");
export function fresh(elo = 1000, format = 1, world = 0) {
  const players = [
    "Kael",
    ...(worlds[world].names ?? trainers.map((t) => t[0])),
  ].map((name, id) => ({
    name,
    id,
    points: 0,
    met: [],
    elo: id
      ? Math.round(
          elo + worlds[world].boost + (id - 8) * Math.min(95, elo / 10),
        )
      : elo,
  }));
  return {
    players,
    world,
    format,
    progressionVersion: 2,
    history: [],
    moves: [],
    active: false,
  };
}
export function rank(t) {
  const tie = (p) => p.met.reduce((sum, id) => sum + t.players[id].points, 0);
  return [...t.players].sort(
    (a, b) => b.points - a.points ||
      (a.points === stages.length ? Number(b.id === 0) - Number(a.id === 0) : 0) ||
      tie(b) - tie(a) || a.id - b.id,
  );
}
export function opponent(t) {
  const me = t.players[0],
    last = t.history.at(-1);
  if (t.history.length >= stages.length) return null;
  const previous = last
    ? t.players[last.id].elo
    : me.elo + worlds[t.world ?? 0].boost;
  const step =
    last && t.format !== 2
      ? Math.sign(0.5 - last.score) * (t.format === 0 ? 1 : -1)
      : 0;
  function cost(p) {
    const distance = Math.abs(p.elo - previous);
    if (t.format === 2)
      return Math.abs(me.points - p.points) * 10000 + Math.abs(me.elo + worlds[t.world ?? 0].boost - p.elo);
    return (
      (step && Math.sign(p.elo - previous) !== step ? 10000 : 0) + distance
    );
  }
  return t.players
    .slice(1)
    .filter((p) => !me.met.includes(p.id))
    .sort((a, b) => cost(a) - cost(b))[0];
}
// Choose a complete set of pairings with minimum score difference and no rematches.
function pair(players) {
  const cache = new Map();
  function visit(mask) {
    if (!mask) return { cost: 0, pairs: [] };
    if (cache.has(mask)) return cache.get(mask);
    const i = 31 - Math.clz32(mask),
      a = players[i];
    let best = { cost: Infinity };
    for (let j = i - 1; j >= 0; j--) {
      const b = players[j];
      if (!(mask & (1 << j)) || a.met.includes(b.id)) continue;
      const rest = visit(mask ^ (1 << i) ^ (1 << j));
      const cost = rest.cost + Math.abs(a.points - b.points);
      if (cost < best.cost) best = { cost, pairs: [[a, b], ...rest.pairs] };
    }
    cache.set(mask, best);
    return best;
  }
  return visit((1 << players.length) - 1).pairs;
}
export function finish(t, score, reason) {
  const me = t.players[0],
    rival = opponent(t);
  if (!rival || !t.active) return;
  const pairs = pair(rank(t).filter((p) => p.id && p !== rival));
  const expected = (a, b) => 1 / (1 + 10 ** ((b.elo - a.elo) / 400));
  function play(a, b, s) {
    a.met.push(b.id);
    b.met.push(a.id);
    a.points += s;
    b.points += 1 - s;
  }
  for (const [a, b] of pairs) {
    const e = expected(a, b),
      draw = 0.8 * e * (1 - e),
      r = Math.random();
    play(a, b, r < e - draw / 2 ? 1 : r < e + draw / 2 ? 0.5 : 0);
  }
  play(me, rival, score);
  const delta = Math.max(
    400 - me.elo,
    Math.min(2800 - me.elo, Math.round(24 * (score - expected(me, rival)))),
  );
  me.elo += delta;
  t.history.push({ id: rival.id, score, delta, reason });
  t.active = false;
  t.moves = [];
}
