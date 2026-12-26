import * as T from "three";
import { makeCrown } from "./victory";
import { beast } from "./beasts";
import { attach } from "./models";

const tau = Math.PI * 2;
const ease = T.MathUtils.smoothstep;

export function promotionEffect(scene, texture) {
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  const crown = makeCrown();
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: 0xffe684,
    }),
  );
  const ring = new T.Mesh(
    new T.RingGeometry(0.91, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xffda49,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.036;
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    60,
  );
  sparks.frustumCulled = false;
  const marker = new T.Object3D();
  group.add(crown, halo, ring, sparks);
  let unit, height, previous;
  function clear() {
    group.visible = false;
    if (!unit) return;
    group.remove(unit);
    unit.traverse((o) => o.skeleton?.dispose());
    unit = null;
  }
  return {
    clear,
    begin(move, position, color) {
      clear();
      group.position.copy(position);
      group.visible = true;
      unit = beast(move.promotion, move.color);
      attach(unit, move.promotion, move.color);
      unit.children[1].visible = unit.children[2].visible = false;
      group.add(unit);
      height = Math.max(
        0.85,
        new T.Box3().setFromObject(unit.children[3], true).max.y + 0.44,
      );
      previous = 0;
      for (let i = 0; i < sparks.count; i++)
        sparks.setColorAt(i, new T.Color([0xffcc2f, 0xfff9cd, color][i % 3]));
      sparks.instanceColor.needsUpdate = true;
    },
    draw(u, pawn, flash, side) {
      const swell = Math.sin(Math.PI * u);
      const burst = Math.exp(-((u - 0.39) ** 2) / 0.005);
      const turn = ease(u, 0.12, 0.69);
      const lift = 0.48 * swell * swell;
      pawn.position.y = lift;
      pawn.scale.setScalar(1 - ease(u, 0.21, 0.4));
      pawn.rotation.y += turn * tau;
      pawn.visible = u < 0.4;
      unit.visible = u >= 0.37;
      unit.position.y = lift;
      unit.rotation.y =
        Math.PI *
        (ease(u, 0.37, 0.53) + (side === "w" ? ease(u, 0.8, 0.99) : 0));
      unit.scale.setScalar(
        ease(u, 0.37, 0.59) + 0.12 * Math.sin(Math.PI * ease(u, 0.5, 0.75)),
      );
      unit.tick((u - previous) * 2.65, u < 0.8 ? "attack" : "idle");
      previous = u;
      crown.position.y = height + lift + 0.38 * (1 - ease(u, 0.52, 0.78));
      crown.rotation.y = u * tau;
      crown.scale.setScalar(ease(u, 0.42, 0.61) * (1 - ease(u, 0.83, 0.97)));
      ring.scale.setScalar(0.42 + 0.23 * swell + 0.29 * burst);
      ring.material.opacity = swell;
      halo.position.y = 0.61 + lift;
      halo.scale.setScalar(1.6 + burst * 2.15);
      halo.material.opacity = 0.32 * swell + 0.68 * burst;
      flash.position.copy(group.position);
      flash.position.y = 1.25;
      flash.position.z += 1.15;
      flash.color.set(0xffcd43);
      flash.intensity = 0.59 * swell + 5 * burst;
      for (let i = 0; i < sparks.count; i++) {
        const f = (i * 0.618 + u * 1.72) % 1;
        const a = i * 1.43 + u * tau * 1.5;
        const radius = (0.32 + 0.25 * f + 0.4 * burst) * swell;
        marker.position.set(
          radius * Math.cos(a),
          0.04 + f * (height + 0.64),
          radius * Math.sin(a),
        );
        const s = 0.032 * swell * Math.sin(Math.PI * f);
        marker.scale.set(s, 2.7 * s, s);
        marker.rotation.z = 0.45 * Math.sin(a);
        marker.updateMatrix();
        sparks.setMatrixAt(i, marker.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    },
  };
}
