import { promotionEffect } from "./promotion";
import { graphics } from "./graphics";
import { boardFrame } from "./framing.mjs";
import { portada } from "./portada";
import { coronation } from "./coronation";
import { trainerName } from "./profile.js";
import { victory } from "./victory";
import { adventure } from "./adventure";
import { createEngine } from "./engine.mjs";

import { setRival, primaryType, teamType, actorModel } from "./models";
import { voiceControl } from "./voice";
import { parseMove } from "./commands.mjs";
import { effects, cue, checkWarning, attacks } from "./effects";
import { restore, attach, editor, label, teams } from "./models";
import "./style.css";
import "@fontsource/nunito/latin-900.css";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import "@fontsource/cinzel/latin-500.css";
import "@fontsource/barlow-condensed/latin-500.css";
import * as T from "three";
import { Chess } from "chess.js";
import { beast } from "./beasts";
import {
  createIcons,
  Eye,
  Trophy,
  Settings,
  Mic,
  Music,
  Users,
  Swords,
  ChevronUp,
  RotateCcw,
  Pause,
  Play,
  Video,
  BookOpen,
  Volume2,
  VolumeX,
  Maximize,
} from "lucide";
const $ = (s) => document.querySelector(s),
  icons = {
    Eye,
    Trophy,
    Settings,
    Mic,
    Music,
    Users,
    Swords,
    ChevronUp,
    RotateCcw,
    Pause,
    Play,
    Video,
    BookOpen,
    Volume2,
    VolumeX,
    Maximize,
  };
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(36, 1, 0.1, 120),
  ren = new T.WebGLRenderer({ alpha: true, antialias: true });
document.body.append(ren.domElement);
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFShadowMap;
function size() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  graphics.resize(ren);
}
size();
onresize = size;
const v = (...args) => new T.Vector3(...args);
const key = new T.DirectionalLight(0xfff4dd, 1.85);
key.position.set(-5, 9, 3);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -7, right: 7, bottom: -7, top: 7 });
key.shadow.bias = -0.00021;
key.shadow.normalBias = 0.012;
key.shadow.radius = 3;
const rim = new T.DirectionalLight(0xffefb5, 1.35);
rim.position.set(1, 4, -6);
scene.add(rim);
scene.add(key, new T.HemisphereLight(0xddeaff, 0xffdca6, 1.45));
const hot = 0xff550e,
  cold = 0x44daff;
for (let s of [-1, 1]) {
  let l = new T.PointLight(s > 0 ? hot : cold, 6, 9);
  l.position.set(s * 2, 2, s * 5);
  scene.add(l);
}
function mesh(g, m, x, y, z) {
  const obj = new T.Mesh(g, m);
  obj.position.set(x, y, z);
  scene.add(obj);
  return obj;
}
function block(w, h, d, c, y, x = 0, z = 0) {
  let obj = mesh(
    new RoundedBoxGeometry(w, h, d, 2, 0.05),
    new T.MeshStandardMaterial({ color: c, metalness: 0, roughness: 0.88 }),
    x,
    y,
    z,
  );
  obj.receiveShadow = true;
  return obj;
}
for (let [width, h, y, c] of [
  [8.1, 0.65, -0.48, 0xac633d],
  [8.46, 0.06, -0.48, 0xffcd77],
  [8.58, 0.29, -0.3, 0xd78c50],
  [8.61, 0.045, -0.145, 0x85b643],
  [8.5, 0.11, -0.08, 0x9cdf55],
  [8.11, 0.05, -0.03, 0x629845],
])
  block(width, h, width, c, y);
const tiles = [],
  files = "abcdefgh";
const pos = (s) => v(files.indexOf(s[0]) - 3.5, 0, 4.5 - Number(s[1]));
for (let x = 0; x < 8; x++)
  for (let z = 0; z < 8; z++) {
    let tile = block(
      0.99,
      0.1,
      0.99,
      (x + z) % 2 ? 0x69ba87 : 0xffe6b2,
      -0.05,
      x - 3.5,
      z - 3.5,
    );
    tile.name = files[x] + (8 - z);
    tiles.push(tile);
  }
for (let s of [-1, 1])
  for (let t of [-1, 1]) {
    block(0.34, 0.24, 0.34, 0xf7b541, -0.04, 4.14 * s, 4.14 * t).rotation.y =
      0.785;
    mesh(
      new T.OctahedronGeometry(0.15),
      new T.MeshBasicMaterial({ color: t > 0 ? hot : cold }),
      4.14 * s,
      0.15,
      4.14 * t,
    );
  }
