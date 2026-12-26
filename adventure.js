import { graphics } from "./graphics";
import { worlds, squad } from "./worlds.mjs";
import { label } from "./models";
import { trainerName } from "./profile.js";
import {
  fresh,
  opponent,
  finish,
  rank,
  scoreText,
  stages as firstStages,
  trainers,
} from "./tournament.mjs";
import catalog from "./catalog.json";
import pkg from "./package.json";
const storage = "brisa-copa-v1";
const $ = (s) => document.querySelector(s);
const avatar = (id) =>
  "background-position:" +
  (((id - 1) % 4) * 100) / 3 +
  "% " +
  (Math.floor((id - 1) / 4) * 100) / 3 +
  "%";
export function adventure(dialog, begin, leave, celebrate) {
  let state = JSON.parse(localStorage.getItem(storage) || "null") || fresh();
  const save = () => localStorage.setItem(storage, JSON.stringify(state));
  // Keep the opponent of a saved game from the previous pairing rules.
  if (!state.swiss) {
    if (state.active && state.format !== 2) {
      const me = state.players[0],
        last = state.history.at(-1);
      const previous = last
        ? state.players[last.id].elo
        : me.elo + worlds[state.world ?? 0].boost;
      const direction = last
        ? Math.sign(last.score - 0.5) * (state.format === 0 ? -1 : 1)
        : 0;
      const cost = (p) =>
        Math.abs(p.elo - previous) +
        (direction && Math.sign(p.elo - previous) !== direction ? 10000 : 0);
      state.currentOpponent = state.players
        .slice(1)
        .filter((p) => !me.met.includes(p.id))
        .sort((a, b) => cost(a) - cost(b))[0].id;
    }
    state.swiss = true;
    delete state.format;
    delete state.nextFormat;
    delete state.progressionVersion;
    save();
  }
  state.initialElo ??=
    !state.active && !state.history.length ? state.players[0].elo : 1000;
  state.world ??= 0;
  state.hall ??= [];
  const world = () => worlds[state.world];
  const stages = () => world().stages ?? firstStages;
  const lineup = (id) => squad(state.world, id, trainers).slice(1);
  const won = (i) => state.hall.some((h) => h.world === i);
  const unlocked = (i) => i === 0 || won(i - 1);
  const me = () => state.players[0];
  const done = () => state.history.length === stages().length;
  const round = () => state.history.length;
  const rival = () => opponent(state);
  let playing = false;
  const root = $("article");
  const escaped = (name) =>
    name
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  function open(html, wide = false) {
    dialog.classList.toggle("atlas", wide);
    root.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  dialog.addEventListener("close", () => dialog.classList.remove("atlas"));
  function changeElo(elo) {
    const seeded = fresh(elo, state.world);
    for (const p of state.players) p.elo = seeded.players[p.id].elo;
  }
  function settings(back = false) {
    const started = state.active || round() > 0;
    const field = (name, title, value) =>
      `<label>${title}<input name="${name}" type="number" step="1" min="400" max="2800" required value="${value}" /></label>`;
    open(`<h2>Ajustes</h2><form id="options">
    ${graphics.controls()}
    ${field("initial", "Elo inicial", state.initialElo)}
    <p>De 400 a 2800 · Por defecto 1000. Se aplica al empezar cada copa.</p>
    ${started && !done() ? field("current", "Elo de esta copa", state.nextElo ?? me().elo) + "<p>Los cambios se aplican en la próxima ronda.</p>" : ""}
    <p>Sistema suizo · Te enfrentarás a entrenadores con una puntuación similar, sin repetir rival. Entre ellos se prioriza el Elo más cercano al nivel de la isla.</p>
    <div class="fine version">Versión ${pkg.version}</div>
    <button class="primary">Guardar ajustes</button></form>`);
    const form = $("#options");
    form.onsubmit = (e) => {
      e.preventDefault();
      graphics.set(form.elements.graphics.value);
      state.initialElo = form.elements.initial.valueAsNumber;
      const elo = form.elements.current?.valueAsNumber ?? state.initialElo;
      if (state.active) {
        if (elo !== me().elo) state.nextElo = elo;
        else delete state.nextElo;
      } else if (!done() && elo !== me().elo) changeElo(elo);
      save();
      if (back) map();
      else dialog.close();
    };
  }
  function standings() {
    me().name = trainerName();
    const rows = rank(state)
      .map(
        (p, i) =>
          `<div class="standing ${p.id ? "" : "mine"}"><b>${i + 1}</b><div>${escaped(p.name)}</div><div>${p.elo}</div><div>${scoreText(p.points)}</div></div>`,
      )
      .join("");
    open(
      `<h2>Clasificación · ${round()}/7</h2><div class="standing"><b>#</b><div>Entrenador</div><div>Elo</div><div>Pts.</div></div>${rows}<p>Los demás encuentros se simulan. En caso de empate cuenta la suma de puntos de tus rivales.</p><button class="primary" id="back">Volver a la isla</button>`,
    );
    $("#back").onclick = map;
  }
  function confirm(text, accept) {
    open(
      `<h2>${text}</h2><button class="primary" id="sure">Confirmar</button><button id="back">Cancelar</button>`,
    );
    $("#sure").onclick = accept;
    $("#back").onclick = map;
  }
  async function start() {
    if (playing) {
      dialog.close();
      return;
    }
    const btn = $("#next");
    if (btn) btn.textContent = "Preparando combate…";
    const rivalNow = rival();
    const lock = (e) => e.preventDefault();
    dialog.addEventListener("cancel", lock);
    dialog.inert = true;
    try {
      playing = true;
      await begin(rivalNow, lineup(rivalNow.id), state.moves, round());
      state.currentOpponent = rivalNow.id;
      state.active = true;
      save();
      dialog.close();
    } catch (err) {
      playing = false;
      console.error(err);
      leave();
      open(
        "<h2>No se pudo abrir la ronda</h2><p>Revisa la conexión y vuelve a intentarlo.</p>",
      );
    } finally {
      dialog.inert = false;
      dialog.removeEventListener("cancel", lock);
    }
  }
  function archive(legacy = false) {
    if (!done() || state.recorded || rank(state)[0].id !== 0) return null;
    const record = {
      name: legacy ? me().name : trainerName(),
      world: state.world,
      elo: me().elo,
      points: me().points,
      wins: state.history.filter((h) => h.score === 1).length,
      draws: state.history.filter((h) => h.score === 0.5).length,
      team: legacy ? [] : [..."prnbqk"].map((t) => label(t, "w")),
      date: legacy ? null : Date.now(),
    };
    state.hall.unshift(record);
    state.recorded = true;
    save();
    return record;
  }
  archive(true);
  function changeWorld(i) {
    if (!unlocked(i)) return;
    const enter = () => {
      if (playing) {
        playing = false;
        leave();
      }
      state = {
        ...fresh(state.initialElo, i),
        initialElo: state.initialElo,
        hall: state.hall,
      };
      save();
      map();
    };
    if (!done() && (round() || state.active))
      confirm(
        "¿Abandonar la copa actual y empezar en " + worlds[i].name + "?",
        enter,
      );
    else enter();
  }
  function atlas() {
    open(`<h2>Archipiélago Brisa</h2><p>Gana cada copa para abrir el siguiente mundo. Consigue una estrella con 7 victorias de 7.</p>
    ${worlds.map((w, i) => `<button class="realm" data-world="${i}" ${unlocked(i) ? "" : "disabled"}><div class="tile" data-map="${w.map}"></div><div>${w.name} ${state.hall.some((h) => h.world === i && h.wins === 7) ? "★" : won(i) ? "✓" : ""}<small>${!unlocked(i) ? "Gana en " + worlds[i - 1].name : state.world === i && !done() ? "Copa actual" : "7 rondas · " + w.boost + " Elo extra"}</small></div></button>`).join("")}
    <button id="hall">Salón de la Fama</button><button class="primary" id="back">Volver a la copa</button>`);
    root.querySelectorAll(".realm").forEach(
      (btn) =>
        (btn.onclick = () => {
          const i = +btn.dataset.world;
          if (i === state.world && !done()) map();
          else changeWorld(i);
        }),
    );
    $("#hall").onclick = hall;
    $("#back").onclick = map;
  }
  function hall() {
    const crowns = worlds.filter((_, i) => won(i)).length;
    const stars = worlds.filter((_, i) =>
      state.hall.some((h) => h.world === i && h.wins === 7),
    ).length;
    open(`<h2>Salón de la Fama</h2>
    <div class="stats">${stars === 3 ? "Leyenda del archipiélago" : crowns === 3 ? "Campeón del archipiélago" : crowns + " de 3 mundos conquistados"} · ${stars}/3 ★</div>
    ${
      state.hall
        .map(
          (
            h,
          ) => `<div class="record"><small>${worlds[h.world].name} · ${h.date ? new Date(h.date).toLocaleDateString("es-ES") : "Copa anterior"}</small><strong>${escaped(h.name)} ${h.wins === 7 ? "★" : ""}</strong>
    <div>${scoreText(h.points)} pts. · Elo ${h.elo}</div><div>${h.wins} V · ${h.draws} T · ${7 - h.wins - h.draws} D</div>
    <div class="lineup">${h.team.map((n, i) => `<div>${"♟♜♞♝♛♚"[i]} ${escaped(n)}</div>`).join("")}</div></div>`,
        )
        .join("") ||
      "<p>Al ganar tu primera copa, aquí quedarán tu nombre, equipo y resultados.</p>"
    }
    <button id="back" class="primary">Volver a la copa</button>`);
    $("#back").onclick = map;
  }
  function map() {
    me().name = trainerName();
    const end = done(),
      r = rival(),
      pos = rank(state).indexOf(me()) + 1;
    const last = state.history.at(-1);
    const advance = end && pos === 1 && state.world < worlds.length - 1;
    const markers = stages()
      .map(
        ([title, x, y], i) =>
          `<button data-index="${i}" title="${title}" style="left:${x}%;top:${y}%" class="pin ${i === round() ? "here" : i < round() ? "past" : ""}" ${i > round() ? "disabled" : ""}>${i + 1}</button>`,
      )
      .join("");
    const result = last
      ? `<div class="summary">${last.reason} · ${last.score === 1 ? "Victoria" : last.score === 0 ? "Derrota" : "Tablas"} · ${last.delta > 0 ? "+" : ""}${last.delta} Elo</div>`
      : "";
    const card = end
      ? `<h2>${pos === 1 ? "¡Isla conquistada!" : "Torneo completado"}</h2><p>Has terminado en el puesto ${pos} de 16. ${pos === 1 ? "La copa es tuya." : "Campeón de la isla · " + escaped(rank(state)[0].name)}</p>`
      : `
 <small>Ronda ${round() + 1} de 7</small><h2>${stages()[round()][0]}</h2>
 <div class="foe"><div class="portrait" style="${avatar(r.id)}"></div><div>${r.name}<small>Elo ${r.elo} · ${scoreText(r.points)} pts.</small></div></div>
 <div class="lineup">${lineup(r.id)
   .map((id, i) => `<div>${"♟♜♞♝♛♚"[i]} ${catalog[id]}</div>`)
   .join("")}</div>`;
    open(
      `<div class="island"><div class="map" data-map="${world().map}"><svg viewBox="0 0 100 100"><polyline points="${stages()
        .map((s) => s.slice(1).join(","))
        .join(
          " ",
        )}" fill="none" stroke="#fff7c3" stroke-width="1.25" stroke-linecap="round" stroke-dasharray="1 2"/></svg>${markers}<div class="maplabel">Copa ${world().name}</div></div>
 <div class="panel"><div class="stats">Elo ${me().elo} · ${scoreText(me().points)} pts. · ${pos}.º</div>${result}${card}
 <button id="next" class="primary">${advance ? "Viajar a " + worlds[state.world + 1].name : end ? "Nueva copa" : state.active ? "Continuar partida" : "Jugar ronda " + (round() + 1)}</button>
 <div class="links"><button id="table">Clasificación</button><button id="opts">Ajustes</button></div>
 <div class="links rewards"><button id="worlds">Mundos</button><button id="hall">Salón de la Fama</button></div><div class="fine">Sistema suizo · 1 punto por victoria y ½ por tablas. Gana la copa para conquistar la isla.</div>
 ${state.active ? '<button id="resign">Rendirse esta ronda</button>' : ""}</div></div>`,
      true,
    );
    $("#table").onclick = standings;
    $("#opts").onclick = () => settings(true);
    $("#next").onclick = end
      ? () => changeWorld(state.world + Number(advance))
      : start;
    $("#worlds").onclick = atlas;
    $("#hall").onclick = hall;
    if (state.active)
      $("#resign").onclick = () =>
        confirm("¿Dar esta ronda por perdida?", () => complete(0, "Retirada"));
    root.querySelectorAll(".pin:not(:disabled)").forEach(
      (btn) =>
        (btn.onclick = () => {
          const i = +btn.dataset.index;
          if (i === round()) return start();
          const item = state.history[i];
          open(
            `<h2>${stages()[i][0]}</h2><p>Ronda ${i + 1} contra ${state.players[item.id].name}</p><p>${item.reason} · ${scoreText(item.score)} pts. · ${item.delta} Elo</p><button id="back">Volver a la isla</button>`,
          );
          $("#back").onclick = map;
        }),
    );
  }
  function complete(score, reason) {
    finish(state, score, reason);
    if (state.nextElo !== undefined) {
      changeElo(state.nextElo);
      delete state.nextElo;
    }
    const record = archive();
    save();
    playing = false;
    leave();
    if (record) {
      if (dialog.open) dialog.close();
      celebrate(record, map);
    } else map();
  }
  return {
    map,
    settings,
    avatar,
    get playing() {
      return playing;
    },
    get active() {
      return state.active;
    },
    get foe() {
      return rival();
    },
    get stageName() {
      return stages()[round()]?.[0];
    },
    get world() {
      return state.world;
    },
    get round() {
      return round();
    },
    get elo() {
      return me().elo;
    },
    saveMove(game) {
      if (playing) {
        state.moves = game.history();
        save();
      }
    },
    over(game) {
      if (playing && game.isGameOver())
        complete(
          game.isDraw() ? 0.5 : game.turn() === "b" ? 1 : 0,
          game.isDraw() ? "Fin de partida" : "Jaque mate",
        );
    },
    exit() {
      playing = false;
      leave();
    },
  };
}
