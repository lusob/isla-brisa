const files = {
  a: "a",
  alfa: "a",
  be: "b",
  barco: "b",
  bravo: "b",
  ce: "c",
  casa: "c",
  de: "d",
  dado: "d",
  delta: "d",
  e: "e",
  eco: "e",
  efe: "f",
  faro: "f",
  ge: "g",
  gato: "g",
  hache: "h",
  hugo: "h",
};
const numbers = "cero uno dos tres cuatro cinco seis siete ocho".split(" ");
const pieces = {
  peon: "p",
  caballo: "n",
  alfil: "b",
  torre: "r",
  rey: "k",
  dama: "q",
  reina: "q",
};
export const commands = [
  "pausa",
  "pausar",
  "continuar",
  "reanudar",
  "cine",
  "tablero",
  "cenital",
  "silencio",
  "activar música",
  "apagar música",
  "apagar micrófono",
  "confirmar",
  "confirmo",
  "adelante",
  "cancelar",
  "enroque corto",
  "enroque largo",
];
export const grammar = JSON.stringify([
  ...new Set([
    ...Object.keys(files).flatMap((w) =>
      numbers.slice(1).map((n) => w + " " + n),
    ),
    ...Object.keys(files),
    ...numbers,
    ...Object.keys(pieces),
    "peón",
    "mueve",
    "mover",
    "desde",
    "hasta",
    "por",
    "en",
    "toma",
    "captura",
    "corona",
    "promoción",
    ...commands,
    "[unk]",
  ]),
]);
export const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,¿?¡!]/g, "")
    .trim();
export function parseMove(text, moves) {
  const line = normalize(text).replace(/([a-h])([1-8])/g, "$1 $2");
  const tokens = line.split(/\s+/);
  if (line === "enroque corto" || line === "enroque largo")
    return moves.find((m) =>
      m.flags.includes(line.endsWith("corto") ? "k" : "q"),
    );
  if (tokens.includes("[unk]")) return;
  const squares = [],
    roles = [];
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i],
      rank =
        numbers.indexOf(tokens[i + 1]) > 0
          ? numbers.indexOf(tokens[i + 1])
          : Number(tokens[i + 1]);
    if (files[w] && rank >= 1 && rank <= 8) {
      squares.push(files[w] + rank);
      i++;
    } else if (pieces[w]) roles.push(pieces[w]);
    else if (
      ![
        "mueve",
        "mover",
        "desde",
        "hasta",
        "por",
        "en",
        "toma",
        "captura",
        "corona",
        "promocion",
        "de",
        "a",
      ].includes(w)
    )
      return;
  }
  if (!squares.length || squares.length > 2) return;
  const dest = squares.at(-1),
    origin = squares.length === 2 ? squares[0] : null;
  const promotion = roles.at(-1);
  const options = moves.filter(
    (m) =>
      m.to === dest &&
      (!origin || m.from === origin) &&
      (!m.promotion ||
        m.promotion === ("qrbn".includes(promotion) ? promotion : "q")) &&
      (!roles.length || m.promotion || m.piece === roles[0]),
  );
  return options.length === 1 ? options[0] : undefined;
}