let coordsLoading = false;
const coords = new T.Group();
coords.visible = false;
scene.add(coords);
function buildCoords() {
  const mark = (text, x, z) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    g.font = "900 44px Nunito, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 9;
    g.strokeStyle = "#123d42";
    g.strokeText(text, 32, 34);
    g.fillStyle = "#fff6d6";
    g.fillText(text, 32, 34);
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: new T.CanvasTexture(c),
        transparent: true,
        depthWrite: false,
      }),
    );
    sprite.position.set(x, 0.12, z);
    sprite.scale.setScalar(0.44);
    coords.add(sprite);
  };
  for (let i = 0; i < 8; i++)
    for (let side of [-1, 1]) {
      mark(files[i], i - 3.5, 4.5 * side);
      mark(String(8 - i), 4.5 * side, i - 3.5);
    }
}
const glow = document.createElement("canvas");
glow.width = glow.height = 128;
const ctx = glow.getContext("2d"),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
for (let [i, c] of [
  [0, "white"],
  [0.18, "#ffffffaa"],
  [0.5, "#ffffff35"],
  [1, "#ffffff00"],
])
  grad.addColorStop(i, c);
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const texture = new T.CanvasTexture(glow);
function spark(color) {
  const p = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(p);
  return p;
}
const dust = Array.from({ length: 54 }, () => {
  let x = Math.random() * 20 - 10,
    p = spark(x < 0 ? hot : cold);
  p.position.set(x, Math.random() * 9 - 4, Math.random() * 12 - 6);
  p.scale.setScalar(0.03 + Math.random() * 0.1);
  return p;
});
const flash = new T.PointLight(hot, 0, 4);
scene.add(flash);
const fx = effects(scene, texture);
const promotion = promotionEffect(scene, texture);
const warning = checkWarning(scene, $("#checkAlert"));
const shade = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({
    map: texture,
    color: 0x15112a,
    transparent: true,
    opacity: 0.83,
    depthWrite: false,
  }),
);
shade.rotation.x = -Math.PI / 2;
shade.position.y = 0.006;
let game = new Chess(),
  actors = {},
  motion = null,
  mode = 1,
  view = 0,
  paused = false,
  speed = 1,
  time = 0,
  next = 2,
  selection = null,
  choices = [],
  audio = null,
  sound = true,
  last = null;
const modes = ["IA vs IA", "Jugar vs IA", "Dos jugadores"],
  views = ["Cine", "Tablero", "Cenital"],
  player = (c) =>
    c === "w"
      ? trainerName()
      : cup.playing
        ? cup.foe.name
        : mode === 2
          ? trainerName("b")
          : "Lyra";
