import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { beast } from "./beasts";
import { attach, primaryType } from "./models";
import { worlds } from "./worlds.mjs";

const V = T.Vector3,
  tau = Math.PI * 2;
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
export function coronation(record, renderer, sound, finish) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.05, 160);
  const w = worlds[record.world],
    gold = 0xffbc28,
    skin = 0xffb378,
    ink = 0x251936,
    white = 0xfff4da;
  const land = [0x72c857, 0xb94021, 0xc0eaff][record.world];
  const sea = [0x209cbd, 0x662239, 0x2861b6][record.world];
  const sky = [0x4abde9, 0xef7940, 0x6a8ee7][record.world];
  scene.background = new T.Color(sky);
  scene.fog = new T.FogExp2(sky, 0.026);
  const sun = new T.DirectionalLight(0xffedc4, 2.4);
  sun.position.set(6, 10, 5);
  const back = new T.DirectionalLight(0x9fe5ff, 2);
  back.position.set(-5, 5, -4);
  scene.add(sun, back, new T.HemisphereLight(0xfffafe, 0xf5c1a0, 1.58));
  const resources = new Set();
  const keep = (o) => {
    resources.add(o);
    return o;
  };
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  const materials = new Map();
  function mesh(parent, geometry, c, x, y, z) {
    if (!materials.has(c))
      materials.set(
        c,
        keep(
          new T.MeshStandardMaterial({
            color: c,
            roughness: c === gold ? 0.24 : 0.72,
            metalness: c === gold ? 0.37 : 0,
          }),
        ),
      );
    const o = new T.Mesh(keep(geometry), materials.get(c));
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const sphere = keep(new T.SphereGeometry(1, 20, 16));
  function ball(p, c, x, y, z, a, b = a, d = a) {
    const o = mesh(p, sphere, c, x, y, z);
    o.scale.set(a, b, d);
    return o;
  }
  const cylinder = (p, c, x, y, z, r, h, top = r, n = 24) =>
    mesh(p, new T.CylinderGeometry(top, r, h, n), c, x, y, z);
  // Batch the island scenery by material, leaving the cast and lights independent.
  const set = group(scene);
  cylinder(set, sea, 0, -3.3, 0, 66, 0.4, 66, 80);
  for (let i = 0; i < 5; i++)
    cylinder(
      set,
      i % 2 ? 0x996149 : land,
      0,
      -2.86 + i * 0.53,
      0,
      11 - i,
      0.58,
      10.8 - i,
      32,
    );
  for (let i = 0; i < 86; i++) {
    const a = i * 2.4,
      r = 7.5 + 1.5 * Math.sin(i * 18);
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    if ((z < -4 && Math.abs(x) < 5) || (z > 0 && Math.abs(x) < 2)) continue;
    const h = 0.55 + 0.47 * (1 + Math.cos(i * 13));
    cylinder(set, 0x814231, x, -0.74, z, 0.14, 1.1, 0.12, 7);
    cylinder(
      set,
      i % 3 ? w.accent : land,
      x,
      -0.48 + h * 0.5,
      z,
      0.59,
      h,
      0,
      8,
    );
    cylinder(
      set,
      i % 3 ? land : w.accent,
      x,
      -0.14 + h * 0.57,
      z,
      0.47,
      h * 0.87,
      0,
      8,
    );
  }
  for (let i = 0; i < 22; i++) {
    const x = 18 * Math.cos(2.4 * i),
      z = 18 * Math.sin(i * 2.4),
      h = 3 + Math.sin(i * 4) * 2;
    cylinder(set, sea, x, -3 + h / 2, z, 3, h, 0.4, 8);
    cylinder(set, land, x, -3 + h, z, 0.69, 0.76, 0, 8);
  }
  const palace = group(set, 0, -0.55, -6);
  for (let i = -3; i <= 3; i++) {
    const h = 4.75 - Math.abs(i) * 0.78 + (i % 2 === 0 ? 0.8 : 0),
      x = i * 1.35,
      z = Math.abs(i) * 0.51;
    cylinder(palace, white, x, h / 2, z, 0.86, h, 0.82, 10);
    cylinder(palace, gold, x, h, z, 0.95, 0.18, 0.95, 10);
    cylinder(
      palace,
      i % 2 ? w.accent : gold,
      x,
      h + 0.91,
      z,
      1.03,
      1.85,
      0,
      10,
    );
    ball(palace, gold, x, h + 1.86, z, 0.115);
    for (let j = 0; j < 3; j++)
      ball(
        palace,
        0x373965,
        x + Math.sin(j - 1) * 0.81,
        h - 0.69,
        z + Math.cos(j - 1) * 0.81,
        0.131,
        0.34,
        0.12,
      );
  }
  cylinder(set, gold, 0, -0.29, 0, 5, 0.46, 5, 64);
  cylinder(set, white, 0, -0.06, 0, 4.92, 0.1, 4.92, 64);
  for (const r of [2.4, 4.1, 4.5])
    mesh(set, new T.TorusGeometry(r, 0.037, 6, 72), gold, 0, 0, 0).rotation.x =
      Math.PI / 2;
  cylinder(set, w.accent, 0, 0.18, 0, 1, 0.36);
  cylinder(set, gold, 0, 0.39, 0, 1.04, 0.08);
  set.updateMatrixWorld(true);
  const batches = new Map();
  set.traverse((o) => {
    if (o.isMesh) {
      const list = batches.get(o.material) || [];
      list.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
      batches.set(o.material, list);
    }
  });
  scene.remove(set);
  for (const [mat, parts] of batches) {
    scene.add(new T.Mesh(keep(mergeGeometries(parts)), mat));
    parts.forEach((p) => p.dispose());
  }
  const trainer = group(scene, 0, 0.44, 0);
  const arms = [];
  for (const s of [-1, 1]) {
    ball(trainer, ink, 0.155 * s, 0.27, 0, 0.13, 0.29, 0.145);
    ball(trainer, white, 0.16 * s, 0.091, 0.053, 0.155, 0.095, 0.21);
    const arm = group(trainer, 0.285 * s, 0.92, 0);
    ball(arm, w.accent, 0, 0.18, 0, 0.13, 0.24, 0.14);
    ball(arm, skin, 0, 0.49, 0, 0.085, 0.23, 0.09);
    ball(arm, skin, 0, 0.735, 0, 0.12);
    arms.push(arm);
  }
  ball(trainer, w.accent, 0, 0.73, 0, 0.35, 0.418, 0.234);
  ball(trainer, white, 0, 0.731, 0.164, 0.165, 0.33, 0.088);
  ball(trainer, gold, 0, 0.93, 0.239, 0.079);
  ball(trainer, 0x512d28, 0, 1.38, -0.085, 0.47, 0.473, 0.436);
  ball(trainer, skin, 0, 1.367, 0.03, 0.445, 0.414, 0.433);
  for (const s of [-1, 1]) {
    ball(trainer, ink, 0.161 * s, 1.38, 0.432, 0.048, 0.077, 0.032);
    ball(trainer, white, 0.161 * s - 0.009, 1.409, 0.46, 0.017);
    ball(trainer, 0xff7963, 0.237 * s, 1.285, 0.392, 0.059, 0.027, 0.02);
    ball(trainer, skin, 0.435 * s, 1.345, 0.012, 0.08, 0.105, 0.069);
  }
  mesh(
    trainer,
    new T.TorusGeometry(0.081, 0.014, 7, 18, Math.PI),
    ink,
    0,
    1.279,
    0.456,
  ).rotation.z = Math.PI;
  ball(trainer, 0xf75b20, 0, 1.69, 0, 0.485, 0.249, 0.464);
  ball(trainer, 0xff8024, 0, 1.607, 0.252, 0.498, 0.054, 0.394);
  ball(trainer, gold, 0, 1.747, 0.454, 0.077, 0.077, 0.022);
  const cup = group(trainer);
  cylinder(cup, ink, 0, 0.04, 0, 0.21, 0.08);
  cylinder(cup, gold, 0, 0.18, 0, 0.107, 0.24, 0.051);
  cylinder(cup, gold, 0, 0.423, 0, 0.11, 0.32, 0.294);
  cylinder(cup, 0xffeb78, 0, 0.592, 0, 0.308, 0.038);
  for (const s of [-1, 1])
    mesh(
      cup,
      new T.TorusGeometry(0.131, 0.032, 8, 24),
      gold,
      s * 0.239,
      0.455,
      0,
    );
  ball(cup, w.accent, 0, 0.46, 0.246, 0.068);
  // Indexed by the primary Pokémon type, in the same order as the team filter.
  const aura = [
    0xffffff, 0xfff2ca, 0xff5142, 0xafeaff, 0xd252ff, 0xf29741, 0xffce65,
    0xd3ff46, 0x8651ff, 0xe2edff, 0xff5716, 0x31caff, 0x3eff85, 0xffee22,
    0xff54cd, 0x88ffff, 0x635aff, 0xad79ff, 0xffa4ea,
  ];
  const cast = [..."rnqkbp"].map((kind, i) => {
    const unit = beast(kind, "w");
    attach(unit, kind, "w");
    unit.children[1].visible = unit.children[2].visible = false;
    scene.add(unit);
    const x = (i < 3 ? i - 3 : i - 2) * 1.13;
    const pad = cylinder(
      scene,
      w.accent,
      x,
      0.024,
      1.35 - 0.13 * x * x,
      0.475,
      0.052,
    );
    return { unit, pad, x, tint: new T.Color(aura[primaryType(kind, "w")]) };
  });
  const colors = [gold, 0xf35c88, 0x44efff, 0xa47cff, 0xfffbab, 0x38ffb7];
  const fireworks = keep(
    new T.InstancedMesh(
      keep(new T.OctahedronGeometry(1)),
      keep(new T.MeshBasicMaterial()),
      540,
    ),
  );
  fireworks.frustumCulled = false;
  scene.add(fireworks);
  const sparks = keep(
    new T.InstancedMesh(
      fireworks.geometry,
      fireworks.material,
      24 * cast.length,
    ),
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  // Each member sends a ribbon of light to the trophy.
  const ribbons = keep(
    new T.InstancedMesh(fireworks.geometry, fireworks.material, 6 * 42),
  );
  ribbons.frustumCulled = false;
  scene.add(ribbons);
  const target = new T.Vector3();
  const outline = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (tau * i) / 10;
    const r = i % 2 ? 0.14 : 0.31;
    outline[i ? "lineTo" : "moveTo"](Math.cos(angle) * r, Math.sin(angle) * r);
  }
  outline.closePath();
  const medal = new T.Mesh(
    keep(
      new T.ExtrudeGeometry(outline, {
        depth: 0.052,
        bevelSize: 0.02,
        bevelThickness: 0.018,
        bevelSegments: 2,
      }),
    ),
    keep(
      new T.MeshStandardMaterial({
        color: 0xffe458,
        emissive: 0xbe6500,
        metalness: 0.32,
        roughness: 0.19,
      }),
    ),
  );
  cup.add(medal);
  const marker = new T.Object3D();
  const glow = new T.PointLight(0xffc632, 1, 3);
  scene.add(glow);
  const panel = document.createElement("div");
  panel.className = "coronation";
  panel.innerHTML =
    '<div class="laurel"><small></small><strong></strong><div></div></div><button>Omitir »</button>';
  document.body.append(panel);
  document.body.classList.add("crowning");
  const text = panel.querySelector(".laurel");
  const song = new Audio(import.meta.env.BASE_URL + "copa.mp3");
  song.volume = 0.64;
  if (sound) song.play().catch(() => {});
  function close() {
    if (!panel.isConnected) return;
    panel.remove();
    document.body.classList.remove("crowning");
    song.pause();
    window.removeEventListener("keydown", key);
    for (const { unit } of cast) unit.traverse((o) => o.skeleton?.dispose());
    for (const o of resources) o.dispose();
    finish();
  }
  function key(e) {
    if (e.key === "Escape") close();
  }
  window.addEventListener("keydown", key);
  panel.querySelector("button").onclick = close;
  const start = performance.now();
  let prev = 0;
  return (now) => {
    const t = Math.max(0, (now - start) / 1000),
      dt = Math.min(0.12, t - prev);
    prev = t;
    if (t >= 20) {
      close();
      return;
    }
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    const rise = smooth(t, 4.8, 6.65),
      wide = smooth(t, 7.3, 10.3);
    const flight = smooth(t, 0, 4.8);
    const yaw = 0.92 * (1 - flight) + 0.29 * Math.sin((t - 4.8) * 0.63);
    const radius =
      T.MathUtils.lerp(30, Math.max(4.5, 2.8 / camera.aspect), flight) +
      wide * Math.max(6.6, 11.8 / camera.aspect - 4.5);
    camera.position.set(
      Math.sin(yaw) * radius,
      2.16 + 18 * (1 - flight) + wide * 1.62,
      Math.cos(yaw) * radius,
    );
    camera.lookAt(0, 1.75 + rise * 0.39 - wide * 0.71, 0);
    const night = smooth(t, 7, 12);
    scene.background.set(sky).lerp(new T.Color(0x20205e), night);
    scene.fog.color.copy(scene.background);
    sun.intensity = 2.4 - night * 0.89;
    trainer.position.y = 0.44 + 0.062 * Math.abs(Math.sin(t * 5)) * wide;
    arms.forEach((a, i) => {
      a.scale.y = 1 + 0.64 * rise;
      a.rotation.x = 1.41 - rise * 1.14;
      a.rotation.z = (i ? 1 : -1) * 0.084;
    });
    cup.position.set(0, 0.63 + rise * 1.37, 0.74 - rise * 0.42);
    cup.rotation.y = Math.sin(t * 3) * 0.14;
    glow.position.set(0, 1.72 + rise * 1.26, 0.56);
    glow.intensity = 0.38 + rise * (0.42 + 0.18 * Math.sin(t * 4));
    sparks.visible = t >= 7.5 && t < 13.4;
    cast.forEach(({ unit, pad, x, tint }, i) => {
      const enter = smooth(t, 7.5 + i * 0.32, 8.35 + i * 0.32),
        phase = t * 5 + i;
      unit.scale.setScalar(enter * 1.14);
      unit.rotation.set(
        0,
        Math.PI + 0.35 * Math.sin(phase * 0.5) + (1 - enter) * tau,
        0.1 * Math.cos(phase),
      );
      unit.position.set(
        x,
        0.05 +
          1.42 * Math.sin(enter * Math.PI) +
          0.3 * Math.max(0, Math.sin(phase)),
        pad.position.z,
      );
      unit.tick(dt, Math.sin(phase) > 0 ? "attack" : "idle");
      if (!sparks.visible) return;
      for (let j = 0; j < 24; j++) {
        const age = t - 7.5 - i * 0.32 - (j % 12) * 0.045;
        const u = T.MathUtils.clamp(
          (age >= 2.4 ? age - 2.4 : age) / 1.65,
          0,
          1,
        );
        const angle = tau * (u + j / 24);
        const radius = 0.28 + 0.47 * Math.sin(Math.PI * u);
        marker.position.set(
          x + radius * Math.cos(angle),
          0.09 + u * 2.1,
          pad.position.z + radius * Math.sin(angle),
        );
        const size = 0.048 * Math.sin(Math.PI * u);
        marker.rotation.z = 0.52 * Math.sin(angle);
        marker.scale.set(size, size * 2.5, size);
        marker.updateMatrix();
        sparks.setMatrixAt(i * 24 + j, marker.matrix);
        sparks.setColorAt(i * 24 + j, tint);
      }
    });
    if (sparks.visible)
      sparks.instanceMatrix.needsUpdate =
        sparks.instanceColor.needsUpdate = true;
    ribbons.visible = t > 11 && t < 14;
    if (ribbons.visible) {
      cup.localToWorld(target.set(0, 0.64, 0));
      cast.forEach(({ unit, tint }, i) => {
        for (let j = 0; j < 42; j++) {
          const u = smooth(t - j * 0.011 - i * 0.085, 11, 13.04);
          const arc = Math.sin(Math.PI * u);
          const k = i * 42 + j;
          marker.position.lerpVectors(unit.position, target, u);
          marker.position.y += (1 - u) * 0.74 + arc * (1.15 + 0.24 * (i % 3));
          marker.position.z += arc * 0.55 * Math.sin(i + u * tau);
          const scale = (0.072 - j * 0.00155) * Math.min(1, arc * 5);
          marker.scale.setScalar(scale);
          marker.updateMatrix();
          ribbons.setMatrixAt(k, marker.matrix);
          ribbons.setColorAt(k, tint);
        }
      });
      ribbons.instanceMatrix.needsUpdate =
        ribbons.instanceColor.needsUpdate = true;
    }
    const charge = smooth(t, 12.85, 13.55);
    glow.intensity += 4 * charge * (1 - smooth(t, 13.55, 14.4));
    medal.visible = record.wins === 7 && charge > 0;
    medal.position.y = 0.64 + charge * (0.4 + 0.045 * Math.sin(t * 4));
    medal.rotation.y = (1 - charge) * tau + Math.sin(t * 3) * 0.35;
    medal.scale.setScalar(charge);
    fireworks.visible = t > 6;
    if (fireworks.visible) {
      for (let i = 0; i < fireworks.count; i++) {
        const j = Math.floor(i / 90),
          a = i * 2.4,
          f = ((t - 6) * 0.6 + j / 6) % 1,
          r = Math.sqrt(f) * (1.12 + (i % 9) * 0.13);
        const y = Math.sin(a) * r - f * f * 0.96;
        marker.position.set(
          (j % 2 ? 1 : -1) * (2.2 + j * 0.64) + Math.cos(a) * r,
          3.98 + (j % 3) * 0.79 + y,
          -1.85 - j * 0.39 + Math.cos(i * 41) * f,
        );
        marker.rotation.z = -a + Math.PI / 2;
        const scale = 0.047 * (1 - f) * rise;
        marker.scale.set(scale, scale * 2.8, scale);
        marker.updateMatrix();
        fireworks.setMatrixAt(i, marker.matrix);
        fireworks.setColorAt(
          i,
          new T.Color(colors[(j + Math.floor((t - 6) * 0.6 + j / 6)) % 6]),
        );
      }
      fireworks.instanceMatrix.needsUpdate =
        fireworks.instanceColor.needsUpdate = true;
    }
    const final = t > 13.4;
    text.hidden = t > 3.5 && !final;
    text.querySelector("small").textContent = final
      ? (record.wins === 7 ? "★ Copa perfecta · " : "Campeón de ") + w.name
      : "Copa del archipiélago";
    text.querySelector("strong").textContent = final ? record.name : w.name;
    text.lastElementChild.textContent = final
      ? record.points +
        " / 7 puntos · Elo " +
        record.elo +
        " · " +
        record.wins +
        " victorias"
      : "";
    if (final) panel.querySelector("button").textContent = "Continuar »";
    renderer.render(scene, camera);
  };
}
