import { trainerName, saveTrainer } from "./profile.js";
import types from "./types.json";
const typeNames = [
  "Todos los tipos",
  "Normal",
  "Lucha",
  "Volador",
  "Veneno",
  "Tierra",
  "Roca",
  "Bicho",
  "Fantasma",
  "Acero",
  "Fuego",
  "Agua",
  "Planta",
  "Eléctrico",
  "Psíquico",
  "Hielo",
  "Dragón",
  "Siniestro",
  "Hada",
];
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { get, set, del } from "idb-keyval";
import { names } from "./beasts";
const original = { ...names },
  models = {},
  loader = new GLTFLoader();
loader.setDRACOLoader(
  new DRACOLoader().setDecoderPath(import.meta.env.BASE_URL + "draco/"),
);
import catalog from "./catalog.json";
const defaults = {
  wp: [4, "Charmander"],
  bp: [7, "Squirtle"],
  wr: [76, "Golem"],
  br: [9, "Blastoise"],
  wn: [78, "Rapidash"],
  bn: [245, "Suicune"],
  wb: [65, "Alakazam"],
  bb: [448, "Lucario"],
  wq: [6, "Charizard"],
  bq: [144, "Articuno"],
  wk: [383, "Groudon"],
  bk: [395, "Empoleon"],
};
const roster = structuredClone(defaults);
const storageKey = "isla-equipos";
export function primaryType(kind, side) {
  return types[roster[side + kind][0]]?.[0] ?? 1;
}
export function label(type, c) {
  if (!c && rivalTeam) return label(type, "w") + " / " + label(type, "b");
  if (rivalTeam?.[c + type]) return catalog[rivalTeam[c + type].id];
  if (models[type]) return names[type];
  return c ? roster[c + type][1] : label(type, "w") + " / " + label(type, "b");
}
async function load(type, file, id) {
  const asset = await loader.parseAsync(await file.arrayBuffer(), "");
  if (id === 25) asset.scene.rotation.x = -Math.PI / 2;
  asset.scene.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(asset.scene, true),
    size = bounds.getSize(new T.Vector3());
  if (bounds.isEmpty() || !size.y) throw Error("Modelo vacío");
  const group = new T.Group();
  group.add(asset.scene);
  const center = bounds.getCenter(new T.Vector3());
  asset.scene.position.sub(center.setY(bounds.min.y));

  group.scale.setScalar(
    Math.min(
      (type.endsWith("p") ? 0.64 : 1.04) / Math.max(size.x, size.z),
      (type.endsWith("p") ? 0.72 : 1.42) / size.y,
    ),
  );
  const preset = defaults[type]?.[0] === id && !!id;
  group.rotation.y =
    Math.PI +
    (preset
      ? {
          wn: 0.62,
          bn: -0.76,
          wq: 0.4,
          bq: -0.42,
          wk: 0.32,
          bk: -0.22,
          wp: 0.28,
          bp: -0.22,
        }[type] || 0
      : 0);
  if (roster[type]) {
    if (preset)
      group.scale.multiplyScalar(
        {
          wp: 1.28,
          bp: 1.18,
          bn: 1.86,
          wk: 1.52,
          wn: 1.16,
          wq: 1.54,
          bq: 1.48,
          bk: 1.19,
          bb: 1.13,
        }[type] || 1,
      );
    const offset = !preset
      ? 0
      : { bn: 0.46, bq: 0.22, wq: 0.13, wk: 0.13, wp: 0.07 }[type] || 0;
    group.position.set(
      Math.sin(group.rotation.y - Math.PI) * offset,
      0,
      Math.cos(group.rotation.y - Math.PI) * offset,
    );
    group.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      m.metalness = 0;
      m.roughness = 0.62;
      if (m.isMeshStandardMaterial) {
        m.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
          float edge=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          outgoingLight += edge*mix(vec3(.09,.16,.28),vec3(.76,.64,.34),smoothstep(-.4,.9,normal.y));
          outgoingLight=mix(vec3(dot(outgoingLight,vec3(.21,.72,.07))),outgoingLight,1.13);
          #include <opaque_fragment>`,
          );
        };
      }
      if (m.name.startsWith("Fire")) {
        m.map = null;
        m.color.set(0xff7315);
        m.emissive.set(0xff3902);
      }
    });
  }
  group.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  const result = { group, clips: asset.animations };
  if (id) return result;
  models[type] = result;
  if (!roster[type]) names[type] = file.name.replace(/\.glb$/i, "");
}
export async function restore() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {}
  await Promise.all(
    Object.keys(roster).map(async (key) => {
      let id = +saved[key] || defaults[key][0];
      try {
        models[key] = await fromCatalog(key, id);
      } catch {
        id = defaults[key][0];
        models[key] = await fromCatalog(key, id);
      }
      roster[key] = [id, catalog[id]];
    }),
  );
  await Promise.all(
    Object.keys(names).map(async (type) => {
      try {
        const file = await get("aether-" + type);
        if (file) await load(type, file);
      } catch (err) {
        console.warn(err);
      }
    }),
  );
}
export function attach(actor, type, c) {
  const opponent = rivalTeam?.[c + type];
  const { group, clips } = opponent || models[type] || models[c + type],
    body = new T.Group();
  body.add(clone(group));
  actor.children[0].visible = false;
  actor.add(body);
  const joints = [];
  const key = Object.keys(defaults).find(
    (k) => defaults[k][0] === (opponent?.id ?? roster[c + type][0]),
  );
  const nativeIdle = clips.find((c) =>
    /battlewait|defaultwait|battle_idle|^idle$/i.test(c.name),
  );
  const procedural = (opponent || !models[type]) && !nativeIdle;
  if (procedural) {
    body.updateMatrixWorld(true);
    body.traverse((bone) => {
      if (!bone.isBone) return;
      const name = bone.name.split("_")[0];
      let axis,
        base = 0,
        amplitude;
      if (name === "Head") {
        axis = new T.Vector3(1, 0, 0);
        base = 0.095;
        amplitude = 0.064;
      } else if (name === "Tail1") {
        axis = new T.Vector3(0, 1, 0);
        amplitude = 0.16;
      } else if (
        /^[LR]Arm$/.test(name) &&
        ["wp", "bp", "bb", "bq", "wb"].includes(key)
      ) {
        axis = new T.Vector3(
          0,
          0,
          Math.sign(bone.getWorldPosition(new T.Vector3()).x),
        );
        base = key === "bq" ? 0.25 : key === "wb" ? -0.15 : -0.66;
        amplitude = key === "bq" ? 0.4 : 0.13;
      } else return;
      axis.applyQuaternion(
        bone.getWorldQuaternion(new T.Quaternion()).invert(),
      );
      const rest = bone.quaternion.clone();
      joints.push((phase, state) => {
        bone.quaternion.copy(rest);
        bone.rotateOnAxis(
          axis,
          base * (state === "attack" ? -0.45 : 1) + amplitude * Math.sin(phase),
        );
      });
    });
  }
  const mixer = new T.AnimationMixer(body);
  let active,
    phase = Math.random() * 6.28;
  actor.tick = (dt, state) => {
    if (procedural) {
      phase += dt * (state === "idle" ? 2.4 : 10);
      for (const pose of joints) pose(phase, state);
      body.position.y = type === "q" ? 0.16 + 0.066 * Math.sin(phase) : 0;
      body.position.y +=
        state === "idle"
          ? 0.012 * (1 + Math.sin(phase))
          : 0.078 * Math.abs(Math.sin(phase));
      body.rotation.z =
        state === "walk" ? 0.1 * Math.sin(phase) : 0.018 * Math.sin(phase);
      body.rotation.x = state === "attack" ? 0.24 * Math.sin(phase) : 0;
      return;
    }
    const idle =
      nativeIdle || clips.find((c) => /idle|stand|wait/i.test(c)) || clips[0];
    const clip =
      state === "idle"
        ? idle
        : clips.find((c) =>
            (state === "attack" ? /attack|strike|bite/i : /walk|run|fly/i).test(
              c.name,
            ),
          ) || idle;
    if (!clip) return;
    const next = mixer.clipAction(clip);
    if (next !== active) {
      active?.fadeOut(0.15);
      next.reset().fadeIn(0.15).play();
      active = next;
    }
    mixer.update(dt);
  };
}
export function editor(container, refresh) {
  Array.from("pnbrqk").forEach((type, index) => {
    const row = container.querySelectorAll("p")[index],
      input = document.createElement("input");
    input.type = "file";
    input.accept = ".glb";
    const button = document.createElement("button");
    button.textContent = models[type] ? "Restaurar original" : "Cargar GLB";
    row.append(button);
    button.onclick = async () => {
      if (!models[type]) return input.click();
      await del("aether-" + type);
      delete models[type];
      names[type] = original[type];
      refresh();
    };
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        await load(type, file);
      } catch {
        button.textContent = "GLB no válido · Reintentar";
        return;
      }
      try {
        await set("aether-" + type, file);
      } catch {
        alert("El modelo solo estará disponible en esta sesión.");
      }
      refresh();
    };
  });
}
async function fromCatalog(key, id) {
  if (!catalog[id]) throw Error("Especie no disponible");
  const response = await fetch(
    import.meta.env.BASE_URL + "pokemon/" + id + ".glb",
  );
  if (!response.ok) throw Error("Modelo no disponible");
  return load(key, response, id);
}
function release(obj) {
  obj.traverse((o) => {
    o.skeleton?.dispose();
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const value of Object.values(o.material))
      if (value?.isTexture) value.dispose();
    o.material.dispose();
  });
}
let viewer;
export function teams(dialog, roles, apply) {
  const root = dialog.querySelector("article"),
    find = (s) => root.querySelector(s);
  const draft = Object.fromEntries(
    Object.entries(roster).map(([k, [id]]) => [k, id]),
  );
  let side = "w",
    role = "p",
    version = 0,
    shown = null,
    frame;
  const symbols = { p: "♟", r: "♜", n: "♞", b: "♝", q: "♛", k: "♚" };
  root.innerHTML = `<h2>Mis equipos</h2><label class="trainer">Mi entrenador<input id="trainer" type="text" maxlength="16" placeholder="Kael" autocomplete="off"></label><div class="tabs"><button data-side="w">Kael · Fuego</button><button data-side="b">Lyra · Hielo</button></div>
 <div class="builder"><div class="slots"></div><div class="picker"><div class="stage"><output></output></div><select aria-label="Tipo de Pokémon" id="typeFilter">${typeNames.map((name, id) => `<option value="${id}">${name}</option>`).join("")}</select><input type="search" placeholder="Buscar por nombre o número" aria-label="Buscar Pokémon"><div class="results"></div></div></div>
 <div class="actions"><button id="original">Restablecer equipo</button><button id="save">Guardar equipos</button></div><div role="alert"></div>`;
  const trainer = find("#trainer");
  trainer.value = trainerName();
  trainer.oninput = () =>
    (find("[data-side=w]").textContent =
      (trainer.value.trim() || "Kael") + " · Fuego");
  trainer.oninput();
  dialog.classList.add("teams");
  dialog.showModal();
  viewer ??= new T.WebGLRenderer({ antialias: true, alpha: true });
  viewer.setSize(420, 260, false);
  find(".stage").prepend(viewer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 420 / 260, 0.01, 50);
  const light = new T.DirectionalLight(0xfff2d8, 2.1);
  light.position.set(3, 5, 4);
  scene.add(light, new T.HemisphereLight(0xffffff, 0xffeddb, 2));
  function clear() {
    cancelAnimationFrame(frame);
    if (shown) {
      scene.remove(shown);
      release(shown);
      shown = null;
    }
    viewer.clear();
  }
  dialog.addEventListener(
    "close",
    () => {
      version++;
      clear();
      dialog.classList.remove("teams");
    },
    { once: true },
  );
  async function preview() {
    const token = ++version,
      key = side + role,
      id = draft[key];
    clear();
    find("output").textContent = "Cargando…";
    try {
      const { group } = await fromCatalog(key, id);
      if (token !== version) {
        release(group);
        return;
      }
      shown = group;
      scene.add(group);
      group.rotation.y = 0;
      group.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(group, true),
        center = bounds.getCenter(new T.Vector3());
      group.position.sub(center);
      const size = bounds.getSize(new T.Vector3());
      const r = Math.max(size.y * 1.35, Math.hypot(size.x, size.z) * 0.92);
      camera.position.set(0, 0.26 * r, 1.58 * r);
      camera.lookAt(0, 0, 0);
      find("output").textContent =
        catalog[id] + " · " + types[id].map((i) => typeNames[i]).join(" / ");
      function draw(ms) {
        group.rotation.y = 0.62 * Math.sin(ms * 0.00085);
        viewer.render(scene, camera);
        frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    } catch {
      if (token === version)
        find("output").textContent = "Modelo no disponible";
    }
  }
  const search = find("input[type=search]"),
    typeFilter = find("#typeFilter");
  typeFilter.onchange = filter;
  const entries = Object.entries(catalog);
  function filter() {
    const q = search.value.trim().toLowerCase().replace(/^#/, "");
    const matches = entries.filter(
      ([n, name]) =>
        (!+typeFilter.value || types[n].includes(+typeFilter.value)) &&
        (name.toLowerCase().includes(q) || n.startsWith(q)),
    );
    const list = find(".results");
    list.innerHTML =
      matches
        .map(
          ([n, name]) =>
            `<button data-id="${n}" aria-pressed="${draft[side + role] == n}"><b>#${n}</b> ${name}</button>`,
        )
        .join("") || "Sin resultados";
    list.scrollTop = 0;
  }
  function show() {
    root
      .querySelectorAll("[data-side]")
      .forEach((btn) =>
        btn.setAttribute("aria-pressed", btn.dataset.side === side),
      );
    find(".slots").innerHTML = Object.entries(symbols)
      .map(
        ([k, s]) =>
          `<button data-role="${k}" aria-pressed="${role === k}"><b>${s}</b><div>${roles[k]}<strong>${catalog[draft[side + k]]}</strong></div></button>`,
      )
      .join("");
    filter();
    preview();
  }
  search.oninput = filter;
  find(".slots").onclick = (e) => {
    const btn = e.target.closest("button");
    if (btn) {
      role = btn.dataset.role;
      search.value = "";
      show();
    }
  };
  find(".tabs").onclick = (e) => {
    if (e.target.dataset.side) {
      side = e.target.dataset.side;
      search.value = "";
      show();
    }
  };
  find(".results").onclick = (e) => {
    const btn = e.target.closest("button");
    if (btn) {
      draft[side + role] = +btn.dataset.id;
      show();
    }
  };
  find("#original").onclick = () => {
    for (const k in symbols) draft[side + k] = defaults[side + k][0];
    show();
  };
  find("#save").onclick = async () => {
    const changed = Object.keys(draft).filter(
      (k) => roster[k][0] !== draft[k] || models[k[1]],
    );
    const loaded = {};
    root.inert = true;
    dialog.querySelector("#close").disabled = true;
    const lock = (e) => e.preventDefault();
    dialog.addEventListener("cancel", lock);
    let current;
    try {
      for (const k of changed) {
        current = draft[k];
        find("#save").textContent = "Cargando " + catalog[current];
        loaded[k] = await fromCatalog(k, current);
      }
      localStorage.setItem(storageKey, JSON.stringify(draft));
      saveTrainer(trainer.value);
      for (const k of changed) {
        release(models[k].group);
        models[k] = loaded[k];
        roster[k] = [draft[k], catalog[draft[k]]];
        if (models[k[1]]) {
          delete models[k[1]];
          names[k[1]] = original[k[1]];
          del("aether-" + k[1]).catch(console.warn);
        }
      }
      dialog.close();
      apply();
    } catch (err) {
      console.warn(err);
      for (const m of Object.values(loaded)) release(m.group);
      find("[role=alert]").textContent =
        "No se pudo guardar " + catalog[current] + ". Prueba otra especie.";
    } finally {
      root.inert = false;
      dialog.querySelector("#close").disabled = false;
      dialog.removeEventListener("cancel", lock);
      find("#save").textContent = "Guardar equipos";
    }
  };
  show();
}

// Tournament opponents have their own lineup. Keep the saved teams untouched.
let rivalTeam = null;
export async function setRival(ids) {
  const next = {};
  if (ids) {
    await Promise.all(
      [..."prnbqk"].map(async (type, i) => {
        const key = "b" + type;
        const id = ids[i];
        try {
          next[key] = { ...(await fromCatalog(key, id)), id };
        } catch (e) {
          console.warn("Modelo no disponible", id, e);
        }
      }),
    );
  }
  if (rivalTeam)
    for (const model of Object.values(rivalTeam)) release(model.group);
  rivalTeam = ids ? next : null;
}