const roles = {
  p: "Peón",
  b: "Alfil",
  r: "Torre",
  n: "Caballo",
  k: "Rey",
  q: "Dama",
};
function spawn(s, t, c) {
  const a = beast(t, c);
  attach(a, t, c);
  const shadow = shade.clone();
  shadow.scale.setScalar(t === "p" ? 1.07 : 1.55);
  a.add(shadow);
  a.shadowPlane = shadow;
  a.role = t;
  a.side = c;
  a.idleTime = 0;
  a.position.copy(pos(s));
  a.rotation.y = c === "w" ? 0 : Math.PI;
  scene.add(a);
  actors[s] = a;
}
function sync(position = game) {
  promotion.clear();
  const king =
    position === game && game.inCheck() && !game.isGameOver()
      ? game
          .board()
          .flat()
          .find((p) => p?.type === "k" && p.color === game.turn()).square
      : null;
  warning.set(king, king && pos(king), time);
  const previous = actors;
  actors = {};
  for (const p of position.board().flat()) {
    if (!p) continue;
    const old = previous[p.square];
    if (
      old &&
      old.role === p.type &&
      old.side === p.color &&
      old.sourceModel === actorModel(p.type, p.color)
    ) {
      delete previous[p.square];
      actors[p.square] = old;
      old.position.copy(pos(p.square));
      old.rotation.set(0, p.color === "w" ? 0 : Math.PI, 0);
      old.visible = true;
      old.scale.setScalar(1);
    } else spawn(p.square, p.type, p.color);
  }
  for (const a of Object.values(previous)) {
    a.traverse((o) => o.skeleton?.dispose());
    scene.remove(a);
  }
  ren.shadowMap.needsUpdate = true;
}
function refresh() {
  $("#play").innerHTML =
    '<em data-lucide="' + (paused ? "play" : "pause") + '"></em>';
  $("#play").title = paused ? "Continuar" : "Pausar";
  $("#sound").innerHTML =
    '<em data-lucide="' + (sound ? "volume-2" : "volume-x") + '"></em>';
  $("#mode b").textContent = cup.playing ? "Torneo" : modes[mode];
  $("#w strong").textContent = trainerName();
  $("#b strong").textContent = player("b");
  $("#b i").classList.toggle("portrait", cup.playing);
  $("#b i").style.cssText = cup.playing ? cup.avatar(cup.foe.id) : "";
  $("header .brand small").textContent = cup.playing
    ? cup.stageName
    : "La conquista del archipiélago";
  $("#reset").title = cup.playing ? "Opciones de ronda" : "Reiniciar";
  $("#cup").lastChild.textContent = cup.playing
    ? " Ronda " + (cup.round + 1) + "/7"
    : " Torneo";
  $("#camera b").textContent = views[view];
  $("#speed").textContent = speed + "×";
  createIcons({ icons });
  for (let c of ["w", "b"]) {
    const el = $("#" + c);
    el.classList.toggle("active", game.turn() === c);
    el.querySelector("small").textContent =
      teamType(c) +
      " · " +
      (mode === 2 || (mode === 1 && c === "w") ? "Jugador" : "IA");
    if (cup.playing)
      el.querySelector("small").textContent =
        "Elo " + (c === "w" ? cup.elo : cup.foe.elo);
    el.querySelector("span").textContent = game
      .history({ verbose: true })
      .filter((m) => m.color === c && m.captured)
      .map((m) => "♟♜♞♝♛"["prnbq".indexOf(m.captured)])
      .join("");
  }
  let msg = game.isCheckmate()
    ? "Jaque mate · Gana " + player(last.color)
    : game.isDraw()
      ? "Tablas"
      : paused
        ? "En pausa"
        : selection
          ? roles[game.get(selection).type] +
            " · " +
            label(game.get(selection).type, game.turn())
          : motion
            ? label(last.piece, last.color) +
              " · " +
              last.from +
              (last.captured ? " × " : " → ") +
              last.to +
              (last.captured ? " · " + attacks[motion.element][0] : "")
            : (game.inCheck() ? "Jaque · " : "") +
              "Turno " +
              game.moveNumber() +
              " · " +
              player(game.turn());
  if (motion?.promotionStart !== undefined)
    msg =
      "Coronación · " +
      roles[last.promotion] +
      " · " +
      label(last.promotion, last.color);
  $("#status").textContent = msg;
  for (let tile of tiles)
    tile.material.emissive.setHex(
      tile.name === selection
        ? 0xcd811c
        : choices.some((m) => m.to === tile.name)
          ? actors[tile.name]
            ? 0xce3020
            : 0x36945b
          : last && [last.from, last.to].includes(tile.name)
            ? 0x604314
            : 0,
    );
}
function reset() {
  pendingVoice = null;
  cancelAi();
  game.reset();
  last = motion = selection = null;
  choices = [];
  paused = false;
  soundtrack(musicOn);
  next = time + 1.6;
  sync();
  refresh();
}
function tone(freq, duration, volume) {
  if (!sound || !audio) return;
  let o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.type = "triangle";
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(30, t + duration);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + duration);
}
function move(m) {
  pendingVoice = null;
  last = game.move(m);
  cup.saveMove(game);
  const { captured, color } = last;
  selection = null;
  choices = [];
  hovered = null;
  ren.domElement.title = "";
  startMotion(last, false);
  if (captured)
    cue(sound && audio, "charge", motion.element === 10, speed, motion.element);
  else
    cue(
      sound && audio,
      last.piece === "n" ? "leap" : "step",
      color === "w",
      speed,
    );
  refresh();
}
function startMotion({ from, to, captured, flags, color, piece }, replay) {
  warning.set(null);
  const element = primaryType(piece, color);
  motion = {
    replay,
    start: time,
    duration: captured ? 4.65 : view ? 1.55 : 2.45,
    shot: game.history().length % 4,
    actor: actors[from],
    victim: actors[flags.includes("e") ? to[0] + from[1] : to],
    a: pos(from),
    b: pos(to),
    element,
    color: attacks[element][1],
  };
}
let finale = null;
function replayMate() {
  finale = { view, phase: "replay" };
  view = 0;
  sync(new Chess(last.before));
  startMotion(last, true);
  motion.shot = 1;
  motion.duration = motion.victim ? 4.65 : 2.8;
  document.body.classList.add("encore");
  $("#finale").hidden = false;
  $("#finale").dataset.phase = "replay";
  $("#finalText").textContent = "Repetición · Jaque mate · ½×";
  $("#skip").textContent = "Ver celebración ›";
}
function celebrate() {
  motion = null;
  sync();
  fx.group.visible = false;
  flash.intensity = 0;
  for (const a of Object.values(actors)) a.visible = false;
  coords.visible = false;
  document.body.classList.add("cinema");
  finale.phase = "dance";
  finale.start = time;
  finale.party = victory(
    scene,
    last.color,
    last.promotion || last.piece,
    sound && audio,
  );
  $("#finale").dataset.phase = "dance";
  $("#finalText").textContent = "¡Victoria de " + player(last.color) + "!";
  const mvp = document.createElement("small");
  mvp.textContent =
    "★ " +
    label(last.promotion || last.piece, last.color) +
    " · " +
    last.to.toUpperCase() +
    " ★";
  $("#finalText").append(mvp);
  $("#skip").textContent = "Continuar ›";
}
function finishShow() {
  finale.party.dispose();
  view = finale.view;
  finale = null;
  $("#finale").hidden = true;
  document.body.classList.remove("encore", "cinema");
  sync();
  refresh();
  cup.over(game);
}
$("#skip").onclick = () => {
  if (finale?.phase === "replay") celebrate();
  else if (finale) finishShow();
};
const engine = createEngine();
const DEFAULT_ELO = 1000;
let aiThinking = false,
  aiRequest = 0;
