// Envoltorio de Stockfish 19 Lite (WASM, un solo hilo) como Web Worker.
const BASE = import.meta.env.BASE_URL || "/";
const ENGINE_URL = BASE + "stockfish/stockfish-19-lite-single.js";
const MIN_ELO = 1320;
const MAX_ELO = 3190;
const MOVETIME = 400;

function parseMove(uci) {
  if (!uci || uci === "(none)" || uci.startsWith("0000")) return null;
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    ...(uci[4] ? { promotion: uci[4] } : {}),
  };
}

// Por debajo de 1320 Stockfish no puede limitarse más: se combinan sus
// jugadas con jugadas legales al azar, de forma creciente al bajar el Elo.
export function lowEloRandomChance(elo) {
  if (elo >= MIN_ELO) return 0;
  const t = Math.min(1, Math.max(0, (MIN_ELO - elo) / (MIN_ELO - 400)));
  return 0.85 * t * t;
}

export function createEngine(url = ENGINE_URL) {
  let worker = null;
  let ready = null;
  let queue = Promise.resolve();

  function start() {
    if (ready) return ready;
    const current = new Worker(url);
    worker = current;
    ready = new Promise((resolve, reject) => {
      let stage = 0;
      const cleanup = () => {
        current.removeEventListener("message", onMessage);
        current.removeEventListener("error", onError);
      };
      const fail = (err) => {
        cleanup();
        current.terminate();
        if (worker === current) {
          worker = null;
          ready = null;
        }
        reject(err);
      };
      const onMessage = (e) => {
        const line = String(e.data).trim();
        if (stage === 0 && line === "uciok") {
          stage = 1;
          current.postMessage("setoption name Threads value 1");
          current.postMessage("setoption name Hash value 32");
          current.postMessage("setoption name MultiPV value 1");
          current.postMessage("isready");
        } else if (stage === 1 && line === "readyok") {
          cleanup();
          resolve();
        }
      };
      const onError = (e) =>
        fail(e.error || new Error("Stockfish no se pudo cargar"));
      current.addEventListener("message", onMessage);
      current.addEventListener("error", onError);
      current.postMessage("uci");
    });
    return ready;
  }

  async function search(fen, elo) {
    await start();
    const active = worker;
    const uciElo = Math.min(MAX_ELO, Math.max(MIN_ELO, elo));
    return new Promise((resolve, reject) => {
      let timer;
      const cleanup = () => {
        clearTimeout(timer);
        active?.removeEventListener("message", onMessage);
        active?.removeEventListener("error", onError);
      };
      const fail = (err) => {
        cleanup();
        active?.terminate();
        if (worker === active) {
          worker = null;
          ready = null;
        }
        reject(err);
      };
      const onMessage = (e) => {
        const line = String(e.data).trim();
        if (!line.startsWith("bestmove")) return;
        cleanup();
        resolve(parseMove(line.split(/\s+/)[1]));
      };
      const onError = (e) =>
        fail(e.error || new Error("Stockfish worker error"));
      timer = setTimeout(() => fail(new Error("Stockfish timeout")), 12000);
      active.addEventListener("message", onMessage);
      active.addEventListener("error", onError);
      active.postMessage("setoption name UCI_LimitStrength value true");
      active.postMessage(`setoption name UCI_Elo value ${uciElo}`);
      active.postMessage(`position fen ${fen}`);
      active.postMessage(`go movetime ${MOVETIME}`);
    });
  }

  return {
    warmup() {
      return start().catch(() => {});
    },
    choose(fen, elo, legalMoves = []) {
      const target = Math.min(
        2800,
        Math.max(400, Number.isFinite(elo) ? elo : 1000),
      );
      const blunder = lowEloRandomChance(target);
      if (blunder > 0 && legalMoves.length && Math.random() < blunder) {
        const pick = legalMoves[Math.floor(Math.random() * legalMoves.length)];
        return Promise.resolve({
          from: pick.from,
          to: pick.to,
          ...(pick.promotion ? { promotion: pick.promotion } : {}),
        });
      }
      const run = queue.then(() => search(fen, target));
      queue = run.catch(() => {});
      return run;
    },
  };
}
