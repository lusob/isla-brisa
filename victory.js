import * as T from "three";
import { beast } from "./beasts";
import { attach } from "./models";

const palette = [0xffc225, 0xff5572, 0x24e6db, 0xb484ff, 0xffffb3, 0x7ce883];
const tau = Math.PI * 2;
const ease = T.MathUtils.smoothstep;

export function makeCrown() {
  const crown = new T.Group();
  const gold = new T.MeshStandardMaterial({
    color: 0xffc326,
    metalness: 0.35,
    roughness: 0.23,
    emissive: 0x7e3700,
  });
  const ruby = new T.MeshStandardMaterial({
    color: 0xff244c,
    emissive: 0x90001c,
  });
  const band = new T.Mesh(new T.CylinderGeometry(0.28, 0.24, 0.13, 32), gold);
  crown.add(band);
  const tip = new T.ConeGeometry(0.117, 0.22, 4);
  const gem = new T.OctahedronGeometry(0.051);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const point = new T.Mesh(tip, gold);
    point.position.set(0.26 * Math.sin(a), 0.138, 0.26 * Math.cos(a));
    point.rotation.set(0.31, a, 0, "YXZ");
    const jewel = new T.Mesh(gem, ruby);
    jewel.position.set(0.268 * Math.sin(a), 0, 0.268 * Math.cos(a));
    crown.add(point, jewel);
  }
  return crown;
}
export function victory(scene, side, hero, ctx) {
  const group = new T.Group();
  scene.add(group);
  const crown = makeCrown();
  group.add(crown);
  const order = [..."rnqkbp"].filter((t) => t !== hero);
  order.splice(2, 0, hero);
  const cast = order.map((type, i) => {
    const unit = beast(type, side);
    attach(unit, type, side);
    unit.children[1].visible = unit.children[2].visible = false;
    group.add(unit);
    const circle = new T.Mesh(
      new T.RingGeometry(0.39, 0.425, 48),
      new T.MeshBasicMaterial({
        color: palette[i],
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    circle.rotation.x = -Math.PI / 2;
    group.add(circle);
    return { unit, circle };
  });
  const confetti = new T.InstancedMesh(
    new T.PlaneGeometry(0.066, 0.118),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    290,
  );
  const stars = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    104,
  );
  const light = new T.PointLight(0xffcc66, 8, 6);
  group.add(confetti, stars, light);
  for (const mesh of [stars, confetti]) {
    mesh.frustumCulled = false;
    for (let i = 0; i < mesh.count; i++)
      mesh.setColorAt(i, new T.Color(palette[i % palette.length]));
  }
  const burst = new T.InstancedMesh(stars.geometry, stars.material, 144);
  burst.frustumCulled = false;
  group.add(burst);
  for (let i = 0; i < burst.count; i++)
    burst.setColorAt(i, new T.Color(i % 3 ? 0xffdf5c : 0xffffe4));
  const marker = new T.Object3D();
  let previous = 0;
  const notes = [];
  if (ctx) {
    for (const [i, n] of [
      62, 66, 69, 74, 69, 74, 78, 81, 86, 74, 78, 81, 83, 81, 78, 69, 74, 78,
      86,
    ].entries()) {
      const start =
        ctx.currentTime +
        [
          0, 0.13, 0.26, 0.4, 0.8, 1.07, 1.35, 1.6, 2.14, 3.21, 3.75, 4.28,
          4.82, 5.35, 5.89, 6.43, 6.43, 6.43, 6.7,
        ][i];
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.021);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.2);
      notes.push(osc);
    }
  }
  return {
    draw(t, camera) {
      const beat = ((t * 112) / 60) * tau,
        dt = t - previous;
      previous = t;
      const portrait = camera.aspect < 1;
      const reveal = ease(t, 1.3, 3.55);
      const finale = ease(t, 5.9, 6.43);
      const jump = Math.sin(Math.PI * ease(t, 6.15, 7.24));
      const heroX = portrait ? 1.48 : -0.585;
      cast.forEach(({ unit, circle }, i) => {
        const phase = beat + i * 0.68 * (1 - finale);
        const lead = i === 2;
        const x = portrait ? ((i % 3) - 1) * 1.48 : (i - 2.5) * 1.17;
        const z = portrait
          ? i < 3
            ? 0.69
            : -1.08
          : lead
            ? 0.72
            : -0.105 * x * x;
        const entry = lead
          ? 1
          : ease(
              t,
              1.35 + Math.abs(i - 2) * 0.31,
              2.1 + Math.abs(i - 2) * 0.31,
            );
        const lift = Math.max(0, Math.sin(phase)) * (1 - jump);
        const hop =
          Math.sin(entry * Math.PI) * 0.82 + jump * (lead ? 0.83 : 0.48);
        const spin = T.MathUtils.smoothstep(t - i * 0.095, 3.6, 4.68);
        unit.position.set(
          x + 0.092 * Math.cos(phase),
          0.025 + hop + lift * lift * (lead ? 0.52 : 0.32),
          z,
        );
        unit.rotation.set(
          0.08 * Math.cos(phase),
          Math.PI + 0.35 * Math.sin(phase * 0.5) + spin * tau,
          0.15 * Math.sin(phase),
        );
        unit.scale.setScalar(
          entry * ((lead ? 1.25 : 1) + 0.052 * Math.sin(phase)),
        );
        if (lead) {
          crown.position.copy(unit.position);
          crown.position.y +=
            (hero === "p" ? 1.09 : 1.66) + 0.38 * (1 - ease(t, 0, 0.8));
          crown.rotation.set(0.14, t * 1.1, 0.07 * Math.sin(beat * 0.5));
          crown.scale.setScalar(ease(t, 0, 0.58));
        }
        unit.tick(dt, Math.sin(phase) > 0 ? "attack" : "walk");
        circle.position.set(x, 0.016, z);
        circle.scale.setScalar(1 + lift * 0.36);
        circle.material.opacity = entry * (0.86 - lift * 0.43);
      });
      // Twin golden fountains frame the team on the last chord.
      burst.visible = t >= 6.3;
      if (burst.visible) {
        for (let i = 0; i < burst.count; i++) {
          const u = Math.max(0, t - 6.3 - (i % 11) * 0.043);
          const side = i % 2 ? 1 : -1;
          const vx = (portrait ? 1.5 : 2.8) * Math.sin(i * 42);
          const vy = 4.8 + (i % 9) * 0.45;
          marker.position.set(
            side * (portrait ? 1.85 : 3.45) + vx * u,
            0.15 + vy * u - 4.25 * u * u,
            -1.25 + Math.cos(i) * u,
          );
          marker.rotation.set(0, 0, -Math.atan2(vx, vy - 8.5 * u));
          const size = 0.037 * ease(u, 0, 0.08) * (1 - ease(u, 1, 1.8));
          marker.scale.set(size, size * 3.6, size);
          marker.updateMatrix();
          burst.setMatrixAt(i, marker.matrix);
        }
        burst.instanceMatrix.needsUpdate = true;
      }
      confetti.visible = t > 1.45;
      stars.visible = t > 1.85;
      for (let i = 0; i < confetti.count; i++) {
        const f = (t * (0.26 + (i % 7) * 0.012) + i * 0.75488) % 1;
        marker.position.set(
          Math.sin(54 * i) * 4.7 + Math.sin(beat * 0.27 + i) * 0.3,
          4.7 - f * 5,
          Math.cos(i * 13) * 2,
        );
        marker.rotation.set(i + t * 5, i * 0.33 + t * 3, t * 2 + i);
        marker.scale.setScalar(0.68 + 0.3 * Math.sin(i));
        marker.updateMatrix();
        confetti.setMatrixAt(i, marker.matrix);
      }
      for (let i = 0; i < stars.count; i++) {
        const f = (t * 0.93 + (i % 4) * 0.25) % 1,
          a = i * 2.4;
        marker.position.set(
          (i % 2 ? 1 : -1) * 2.22 + Math.sin(a) * f * 1.65,
          1.65 + f * (1.55 + Math.cos(a) * 1.65) - f * f * 2.15,
          -1.62 + Math.sin(i * 17) * f * 0.48,
        );
        marker.rotation.set(0, 0, -a);
        const s = 0.044 * (1 - f);
        marker.scale.set(s, 3 * s, s);
        marker.updateMatrix();
        stars.setMatrixAt(i, marker.matrix);
      }
      confetti.instanceMatrix.needsUpdate =
        stars.instanceMatrix.needsUpdate = true;
      light.position.set(Math.sin(t * 2) * 2.8, 2, 1.3);
      const radius = T.MathUtils.lerp(
        Math.max(5.45, 3.9 / camera.aspect),
        Math.max(7.5, (portrait ? 7.9 : 12.3) / camera.aspect),
        reveal,
      );
      const focus = heroX * (1 - reveal);
      const angle = 0.29 * Math.sin(t * 0.92 - 1);
      camera.position.set(
        focus + Math.sin(angle) * radius,
        T.MathUtils.lerp(
          1.16,
          portrait ? 5 : 2.53 + 0.36 * Math.cos(t * 1.8),
          reveal,
        ),
        Math.cos(angle) * radius + 0.72 * (1 - reveal),
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(
        focus,
        1.6 - 0.52 * reveal + 0.38 * jump,
        0.72 * (1 - reveal),
      );
    },
    dispose() {
      for (const sound of notes) sound.stop();
      for (const mesh of [stars, confetti, ...cast.map((a) => a.circle)]) {
        mesh.dispose?.();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      burst.dispose();
      const parts = new Set();
      crown.traverse((o) => {
        if (o.isMesh) {
          parts.add(o.geometry);
          parts.add(o.material);
        }
      });
      for (const resource of parts) resource.dispose();
      group.traverse((o) => o.skeleton?.dispose());
      scene.remove(group);
    },
  };
}