function cancelAi() {
  aiRequest++;
  aiThinking = false;
}
const values = { p: 1, b: 3.2, n: 3.1, r: 5, q: 9, k: 100 };
// Respaldo por si el Worker de Stockfish no está disponible.
function chooseHeuristic(elo = DEFAULT_ELO) {
  const skill = 1 / (1 + Math.exp((1080 - elo) / 378));
  const candidates = game.moves({ verbose: true });
  if (Math.random() < 0.42 * (1 - skill) ** 2)
    return candidates[Math.floor(Math.random() * candidates.length)];
  let high = -Infinity,
    best;
  for (let m of candidates) {
    let p = pos(m.to),
      score =
        Math.random() * (0.72 + 3.2 * (1 - skill) ** 2) +
        (values[m.captured] || 0) +
        (m.promotion ? values[m.promotion] - 1 : 0);
    score += (7 - Math.abs(p.x) - Math.abs(p.z)) * 0.115;
    if (m.san.includes("#")) return m;
    if (m.san.includes("+")) score += 0.4;
    if (m.san.includes("O-O")) score += 1.3;
    if ("bn".includes(m.piece) && "18".includes(m.from[1])) score += 0.3;
    game.move(m);
    let risk = 0;
    for (let reply of game.moves({ verbose: true })) {
      if (skill > 0.63 && reply.san.endsWith("#")) score -= 100;
      if (reply.captured)
        risk = Math.max(
          risk,
          values[reply.captured] -
            (game.isAttacked(reply.to, m.color) ? values[reply.piece] : 0),
        );
    }
    if (game.isThreefoldRepetition()) score -= 2;
    game.undo();
    score -= risk * (0.25 + 0.75 * skill);
    if (score > high) {
      high = score;
      best = m;
    }
  }
  return best;
}
function requestAiMove() {
  if (aiThinking || game.isGameOver()) return;
  aiThinking = true;
  const token = ++aiRequest;
  const fen = game.fen();
  const elo = cup.playing ? cup.foe.elo : DEFAULT_ELO;
  const legal = game.moves({ verbose: true });
  engine
    .choose(fen, elo, legal)
    .then((m) => {
      if (token !== aiRequest || !m) return;
      if (game.isGameOver() || game.fen() !== fen) return;
      move(m);
    })
    .catch((err) => {
      console.warn("Stockfish no disponible; usando IA básica:", err);
      if (token !== aiRequest) return;
      if (game.isGameOver() || game.fen() !== fen) return;
      const fallback = chooseHeuristic(elo);
      if (fallback) move(fallback);
    })
    .finally(() => {
      if (token === aiRequest) aiThinking = false;
    });
}
const clamp = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
function finishMotion() {
  if (motion.replay) {
    celebrate();
    return;
  }
  if (game.isCheckmate()) {
    cue(sound && audio, "check", last.color === "w", 1);
    replayMate();
    return;
  }
  if (game.inCheck())
    cue(sound && audio, "check", motion.element === 10, speed);
  motion = null;
  sync();
  next = time + (game.inCheck() ? Math.max(2.2, 1.8 * speed) : 1.2);
  refresh();
  cup.over(game);
}
function animate() {
  let cinema = false;
  cam.up.set(0, 1, 0);
  flash.intensity = 0;
  fx.group.visible = false;
  for (const a of Object.values(actors)) a.visible = true;

  const { elevation, offset, distance } = boardFrame(
    innerWidth,
    innerHeight,
    view === 2,
  );
  const focus = v(0, 0.25, offset),
    angle = 0;
  let eye = v(
    Math.sin(angle) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(angle) * Math.cos(elevation),
  )
    .multiplyScalar(distance)
    .add(focus);
  if (motion) {
    const { actor, victim, a, b, color, start, duration } = motion,
      u = clamp((time - start) / duration),
      dir = b.clone().sub(a).normalize();
    const t = smooth(victim ? (u - 0.61) / 0.28 : (u - 0.1) / 0.75),
      jump = Math.sin(t * Math.PI);
    actor.position.lerpVectors(a, b, t);
    actor.position.y =
      jump * (last.piece === "n" ? 1.65 : last.piece === "q" ? 0.92 : 0.28);
    actor.rotation.y =
      (last.color === "w" ? 0 : Math.PI) +
      Math.atan2(
        -dir.x * (last.color === "w" ? 1 : -1),
        -dir.z * (last.color === "w" ? 1 : -1),
      ) *
        smooth(u * 7) *
        smooth((1 - u) * 7);
    actor.rotation.x = 0.22 * jump;
    if (last.isKingsideCastle() || last.isQueensideCastle()) {
      let right = last.isKingsideCastle(),
        rank = last.from[1],
        rook = actors[(right ? "h" : "a") + rank];
      rook.position.lerpVectors(
        pos((right ? "h" : "a") + rank),
        pos((right ? "f" : "d") + rank),
        t,
      );
      rook.position.y = jump * 1.6;
    }
    if (victim) {
      const hit = clamp((u - 0.475) / 0.245);
      const combat = !view ? smooth(u / 0.15) * smooth((0.86 - u) / 0.26) : 0;
      const gap = b.distanceTo(a);
      const shift = (gap - 2.25) * combat * 0.5;
      const left = a.clone().addScaledVector(dir, shift);
      const right = b.clone().addScaledVector(dir, -shift);
      actor.position.addScaledVector(dir, shift * (1 - t));
      victim.rotation.y = Math.atan2(dir.x, dir.z);
      const source = left
        .clone()
        .add(v(0, last.piece === "p" ? 0.432 : 0.66, 0))
        .addScaledVector(dir, 0.316);
      const target = right
        .clone()
        .add(v(0, last.captured === "p" ? 0.32 : 0.56, 0));
      const tip = source.clone().lerp(target, smooth((u - 0.255) / 0.22));
      fx.draw(source, tip, u, hit, motion.element, dir, cam);
      actor.rotation.x +=
        0.22 * Math.sin(Math.PI * smooth((u - 0.17) / 0.21)) -
        0.11 * Math.sin(Math.PI * smooth((u - 0.075) / 0.15));
      victim.rotation.x = -0.48 * Math.sin(hit * Math.PI);
      cinema = !view && u > 0.045 && u < 0.88;
      if (u > 0.255 && !motion.launched) {
        motion.launched = true;
        cue(
          sound && audio,
          "launch",
          motion.element === 10,
          motion.replay ? 0.5 : speed,
          motion.element,
        );
      }
      if (hit > 0 && !motion.hit) {
        motion.hit = true;
        cue(
          sound && audio,
          "impact",
          motion.element === 10,
          motion.replay ? 0.5 : speed,
          motion.element,
        );
      }
      victim.scale.setScalar(1 - smooth(hit * 1.65));
      victim.position.copy(right).addScaledVector(dir, hit * 0.9);
      victim.position.y = Math.sin(hit * Math.PI) * 0.65;
      flash.color.set(color);
      flash.position.copy(tip);
      flash.intensity = hit ? 3.8 * (1 - hit) : u * 3;
    }
    if (!view && victim) {
      // A low perpendicular tracking shot keeps the attacker on the left.
      const blend = smooth(u / 0.16) * smooth((0.98 - u) / 0.28);
      const side = v(-dir.z, 0, dir.x);
      const swing = motion.shot < 2 ? 1 : -1;
      const arc =
        swing *
        (0.76 -
          0.98 * smooth((u - 0.105) / 0.365) -
          0.37 * smooth((u - 0.535) / 0.26));
      const bank = Math.sin(u * Math.PI) * 0.032 * swing;
      const center = a.clone().lerp(b, 0.5);
      const impact = clamp((u - 0.475) / 0.19);
      const push = smooth((u - 0.19) / 0.28) * smooth((0.79 - u) / 0.22);
      const large = last.piece !== "p" || last.captured !== "p";
      center.y = large ? 0.69 : 0.48;
      center.addScaledVector(dir, push * 0.14);
      const distance =
        Math.max(large ? 3.9 : 2.9, (large ? 7.3 : 6.16) / cam.aspect) +
        0.46 * (1 - push);
      const close = center
        .clone()
        .addScaledVector(side, distance * Math.cos(arc))
        .addScaledVector(dir, distance * Math.sin(arc));
      close.y +=
        0.42 +
        1.26 * (1 - smooth(u / 0.38)) +
        1.3 * smooth((u - 0.5) / 0.37) +
        Math.sin(impact * 8 * Math.PI) * 0.065 * (1 - impact);
      eye.lerp(close, blend);
      cam.up
        .set(0, 1, 0)
        .addScaledVector(dir, bank * blend)
        .normalize();
      focus.lerp(center, blend);
      if (blend > 0.14)
        for (const obj of Object.values(actors))
          obj.visible = obj === actor || obj === victim;
    } else if (!view) {
      const shot = motion.shot;
      const follow = shot === 1 || shot === 3;
      const blend = smooth(u / 0.3) * smooth((1 - u) / 0.28);
      const sign = shot < 2 ? 1 : -1;
      const arc = angle + sign * (u - 0.5) * (follow ? 1.54 : 0.93);
      const aim = actor.position.clone().addScaledVector(dir, 0.23 * (1 - t));
      aim.y = actor.position.y * 0.61 + 0.38;
      const radius = Math.max(
        follow ? 5.8 : 9.1,
        (follow ? 6.6 : 10.4) / cam.aspect,
      );
      const lift =
        (follow ? 3.5 : 6.7) + 1.4 * Math.cos(u * Math.PI) + jump * 0.72;
      const travel = v(Math.sin(arc) * radius, lift, Math.cos(arc) * radius);
      const close = aim.clone().add(travel);
      eye.lerp(close, blend);
      focus.lerp(aim, blend);
      cinema = follow && blend > 0.47;
      cam.up.set(sign * blend * 0.033, 1, 0).normalize();
    }
    if (u >= 0.87 && !motion.landed) {
      motion.landed = true;
      cue(sound && audio, "land", motion.element === 10, speed);
    }
    if (u === 1) {
      if (last.promotion) {
        if (motion.promotionStart === undefined) {
          motion.promotionStart = time;
          const element = primaryType(last.promotion, last.color);
          promotion.begin(last, b, attacks[element][1]);
          cue(sound && audio, "promotion", false, motion.replay ? 0.5 : speed);
          refresh();
        }
        const phase = clamp((time - motion.promotionStart) / 2.65);
        if (victim) victim.visible = false;
        promotion.draw(phase, actor, flash, last.color);
        if (!view) {
          const blend = smooth(phase / 0.26) * smooth((1 - phase) / 0.21);
          const arc = (phase - 0.5) * 1.3;
          const target = b.clone().add(v(0, 0.94, 0));
          const radius = Math.max(4.5, 3.8 / cam.aspect);
          eye.lerp(
            target
              .clone()
              .add(v(Math.sin(arc) * radius, 1.52, Math.cos(arc) * radius)),
            blend,
          );
          focus.lerp(target, blend);
          cinema = blend > 0.2;
          if (cinema)
            for (const obj of Object.values(actors))
              if (obj !== actor) obj.visible = false;
        }
        if (phase === 1) finishMotion();
      } else finishMotion();
    }
  }
  warning.draw(time);
  cam.position.copy(eye);
  cam.lookAt(focus);
  document.body.classList.toggle("cinema", cinema);
  for (const [sq, a] of Object.entries(actors)) {
    a.shadowPlane.visible = a.position.y < 0.09;
    a.shadowPlane.rotation.x = -Math.PI / 2 - a.rotation.x;
    a.children[1].visible = !cinema;
    a.children[2].visible =
      !cinema &&
      (showIcons ||
        reveal ||
        (!motion && (sq === selection || sq === hovered)));
  }
}
let showIcons = false;
$("#pieces").onclick = () => {
  showIcons = !showIcons;
  $("#pieces").setAttribute("aria-pressed", String(showIcons));
  $("#pieces").title = showIcons
    ? "Ocultar iconos"
    : "Mostrar todas las piezas (Mayús)";
};
let hovered = null,
  reveal = false;
