const keys = { w: "brisa-entrenador", b: "brisa-entrenador-2" };
export function trainerName(side = "w") {
  return localStorage.getItem(keys[side]) || (side === "w" ? "Kael" : "Lyra");
}
export function saveTrainer(name, side = "w") {
  const clean = name.trim().slice(0, 16);
  if (clean) localStorage.setItem(keys[side], clean);
  else localStorage.removeItem(keys[side]);
}
