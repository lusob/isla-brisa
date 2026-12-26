import { fresh, finish, opponent, rank } from "./tournament.mjs";
import { worlds } from "./worlds.mjs";
import assert from "node:assert/strict";
const elo = +(process.argv[2] ?? 1000);
const trials = 2000;
let seed = 20261222;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
for (const [w, world] of worlds.entries()) {
  const samples = Array.from({ length: 8 }, () => []);
  for (let i = 0; i < trials; i++) {
    const t = fresh(elo, w);
    for (let r = 0; r < 7; r++) {
      const p = opponent(t);
      assert.ok(!t.players[0].met.includes(p.id));
      samples[r].push(p.elo);
      t.active = true;
      finish(t, 1, "Mate");
    }
    assert.equal(rank(t)[0].id, 0);
    samples[7].push(t.players[0].elo);
  }
  console.log(
    world.name,
    samples
      .map((s) => {
        s.sort((a, b) => a - b);
        return [s[trials * 0.1], s[trials / 2], s[trials * 0.9]].join("/");
      })
      .join(" "),
  );
}