onkeydown = (e) => {
  if (e.key === "Shift") reveal = true;
  if (e.key === "Escape" && finale) $("#skip").click();
};
onkeyup = (e) => {
  if (e.key === "Shift") reveal = false;
};
onblur = () => {
  reveal = false;
  hovered = null;
};
const dialog = $("dialog");
function stagePalette(stage, world = 0) {
  const palettes = [
    [0x62c5bc, 0xffebb2, 0xfff0cc],
    [0x50a872, 0xdceda3, 0xeaffd1],
    [0x659db8, 0xdaefe3, 0xfff6dc],
    [0x97bc5b, 0xffdf98, 0xffe6c6],
    [0xc37351, 0xffcd86, 0xffd5ab],
    [0x7abede, 0xedfaff, 0xd9eeff],
    [0x9480c5, 0xffde8a, 0xffedc7],
  ];
  const [dark, light, sun] = palettes[stage] || [0x69ba87, 0xffe6b2, 0xfff4dd];
  tiles.forEach((sq, i) =>
    sq.material.color
      .set(((i >> 3) + (i % 8)) % 2 ? dark : light)
      .lerp(new T.Color(world === 1 ? 0xed6946 : 0x9fe0ff), world ? 0.32 : 0),
  );
  key.color.set(sun);
}
let ceremony = null;
const cup = adventure(
  dialog,
  async (rival, lineup, moves, stage) => {
    await setRival(lineup);
    dismissCover();
    mode = 1;
    view = 1;
    reset();
    for (const san of moves) last = game.move(san);
    next = time + 1;
    sync();
    document.body.dataset.stage = stage;
    document.body.dataset.world = cup.world;
    stagePalette(stage, cup.world);
    refresh();
    if (game.isGameOver()) setTimeout(() => cup.over(game), 50);
  },
  () => {
    setRival(null);
    delete document.body.dataset.stage;
    delete document.body.dataset.world;
    stagePalette();
    mode = 1;
    view = 0;
    reset();
  },
  (record, done) => {
    music.pause();
    ceremony = coronation(record, ren, musicOn, () => {
      ceremony = null;
      soundtrack(musicOn);
      done();
    });
  },
);
$("#cup").onclick = cup.map;
$("#settings").onclick = () => cup.settings();
dialog.addEventListener("close", () => {
  if ($("#cup").disabled === false) refresh();
});

