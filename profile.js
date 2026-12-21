const key = "brisa-entrenador";
export function trainerName() {
  return localStorage.getItem(key) || "Kael";
}
export function saveTrainer(name) {
  localStorage.setItem(key, name.trim().slice(0, 16) || "Kael");
}
