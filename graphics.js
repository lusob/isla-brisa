const key = "brisa-graficos";
const levels = [
  {
    name: "Rendimiento",
    scale: 0.76,
    pixels: 950000,
    shadow: 0,
    dust: 8,
    idle: 10,
  },
  {
    name: "Equilibrada",
    scale: 1,
    pixels: 1900000,
    shadow: 1024,
    dust: 24,
    idle: 20,
  },
  {
    name: "Alta",
    scale: 1.6,
    pixels: 4300000,
    shadow: 2048,
    dust: 54,
    idle: 60,
  },
];
const choices = ["auto", "0", "1", "2"];
const saved = localStorage.getItem(key);
let choice = choices.includes(saved) ? saved : "auto";
const baseline =
  navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 ? 0 : 1;
let tier = choice === "auto" ? baseline : Number(choice);
let apply = () => {},
  count = 0,
  elapsed = 0,
  fast = 0,
  slow = 0;
function resetSample() {
  count = elapsed = fast = slow = 0;
}
export const graphics = {
  get profile() {
    return levels[tier];
  },
  get fullDetail() {
    return choice === "2";
  },
  connect(update) {
    apply = update;
    apply();
  },
  resize(renderer) {
    const { scale, pixels } = levels[tier];
    const ratio = Math.min(
      Math.max(1.25, devicePixelRatio),
      scale,
      Math.sqrt(pixels / (innerWidth * innerHeight)),
    );
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
  },
  sample(ms, active) {
    if (choice !== "auto") return;
    if (!active || document.hidden || ms <= 0) {
      resetSample();
      return;
    }
    elapsed += Math.min(250, ms);
    count++;
    if (elapsed < 1200) return;
    const avg = elapsed / count;
    count = elapsed = 0;
    slow = avg > 29 ? slow + 1 : 0;
    fast = avg < 18.5 ? fast + 1 : 0;
    if (tier > 0 && slow >= 2) tier--;
    else if (tier < 2 && fast >= 10) tier++;
    else return;
    resetSample();
    apply();
  },
  controls() {
    return `<label>Calidad gráfica<select name="graphics">${choices.map((v, i) => `<option value="${v}" ${v === choice ? "selected" : ""}>${i === 0 ? "Automática · " + levels[tier].name : levels[i - 1].name}</option>`).join("")}</select></label>
   <p>Automática ajusta la resolución, las sombras y las animaciones según la fluidez. Elige Rendimiento si notas tirones.</p>`;
  },
  set(value) {
    if (!choices.includes(value) || value === choice) return;
    choice = value;
    localStorage.setItem(key, choice);
    tier = value === "auto" ? baseline : Number(value);
    resetSample();
    apply();
  },
};