function menu(title, items, action, html = "") {
  $("article").innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    html +
    items.map((x) => "<button>" + x + "</button>").join("");
  $("article")
    .querySelectorAll("button")
    .forEach(
      (btn, i) =>
        (btn.onclick = () => {
          dialog.close();
          action(i);
        }),
    );
  dialog.showModal();
}
$("#close").onclick = () => dialog.close();
$("#teams").onclick = () =>
  teams(dialog, roles, () => {
    motion = null;
    if (cover) return showCover();
    sync();
    refresh();
  });
$("#book").onclick = () => {
  menu(
    "Bestiario",
    [],
    null,
    Object.entries({
      p: "Peón · Avanza en formación y evoluciona al coronar.",
      n: "Caballo · Salta en L sobre las demás criaturas.",
      b: "Alfil · Acecha por las diagonales.",
      r: "Torre · Domina las filas y columnas.",
      q: "Dama · Vuela en las ocho direcciones.",
      k: "Rey · Avanza una casilla. Protégelo del mate.",
    })
      .map(
        ([k, v]) =>
          "<p><b>" +
          label(k).replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
          "</b><br>" +
          v +
          "</p>",
      )
      .join(""),
  );
  editor($("article"), () => {
    motion = null;
    sync();
    refresh();
    dialog.close();
    $("#book").click();
  });
};
$("#mode").onclick = () =>
  menu("Nueva partida", [...modes, "Torneo", "Volver a la portada"], (i) => {
    if (i === 4) return showCover();
    if (i === 3) return cup.map();
    if (cup.playing) cup.exit();
    mode = i;
    view = i ? 1 : 0;
    reset();
  });
