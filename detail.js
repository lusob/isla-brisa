import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Static models sometimes contain thousands of nodes for a single material.
// Bake their transforms once and share the compact version across all pieces.
const alternatives = new WeakMap();
export function boardModel(group) {
  return alternatives.get(group) ?? group;
}
export function disposeDetail(group) {
  const reduced = alternatives.get(group);
  if (!reduced) return;
  reduced.traverse((o) => o.geometry?.dispose());
  alternatives.delete(group);
}
export async function prepareDetail(group) {
  const parts = [];
  let animated = false,
    triangles = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    if (
      o.isSkinnedMesh ||
      o.isInstancedMesh ||
      g.morphAttributes.position ||
      Array.isArray(o.material)
    )
      animated = true;
    parts.push(o);
    triangles += (g.index?.count ?? g.attributes.position.count) / 3;
  });
  if (animated || (parts.length < 32 && triangles < 30000)) return;
  const reduced = new T.Group();
  try {
    const batches = new Map();
    group.updateMatrixWorld(true);
    for (const o of parts) {
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      const key =
        o.material.uuid +
        ":" +
        Object.keys(g.attributes).sort().join(",") +
        ":" +
        !!g.index;
      if (!batches.has(key))
        batches.set(key, { material: o.material, geometries: [] });
      batches.get(key).geometries.push(g);
    }
    const simplify =
      triangles > 30000
        ? (await import("three/addons/libs/meshopt_simplifier.module.js"))
            .MeshoptSimplifier
        : null;
    if (simplify) await simplify.ready;
    for (const { material, geometries } of batches.values()) {
      const geo =
        geometries.length === 1 ? geometries[0] : mergeGeometries(geometries);
      if (!geo) throw Error("Incompatible geometry");
      const pos = geo.attributes.position;
      if (simplify && geo.index && geo.index.count > 3000) {
        const xyz = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          xyz[i * 3] = pos.getX(i);
          xyz[i * 3 + 1] = pos.getY(i);
          xyz[i * 3 + 2] = pos.getZ(i);
        }
        const target = Math.max(
          3000,
          3 * Math.floor(((geo.index.count / 3) * 14000) / triangles),
        );
        // Untextured triangle soups often split every normal. Allow meshopt
        // to cross those seams, but protect UV seams on textured models.
        const flags = geo.attributes.uv ? [] : ["Permissive"];
        const [indices] = simplify.simplify(
          geo.index.array,
          xyz,
          3,
          target,
          0.013,
          flags,
        );
        if (indices.length && indices.length < geo.index.count) {
          const [remap, count] = simplify.compactMesh(indices);
          for (const [name, attr] of Object.entries(geo.attributes)) {
            const compact = new T.BufferAttribute(
              new attr.array.constructor(count * attr.itemSize),
              attr.itemSize,
              attr.normalized,
            );
            for (let i = 0; i < remap.length; i++) {
              if (remap[i] < count) compact.copyAt(remap[i], attr, i);
            }
            geo.setAttribute(name, compact);
          }
          geo.setIndex(new T.BufferAttribute(indices, 1));
          if (!geo.attributes.uv && geo.attributes.normal)
            geo.computeVertexNormals();
        }
      }
      const mesh = new T.Mesh(geo, material);
      mesh.castShadow = true;
      reduced.add(mesh);
    }
    alternatives.set(group, reduced);
  } catch (e) {
    reduced.traverse((o) => o.geometry?.dispose());
    console.warn("Se usará el modelo original", e);
  }
}
