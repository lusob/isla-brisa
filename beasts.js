import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const names = {
  p: "Cría de zorro",
  r: "Gólem de basalto",
  n: "Grifo",
  b: "Cobra oráculo",
  q: "Fénix",
  k: "Dragón ancestral",
};
const cache = {};
function sculpt(type, w) {
  const base = w ? 0xff803e : 0x52bcff,
    armor = w ? 0xe7482c : 0x4267ce,
    gold = w ? 0xffde81 : 0xa7eeff,
    light = w ? 0xff5a04 : 0x16cfff;
  const group = new T.Group(),
    parts = [];
  function add(g, c, x, y, z, a = 0, b = 0, d = 0) {
    g = g.index ? g.toNonIndexed() : g;
    g.rotateX(a);
    g.rotateY(b);
    g.rotateZ(d);
    g.translate(x, y, z);

    const color = new T.Color(c),
      arr = [];
    for (let j = 0; j < g.attributes.position.count; j++)
      arr.push(...color.toArray());
    g.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
    g.deleteAttribute("uv");
    parts.push(g);
  }
  const oval = (c, x, y, z, u, v, t, ...r) =>
    add(new T.IcosahedronGeometry(1, 2).scale(u, v, t), c, x, y, z, ...r);
  const spike = (c, x, y, z, u, v, ...r) =>
    add(new T.ConeGeometry(u, v, 6), c, x, y, z, ...r);
  const pawn = type == "p",
    rock = type == "r",
    snake = type == "b",
    king = type == "k",
    bird = type == "q",
    griff = type == "n";
  const cream = 0xfff1cc,
    ink = 0x291937,
    plum = w ? 0xb92b63 : 0x6944cc,
    sun = 0xffbd18;
  function face(y, z, dx = 0.125) {
    for (const s of [-1, 1]) {
      oval(ink, s * dx, y, z, 0.046, 0.069, 0.032);
      oval(0xffffff, s * dx - 0.009, y + 0.023, z - 0.026, 0.016, 0.02, 0.012);
    }
  }
  if (pawn) {
    oval(armor, 0, 0.24, 0.04, 0.235, 0.235, 0.22);
    oval(base, 0, 0.44, -0.06, 0.31, 0.267, 0.255);
    oval(cream, 0, 0.36, -0.29, 0.135, 0.078, 0.073);
    oval(ink, 0, 0.39, -0.36, 0.039, 0.025, 0.02);
    face(0.47, -0.292);
    for (const s of [-1, 1]) {
      spike(base, 0.19 * s, 0.68, -0.051, 0.14, 0.35, 0.08, 0, -s * 0.44);
      spike(plum, 0.19 * s, 0.68, -0.13, 0.076, 0.24, 0.08, 0, -s * 0.44);
      oval(cream, s * 0.13, 0.09, -0.08, 0.105, 0.08, 0.134);
    }
    oval(base, 0.125, 0.265, 0.279, 0.119, 0.23, 0.112, 0.65);
    oval(cream, 0.125, 0.425, 0.394, 0.097, 0.117, 0.086, 0.65);
  } else if (rock) {
    const box = (c, x, y, z, a, b, d) =>
      add(new RoundedBoxGeometry(a, b, d, 2, 0.046), c, x, y, z);
    box(armor, 0, 0.36, 0, 0.65, 0.59, 0.63);
    box(base, 0, 0.681, 0, 0.68, 0.39, 0.66);
    box(ink, 0, 0.635, -0.337, 0.5, 0.16, 0.04);
    box(cream, 0, 0.813, 0, 0.72, 0.066, 0.7);
    for (let s of [-1, 1]) {
      box(gold, 0.14 * s, 0.64, -0.36, 0.075, 0.097, 0.03);
      box(base, 0.358 * s, 0.26, 0, 0.235, 0.33, 0.514);
      for (let j of [-1, 1])
        box(base, 0.234 * s, 0.938, 0.23 * j, 0.217, 0.22, 0.21);
    }
  } else if (griff) {
    oval(armor, 0, 0.39, 0.05, 0.255, 0.24, 0.38);
    oval(base, 0, 0.612, -0.137, 0.202, 0.374, 0.193, -0.39);
    oval(cream, 0, 0.862, -0.234, 0.23, 0.228, 0.221);
    spike(sun, 0, 0.817, -0.46, 0.126, 0.25, -1.89);
    face(0.904, -0.421, 0.109);
    for (let s of [-1, 1]) {
      for (let j of [-1, 1])
        oval(gold, s * 0.139, 0.196, 0.06 + j * 0.225, 0.078, 0.184, 0.078);
      for (let i = 0; i < 3; i++)
        oval(
          i === 1 ? plum : base,
          0.225 * s,
          0.56 - i * 0.062,
          0.144,
          0.082,
          0.291,
          0.096,
          0.92,
          0,
          -0.31 * s,
        );
    }
    for (let j = 0; j < 4; j++)
      oval(
        j % 2 ? plum : armor,
        0,
        1.083 - 0.121 * j,
        -0.093 + j * 0.087,
        0.077,
        0.212,
        0.088,
        0.93,
      );
  } else if (snake) {
    for (let j = 0; j < 3; j++)
      oval(
        j % 2 ? plum : base,
        0,
        0.126 + j * 0.139,
        0,
        0.38 - j * 0.053,
        0.114,
        0.332 - j * 0.043,
      );
    oval(base, 0, 0.693, 0, 0.136, 0.452, 0.131);
    oval(plum, 0, 0.935, 0.032, 0.362, 0.383, 0.104);
    oval(gold, 0, 0.934, -0.013, 0.292, 0.315, 0.112);
    oval(base, 0, 1.011, -0.124, 0.244, 0.191, 0.195);
    face(1.025, -0.294, 0.099);
    add(
      new T.OctahedronGeometry(0.163).scale(0.82, 1.5, 0.82),
      plum,
      0,
      1.411,
      0.018,
    );
  } else if (bird) {
    oval(plum, 0, 0.564, 0, 0.185, 0.366, 0.181);
    oval(cream, 0, 0.89, -0.113, 0.211, 0.218, 0.204);
    face(0.913, -0.287, 0.092);
    spike(sun, 0, 0.857, -0.336, 0.08, 0.179, -1.91);
    for (let j = -2; j <= 2; j++) {
      oval(
        j % 2 ? plum : gold,
        j * 0.114,
        0.345,
        0.198,
        0.088,
        0.334,
        0.082,
        -0.49,
        0,
        j * 0.209,
      );
      spike(sun, j * 0.059, 1.137, -0.076, 0.05, 0.253, 0.34, 0, -j * 0.29);
    }
    for (let s of [-1, 1])
      for (let j = 0; j < 5; j++)
        oval(
          [plum, base, cream, base, plum][j],
          s * (0.389 - 0.044 * j),
          0.918 - 0.059 * j,
          0.068 + j * 0.058,
          0.083,
          0.466 - j * 0.031,
          0.086,
          0.143,
          0,
          -s * 0.326,
        );
  } else if (king) {
    oval(armor, 0, 0.473, 0.012, 0.34, 0.437, 0.293);
    oval(cream, 0, 0.436, -0.116, 0.239, 0.31, 0.198);
    oval(base, 0, 0.961, -0.045, 0.314, 0.295, 0.286);
    oval(gold, 0, 0.869, -0.317, 0.213, 0.129, 0.143);
    face(1.008, -0.301);
    for (let s of [-1, 1]) {
      oval(base, 0.21 * s, 0.114, -0.065, 0.16, 0.116, 0.193);
      oval(
        plum,
        s * 0.281,
        0.59,
        0.12,
        0.143,
        0.389,
        0.137,
        0.339,
        0,
        -s * 0.21,
      );
      spike(cream, s * 0.281, 1.104, 0.017, 0.106, 0.424, 0.74, 0, -s * 0.58);
    }
    add(new T.CylinderGeometry(0.276, 0.241, 0.152, 16), sun, 0, 1.222, -0.04);
    for (let j = 0; j < 6; j++) {
      const x = 0.223 * Math.sin((j * Math.PI) / 3),
        z = 0.223 * Math.cos((j * Math.PI) / 3) - 0.04;
      spike(sun, x, 1.388, z, 0.118, 0.296);
      oval(plum, x, 1.518, z, 0.049, 0.049, 0.049);
    }
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0,
    roughness: 0.36,
    flatShading: false,
  });
  const body = new T.Mesh(mergeGeometries(parts), mat);
  body.castShadow = true;
  group.add(body);
  if (pawn) body.scale.setScalar(0.84);
  const ring = new T.Mesh(
    new T.TorusGeometry(pawn ? 0.322 : 0.408, 0.014, 5, 40),
    new T.MeshBasicMaterial({
      color: light,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.018;
  group.add(ring);
  {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.beginPath();
    ctx.arc(64, 64, 59, 0, Math.PI * 2);
    ctx.fillStyle = w ? "#85331c" : "#163f72";
    ctx.fill();
    ctx.strokeStyle = "#fff7db";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.font = "92px DejaVu Sans";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff7db";
    ctx.fillText(
      { p: "♟", n: "♞", r: "♜", k: "♚", q: "♛", b: "♝" }[type],
      64,
      68,
    );
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    const badge = new T.Sprite(
      new T.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false }),
    );
    badge.scale.setScalar(pawn ? 0.335 : 0.46);
    badge.renderOrder = 10;
    badge.position.set(pawn ? 0.22 : 0, 0.055, w ? 0.315 : -0.315);
    group.add(badge);
  }
  return group;
}
export function beast(t, c) {
  return (cache[t + c] ??= sculpt(t, c === "w")).clone();
}