$("#reset").onclick = () =>
  cup.playing
    ? cup.map()
    : menu("¿Reiniciar la partida?", ["Reiniciar", "Cancelar"], (i) => {
        if (!i) reset();
      });
$("#play").onclick = () => {
  paused = !paused;
  soundtrack(musicOn);
  refresh();
};
$("#speed").onclick = () => {
  speed = speed === 4 ? 0.5 : speed * 2;
  refresh();
};
$("#camera").onclick = () => {
  view = (view + 1) % 3;
  refresh();
};
$("#sound").onclick = () => {
  audio ??= new AudioContext();
  sound = !sound;
  if (sound) audio.resume();
  else audio.suspend();
  tone(380, 0.4, 0.16);
  refresh();
};
const music = new Audio(import.meta.env.BASE_URL + "brisa.mp3");
music.preload = "none";
music.loop = true;
music.volume = 0.42;
let musicOn = true;
function soundtrack(enabled) {
  musicOn = enabled;
  $("#music").setAttribute("aria-pressed", String(enabled));
  $("#music").title = enabled ? "Apagar música" : "Activar música";
  if (enabled && !paused && !ceremony)
    // El navegador puede bloquear el autoplay: se reintenta en el primer gesto.
    music.play().catch(() => {});
  else music.pause();
}
$("#music").onclick = () => soundtrack(!musicOn);
soundtrack(musicOn);
function unlockAudio() {
  audio ??= new AudioContext();
  if (sound) audio.resume();
  soundtrack(musicOn);
}
for (const type of ["pointerdown", "keydown"])
  addEventListener(type, unlockAudio, { once: true });
let pendingVoice = null;
const voice = voiceControl($("#voice"), $("#listening"), (words) => {
  if (cover || dialog.open) return "Elige un modo de juego";
  if (finale || ceremony) return "Jaque mate";
  const pending = pendingVoice;
  pendingVoice = null;
  if (
    words === "pausa" ||
    words === "pausar" ||
    words === "continuar" ||
    words === "reanudar"
  ) {
    paused = words.startsWith("paus");
    soundtrack(musicOn);
    refresh();
    return paused ? "En pausa · Di «continuar»" : "Escuchando…";
  }
  const angle = views.findIndex((v) => v.toLowerCase() === words);
  if (angle >= 0) {
    view = angle;
    refresh();
    return "Cámara · " + views[view];
  }
  if (
    words === "silencio" ||
    words === "apagar musica" ||
    words === "activar musica"
  ) {
    soundtrack(words === "activar musica");
    if (words === "silencio" && sound) $("#sound").click();
    return musicOn ? "Música activada" : "Música apagada";
  }
  if (words === "cancelar") {
    choices = [];
    selection = null;
    refresh();
    return "Escuchando…";
  }
  if (!mode) return "IA vs IA · Activa una partida de jugador";
  if (paused) return "Di «continuar»";
  if (game.isGameOver()) return "Partida terminada";
  if (motion || (mode === 1 && game.turn() === "b")) return "Espera a tu turno";
  if (["confirmar", "confirmo", "adelante"].includes(words)) {
    if (
      !pending ||
      pending.position !== game.fen() ||
      performance.now() > pending.expiry
    )
      return "Repite la jugada para confirmar";
    const m = pending.move;
    move(m);
    return roles[m.piece] + " · " + m.from + " → " + m.to;
  }
  const m = parseMove(words, game.moves({ verbose: true }));
  if (!m) return "Repite origen y destino · " + words.slice(0, 42);
  pendingVoice = {
    move: m,
    position: game.fen(),
    expiry: performance.now() + 20000,
  };
  return (
    roles[m.piece] +
    " · " +
    m.from +
    " → " +
    m.to +
    (m.promotion ? " · " + roles[m.promotion] : "") +
    " · Di «confirmar» o «cancelar»"
  );
});
$("#voice").onclick = () => {
  pendingVoice = null;
  if (voice.active) {
    voice.stop();
    return;
  }
  menu(
    "Control por voz",
    [
      "Nueva partida contra IA",
      "Nueva partida para dos",
      "Activar en esta partida",
    ],
    (i) => {
      voice.start(() => {
        if (i < 2) {
          if (cup.playing) cup.exit();
          mode = i + 1;
          view = 1;
          reset();
        }
      });
    },
    "<p>Di «eco dos eco cuatro», «caballo a efe tres» o «enroque corto». Después di «confirmar» o «cancelar». También puedes decir «pausa», «continuar», «cine», «tablero» y «apagar micrófono».</p><p>El reconocimiento se ejecuta en este navegador. El micrófono seguirá activo hasta que lo apagues o cierres la página.</p>",
  );
};

