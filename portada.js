import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { beast } from "./beasts";
import { attach } from "./models";
import { graphics } from "./graphics";

export function portada(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 80);
  const sun = new T.DirectionalLight(0xfff1db, 2.25);
  sun.position.set(-5, 9, 4);
  scene.add(sun, new T.HemisphereLight(0xf6ffff, 0xc1def6, 1.9));
  const board = new T.Group();
  scene.add(board);
  const batches = new Map(),
    units = [];
  const gold = 0xffbb39,
    cream = 0xffedbe,
    navy = 0x24507a;
  function part(geometry, color, x, y, z) {
    geometry.translate(x, y, z);
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color).push(geometry);
  }
  function slab(width, height, y, color, radius) {
    part(
      new RoundedBoxGeometry(width, height, width, 3, radius),
      color,
      0,
      y,
      0,
    );
  }
  slab(8.7, 0.55, -0.56, 0x964926, 0.18);
  slab(8.82, 0.14, -0.38, gold, 0.06);
  slab(8.9, 0.27, -0.23, 0xcb7234, 0.12);
  slab(8.83, 0.12, -0.11, 0xffcb64, 0.05);
  slab(8.33, 0.12, -0.064, 0x145453, 0.04);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      part(
        new T.BoxGeometry(0.998, 0.055, 0.998),
        (i + j) % 2 ? 0x33af99 : 0xffe6ae,
        i - 3.5,
        0,
        j - 3.5,
      );
    }
  for (const x of [-4.18, 4.18])
    for (const z of [-4.18, 4.18]) {
      part(new T.OctahedronGeometry(0.18), 0x079a99, x, 0.025, z);
    }
  const sq = (s) => ["abcdefgh".indexOf(s[0]) - 3.5, 4.5 - Number(s[1])];
  const cylinder = (r, h) => new T.CylinderGeometry(r, r, h, 24);
  function piece(s, kind, side) {
    const [x, z] = sq(s),
      color = side === "w" ? cream : navy;
    const pawn = kind === "p";
    part(cylinder(pawn ? 0.31 : 0.38, 0.09), color, x, 0.08, z);
    part(cylinder(pawn ? 0.285 : 0.35, 0.052), gold, x, 0.144, z);
    if (kind.startsWith("@")) {
      const unit = beast(kind[1], side);
      attach(unit, kind[1], side);
      unit.children[1].visible = unit.children[2].visible = false;
      const bounds = new T.Box3().setFromObject(unit.children[3], true);
      const size = bounds.getSize(new T.Vector3());
      unit.scale.setScalar(
        Math.min(1.48, 1.32 / Math.max(size.x, size.y, size.z, 0.01)),
      );
      unit.position.set(x, 0.17, z);
      unit.rotation.y = side === "w" ? Math.PI - 0.3 : Math.PI + 0.25;
      units.push(unit);
      board.add(unit);
    } else {
      const h = { p: 0.36, r: 0.53, b: 0.73, q: 0.89, k: 1.04 }[kind];
      const profile = [
        [0, 0],
        [0.29, 0],
        [0.28, 0.07],
        [0.21, 0.13],
        [0.12, h * 0.66],
        [0.14, h - 0.08],
        [0.23, h - 0.04],
        [0.23, h],
        [0, h],
      ];
      part(
        new T.LatheGeometry(
          profile.map((p) => new T.Vector2(...p)),
          20,
        ),
        color,
        x,
        0.17,
        z,
      );
      const y = 0.17 + h;
      if (kind === "r") {
        part(cylinder(0.3, 0.18), color, x, y + 0.07, z);
        for (let i = 0; i < 6; i++)
          part(
            new T.BoxGeometry(0.13, 0.135, 0.13),
            color,
            x + 0.215 * Math.cos((i * Math.PI) / 3),
            y + 0.21,
            z + 0.215 * Math.sin((i * Math.PI) / 3),
          );
      } else {
        part(
          new T.SphereGeometry(0.22, 16, 12).scale(
            1,
            kind === "b" ? 1.5 : 1,
            1,
          ),
          color,
          x,
          y + 0.18,
          z,
        );
        if (kind === "k") {
          part(new T.BoxGeometry(0.11, 0.44, 0.11), gold, x, y + 0.53, z);
          part(new T.BoxGeometry(0.36, 0.11, 0.11), gold, x, y + 0.6, z);
        }
        if (kind === "q" || kind === "b")
          part(new T.SphereGeometry(0.09, 10, 8), gold, x, y + 0.47, z);
      }
    }
    part(
      new T.CircleGeometry(pawn ? 0.35 : 0.44, 24).rotateX(-Math.PI / 2),
      "shade",
      x + 0.04,
      0.033,
      z - 0.035,
    );
  }
  for (const [side, line] of [
    ["w", "a1r c1b d1q e1k f1b h1r b2p c3@p d4p e2p f3p g3@b"],
    ["b", "a8r c8b d8q e8k f8b h8r a7p b6@b c6p d5p e6p f7p g5@p"],
  ]) {
    for (const entry of line.split(" "))
      piece(entry.slice(0, 2), entry.slice(2), side);
  }
  const resources = [];
  for (const [color, parts] of batches) {
    const geometry = mergeGeometries(
      parts.map((g) => (g.index ? g.toNonIndexed() : g)),
    );
    const material =
      color === "shade"
        ? new T.MeshBasicMaterial({
            color: 0x123428,
            transparent: true,
            opacity: 0.26,
            depthWrite: false,
          })
        : new T.MeshStandardMaterial({
            color,
            roughness: 0.52,
            metalness: color === gold ? 0.32 : 0,
          });
    board.add(new T.Mesh(geometry, material));
    resources.push(geometry, material);
  }
  batches.clear();
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const g = new T.RingGeometry(0.992, 1, 100);
    const m = new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      color: 0xe1ffff,
    });
    const ring = new T.Mesh(g, m);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.76;
    scene.add(ring);
    rings.push(ring);
    resources.push(g, m);
  }
  let elapsed = 0,
    previous = -1;
  return {
    render(t, dt) {
      const width = innerWidth,
        height = innerHeight;
      elapsed += dt;
      if (
        previous === width / height &&
        elapsed < 1 / (graphics.profile.shadow ? 30 : 20) - 0.001
      )
        return;
      previous = width / height;
      const portrait = previous < 1.04;
      const targetWidth = Math.min(
        width * (portrait ? 0.83 : 0.51),
        height * (portrait ? 0.53 : 1.05),
      );
      const distance =
        (11.65 * height) / (2 * Math.tan((Math.PI * 16) / 180) * targetWidth);
      const tilt = 0.64;
      camera.position.set(
        0,
        Math.sin(tilt) * distance,
        Math.cos(tilt) * distance,
      );
      camera.lookAt(0, 0, 0);
      camera.setViewOffset(
        width,
        height,
        width * (portrait ? 0 : -0.205),
        height * (portrait ? 0.19 : 0.012),
        width,
        height,
      );
      board.rotation.y = -0.49 + 0.043 * Math.sin(t * 0.31);
      board.position.y = 0.065 * Math.sin(t * 1.16);
      rings.forEach((r, i) => {
        const phase = (t * 0.22 + i / 3) % 1;
        r.scale.setScalar(5.1 + phase * 1.54);
        r.material.opacity = 0.52 * Math.sin(phase * Math.PI);
      });
      for (const unit of units) unit.tick(elapsed, "idle");
      elapsed = 0;
      renderer.render(scene, camera);
    },
    dispose() {
      for (const unit of units) unit.traverse((o) => o.skeleton?.dispose());
      for (const r of resources) r.dispose();
    },
  };
}