$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
const ray = new T.Raycaster();
ren.domElement.onpointermove = (e) => {
  hovered = null;
  if (e.pointerType === "touch" || motion) return;
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  hovered = ray.intersectObjects(tiles)[0]?.object.name;
  const p = hovered && game.get(hovered);
  ren.domElement.title = p
    ? roles[p.type] + " · " + label(p.type, p.color) + " · " + hovered
    : "";
};
ren.domElement.onpointerleave = () => (hovered = null);
ren.domElement.onclick = (e) => {
  if (
    !mode ||
    motion ||
    paused ||
    game.isGameOver() ||
    (mode === 1 && game.turn() === "b")
  )
    return;
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  const s = ray.intersectObjects(tiles)[0]?.object.name;
  const m = choices.find((m) => m.to === s);
  if (m) {
    if (m.promotion)
      menu(
        "Coronación",
        ["q", "r", "b", "n"].map(
          (t) =>
            roles[t] +
            " · " +
            label(t, game.turn())
              .replaceAll("&", "&amp;")
              .replaceAll("<", "&lt;"),
        ),
        (i) => move({ from: selection, to: s, promotion: "qrbn"[i] }),
      );
    else move(m);
    return;
  }
  selection = s && game.get(s)?.color === game.turn() ? s : null;
  choices = selection ? game.moves({ square: s, verbose: true }) : [];
  refresh();
};
let cover = null;
function dismissCover() {
  cover?.dispose();
  cover = null;
  document.body.classList.remove("home");
  $("nav").inert = false;
}
function showCover() {
  if (cup.playing) cup.exit();
  mode = 1;
  reset();
  document.body.classList.remove("cinema");
  document.body.classList.add("home");
  $("nav").inert = true;
  cover?.dispose();
  cover = portada(ren);
  $("#campaign b").textContent = cup.active ? "Continuar torneo" : "Torneo";
}
$("#campaign").onclick = () => cup.map();
$("#prefs").onclick = () => cup.settings();
$("#lineup").onclick = () => $("#teams").click();
for (const button of document.querySelectorAll("[data-mode]")) {
  button.onclick = () => {
    dismissCover();
    mode = Number(button.dataset.mode);
    view = mode ? 1 : 0;
    reset();
  };
}
$("#status").textContent = "Preparando equipos…";
await restore();
$("#cup").disabled = $("#settings").disabled = false;
$("#startMenu").inert = false;
$("#loading").hidden = true;
showCover();
engine.warmup();
let fullDetail = graphics.fullDetail;
let shadowFrame = 0;
graphics.connect(() => {
  size();
  const { shadow, dust: limit } = graphics.profile;
  ren.shadowMap.enabled = shadow > 0;
  ren.shadowMap.autoUpdate = shadow === 2048;
  ren.shadowMap.needsUpdate = true;
  if (key.shadow.mapSize.x !== shadow) {
    key.shadow.map?.dispose();
    key.shadow.map = null;
    key.shadow.mapSize.set(shadow || 512, shadow || 512);
  }
  dust.forEach((p, i) => (p.visible = i < limit));
  if (fullDetail !== graphics.fullDetail) {
    fullDetail = graphics.fullDetail;
    if (cover) {
      cover.dispose();
      cover = portada(ren);
    }
    if (!motion && !finale) sync();
  }
});
let prev = performance.now();
ren.setAnimationLoop((now) => {
  graphics.sample(
    now - prev,
    !cover && !ceremony && !paused && !dialog.open && !finale,
  );
  if (
    graphics.profile.shadow === 1024 &&
    (motion || finale || now - shadowFrame > 100)
  ) {
    ren.shadowMap.needsUpdate = true;
    shadowFrame = now;
  }
  if (cover) {
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    if (!dialog.open) cover.render(now / 1000, dt);
    return;
  }
  if (ceremony) {
    prev = now;
    ceremony(now);
    return;
  }
  const dt =
    Math.min(0.12, (now - prev) / 1000) *
    (finale ? (motion?.replay ? 0.5 : 1) : speed);
  prev = now;
  if (!paused && !dialog.open) {
    time += dt;
    if (finale?.party) {
      const seconds = time - finale.start;
      if (seconds < 8.6) {
        finale.party.draw(seconds, cam);
        ren.render(scene, cam);
        return;
      }
      finishShow();
    }
    if (
      !motion &&
      !aiThinking &&
      time >= next &&
      (!mode || (mode === 1 && game.turn() === "b")) &&
      !game.isGameOver()
    )
      requestAiMove();
    for (let i = 0; i < graphics.profile.dust; i++) {
      const p = dust[i];
      p.position.y += dt * (0.13 + (i % 6) * 0.043);
      if (p.position.y > 5) p.position.y = -4;
    }
    for (const obj of Object.values(actors)) {
      obj.idleTime += dt;
      if (
        motion?.actor !== obj &&
        motion?.victim !== obj &&
        graphics.profile.idle < 60 &&
        obj.idleTime < 1 / graphics.profile.idle
      )
        continue;
      obj.tick?.(
        obj.idleTime,
        motion?.actor === obj
          ? motion.victim && !motion.hit
            ? "attack"
            : "walk"
          : "idle",
      );
      obj.idleTime = 0;
    }
  }
  if (voice.active && !coordsLoading) {
    coordsLoading = true;
    document.fonts.load("900 44px Nunito").finally(buildCoords);
  }
  coords.visible = voice.active && !finale;
  if (dialog.open) return;
  if (musicOn)
    music.volume +=
      ((motion?.victim ? 0.22 : 0.42) * (voice.active ? 0.52 : 1) -
        music.volume) *
      Math.min(1, dt * 4);
  animate();
  ren.render(scene, cam);
});
