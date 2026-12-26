import * as T from "three";
const V = T.Vector3,
  white = new T.Color(0xfffce5);
// Indexed by the primary type IDs in types.json.
export const attacks = [
  null,
  ["Onda pulso", 0xe6bc79, 0xfff6d2],
  ["Golpe cruzado", 0xe92a19, 0xffbe66],
  ["Tajo aéreo", 0x6ba9ff, 0xdafbff],
  ["Bomba lodo", 0x941bbf, 0xee8aff],
  ["Terremoto", 0xb25211, 0xffbd62],
  ["Avalancha", 0x80472a, 0xecc17c],
  ["Tijera X", 0x67a21a, 0xddff37],
  ["Bola sombra", 0x441189, 0xbb6eff],
  ["Lluvia de acero", 0x546685, 0xddefff],
  ["Lanzallamas", 0xff4405, 0xffb015],
  ["Hidrobomba", 0x0074ef, 0x52eeff],
  ["Hoja afilada", 0x0d9738, 0x9cff36],
  ["Rayo", 0xffac00, 0xfff540],
  ["Psicorrayo", 0xef1367, 0xff86d9],
  ["Rayo hielo", 0x279aea, 0xa0ffff],
  ["Pulso dragón", 0x3820ed, 0x4feaff],
  ["Pulso umbrío", 0x2a1036, 0xc75498],
  ["Brillo mágico", 0xff62bf, 0xffebb2],
];
const vertexShader = `
varying vec2 coord;
void main(){
 coord=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
varying vec2 coord;
uniform float time,span,burst,heat,element;
uniform vec3 edge,inner;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 p=vec2(coord.x*(span+1.6)-.8,(coord.y-.5)*1.6);
 float x=clamp(p.x/max(.001,span),0.,1.);
 vec2 q=vec2(p.x*4.-time*32.,p.y*9.);
 float n=noise(q)*.58+noise(q*2.15)*.29+noise(q*4.4)*.13;
 float flame=heat>.5?1.:0.;
 float wobble=sin(p.x*8.-time*42.)*.026+sin(p.x*17.-time*58.)*.018;
 float y=p.y-wobble*x;
 float r=length(vec2(p.x-clamp(p.x,0.,span),y));
 float size=mix(.055,.175,x)+.08*(1.-smoothstep(0.,.45,span));
 float turbulence=(n-.5)*mix(.09,.26,flame);
 float d=(r-turbulence)/size;
 float head=length(p-vec2(span,0.));
 d=min(d,(head-turbulence*.85)/.182);
 float plume=length(vec2(p.x-span,p.y))-(.12+.48*burst);
 d=mix(d,(plume-turbulence)/.16,smoothstep(.0,.24,burst));
 if(element==13. && burst<.18){
   float tick=floor(time*92.);
   float path=100.;
   for(int i=0;i<3;i++){
     float seed=tick+float(i)*23.;
     float h=clamp(p.x,0.,span)*6.;
     float zig=mix(hash(vec2(floor(h),seed)),hash(vec2(floor(h)+1.,seed)),fract(h))-.5;
     float offset=(zig*.46+.10*sin(h*1.6+seed))*sin(x*3.14159);
     float bolt=length(vec2(p.x-clamp(p.x,0.,span),p.y-offset));
     path=min(path,bolt/(i==0?.055:.023));
   }
   d=min(path,head/.145);
 }else if(element==11.){
   d*=.92+.19*sin(p.x*19.-time*95.+p.y*6.);
 }else if(element==16. || element==14. || element==17.){
   float pulse=sin(p.x*10.-time*64.)*.14;
   d=min(d,length(vec2(p.x-clamp(p.x,0.,span),abs(y)-abs(pulse)))/.05);
 }
 float alpha=1.-smoothstep(.88,1.08,d);
 vec3 outside=edge;
 vec3 mid=inner;
 vec3 core=mix(vec3(1.),inner,.28);
 vec3 c=mix(core,mid,smoothstep(.12,.52,d));
 c=mix(c,outside,smoothstep(.5,.91,d));
 float halo=.35*exp(-abs(d)*1.5);
 float a=max(alpha,halo)*(1.-smoothstep(.03,.46,burst));
 if(a<.003)discard;
 gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`;
export function effects(scene, texture) {
  const group = new T.Group();
  scene.add(group);
  const uniforms = Object.fromEntries(
    ["time", "span", "burst", "heat", "element", "edge", "inner"].map((k) => [
      k,
      { value: 0 },
    ]),
  );
  uniforms.edge.value = new T.Color();
  uniforms.inner.value = new T.Color();
  const stream = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
    }),
  );
  const aura = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  const bits = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    112,
  );
  const crystals = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({
      flatShading: true,
      roughness: 0.2,
      metalness: 0.18,
      color: 0x78edff,
      emissive: 0x124585,
    }),
    18,
  );
  bits.frustumCulled = crystals.frustumCulled = false;
  const geometries = {
    ring: new T.TorusGeometry(1, 0.093, 6, 36),
    orb: new T.SphereGeometry(1, 12, 8),
    stone: new T.DodecahedronGeometry(1),
    blade: new T.OctahedronGeometry(1),
    arc: new T.TorusGeometry(1, 0.09, 6, 24, Math.PI * 0.82),
  };
  const shapes = [
    "",
    "ring",
    "arc",
    "arc",
    "orb",
    "stone",
    "stone",
    "blade",
    "orb",
    "blade",
    "",
    "orb",
    "blade",
    "",
    "ring",
    "",
    "ring",
    "ring",
    "blade",
  ];
  const shots = new T.InstancedMesh(
    geometries.orb,
    new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.18 }),
    18,
  );
  shots.frustumCulled = false;
  group.add(shots);
  const marker = new T.Object3D();
  const wave = new T.Mesh(
    new T.RingGeometry(0.94, 1, 80),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  wave.rotation.x = -Math.PI / 2;
  group.add(stream, aura, crystals, bits, wave);
  const basis = new T.Matrix4(),
    side = new V(),
    up = new V(),
    normal = new V(),
    axis = new V();
  return {
    group,
    draw(source, tip, u, hit, element, direction, camera) {
      group.visible = hit < 1 && u > 0.075;
      if (!group.visible) return;
      const fire = element === 10;
      const [, edge, inner] = attacks[element];
      uniforms.element.value = element;
      uniforms.edge.value.set(edge);
      uniforms.inner.value.set(inner);
      const charge = T.MathUtils.smoothstep(u, 0.075, 0.248);
      axis.subVectors(tip, source);
      const span = axis.length();
      if (span < 0.001) axis.copy(direction);
      else axis.normalize();
      side.subVectors(camera.position, tip).normalize();
      up.crossVectors(side, axis).normalize();
      normal.crossVectors(axis, up);
      stream.quaternion.setFromRotationMatrix(
        basis.makeBasis(axis, up, normal),
      );
      stream.position.lerpVectors(source, tip, 0.5);
      stream.scale.set(span + 1.6 * charge, 1.6 * charge, 1);
      uniforms.time.value = u;
      uniforms.span.value = span;
      uniforms.heat.value = +fire;
      uniforms.burst.value = hit;
      const shape = shapes[element];
      stream.visible =
        hit < 0.46 &&
        (hit > 0 ||
          span < 0.01 ||
          [10, 11, 13, 14, 15, 16, 17].includes(element));
      shots.visible = !!shape;
      if (shape) {
        shots.geometry = geometries[shape];
        shots.material.color.set(inner);
        shots.material.emissive.set(edge).multiplyScalar(0.45);
        shots.count = shape === "ring" ? 6 : shape === "arc" ? 4 : 18;
        for (let i = 0; i < shots.count; i++) {
          const a = i * 2.4 + u * 18;
          const f = (i / shots.count + u * 5) % 1;
          const orbit = shape === "ring" ? 0 : 0.09 + 0.16 * f;
          marker.position.copy(tip);
          if (hit) {
            const r = Math.sqrt(hit) * (0.45 + (i % 6) * 0.21);
            marker.position.x += Math.cos(a) * r;
            marker.position.z += Math.sin(a) * r;
            marker.position.y += hit * (i % 7) * 0.54 - hit * hit * 2.7;
          } else {
            marker.position
              .lerp(source, f)
              .addScaledVector(up, Math.sin(a) * orbit)
              .addScaledVector(normal, Math.cos(a) * orbit);
            if (element === 5) marker.position.y *= 0.16;
          }
          marker.quaternion.copy(stream.quaternion);
          const size =
            charge * (1 - hit) * (0.68 + 0.32 * Math.sin(i * 17 + 2));
          if (shape === "ring") {
            marker.rotateY(Math.PI / 2);
            marker.scale.setScalar(size * (0.16 + 0.2 * f + hit));
          } else if (shape === "arc") {
            marker.rotateZ(i % 2 ? -1.35 : 1.75);
            marker.rotateX(i % 2 ? 0.68 : -0.68);
            marker.scale.setScalar(size * (element === 3 ? 0.48 : 0.31));
          } else if (shape === "blade") {
            marker.rotateX(a);
            marker.rotateZ(element === 12 ? a : 0.2);
            marker.scale.set(0.215 * size, 0.076 * size, 0.021 * size);
          } else {
            marker.rotateX(a);
            marker.rotateY(a);
            marker.scale.setScalar(
              size * (element === 11 ? 0.063 : element === 6 ? 0.19 : 0.134),
            );
          }
          marker.updateMatrix();
          shots.setMatrixAt(i, marker.matrix);
        }
        shots.instanceMatrix.needsUpdate = true;
      }
      aura.position.copy(tip);
      aura.material.color.set(edge);
      aura.material.opacity = 0.68 * (1 - hit);
      aura.scale.setScalar(charge * (1.28 + hit * 2));
      wave.visible = hit > 0;
      wave.position.copy(tip);
      wave.position.y = 0.024;
      wave.material.color.set(inner);
      wave.material.opacity = (1 - hit) ** 2;
      wave.scale.setScalar(Math.sqrt(hit) * 1.54);
      crystals.visible = element === 15;
      if (crystals.visible) {
        for (let i = 0; i < crystals.count; i++) {
          const a = i * 2.4,
            f = (u * 8 + i * 0.147) % 1;
          marker.position.copy(tip);
          if (hit) {
            const r = (0.27 + (i % 4) * 0.09) * Math.min(1, hit * 4);
            marker.position.add(
              new V(Math.cos(a) * r, -tip.y, Math.sin(a) * r),
            );
            marker.rotation.set(Math.sin(a) * 0.58, 0, -Math.cos(a) * 0.58);
          } else {
            marker.position
              .lerp(source, f)
              .addScaledVector(up, Math.sin(a + u * 24) * 0.155)
              .addScaledVector(normal, Math.cos(a + u * 24) * 0.19);
            marker.quaternion.setFromUnitVectors(new V(0, 1, 0), axis);
          }
          const r = hit
            ? 0.125 * Math.sin(Math.PI * Math.sqrt(hit))
            : 0.046 * charge * (1 - f * 0.7);
          marker.scale.set(r, r * (hit ? 4 + (i % 4) : 2.1 + (i % 3)), r);
          marker.updateMatrix();
          crystals.setMatrixAt(i, marker.matrix);
        }
        crystals.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < bits.count; i++) {
        const f = (i * 0.75487766 + u * (4 + (i % 7) * 0.32)) % 1,
          a = i * 2.4 + u * 5 + Math.sin(i * 18.6);
        const r = hit
          ? Math.sqrt(hit) * (0.41 + (i % 13) * 0.14)
          : (0.07 + f * 0.23) * charge;
        marker.position.copy(tip);
        if (hit) {
          marker.position.x += Math.cos(a) * r;
          marker.position.z += Math.sin(a) * r;
          marker.position.y += hit * (i % 11) * 0.46 - hit * hit * 3.1;
        } else {
          marker.position.lerp(source, f);
          marker.position.addScaledVector(
            up,
            Math.sin(a) * r + (fire ? f * f * 0.26 : 0),
          );
          marker.position.addScaledVector(normal, Math.cos(a) * r);
        }
        const w =
          (0.005 + (i % 4) * 0.0028) *
          charge *
          (1 - hit) *
          (hit ? 1.4 : 1 - f * 0.66);
        marker.rotation.set(i + u * 5, a, 6 * u);
        marker.scale.set(w, w * (fire ? 2.6 : 1.55), w);
        marker.updateMatrix();
        bits.setMatrixAt(i, marker.matrix);
        bits.setColorAt(
          i,
          i % 4 === 0
            ? white
            : i % 2
              ? uniforms.edge.value
              : uniforms.inner.value,
        );
      }
      bits.instanceColor.needsUpdate = bits.instanceMatrix.needsUpdate = true;
    },
  };
}
const mixers = new WeakMap();
function mixer(ctx) {
  if (mixers.has(ctx)) return mixers.get(ctx);
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -16;
  master.ratio.value = 5;
  master.connect(ctx.destination);
  const tail = ctx.createConvolver(),
    wet = ctx.createGain();
  wet.gain.value = 0.18;
  const response = ctx.createBuffer(
    2,
    Math.floor(ctx.sampleRate * 1.35),
    ctx.sampleRate,
  );
  for (let channel = 0; channel < 2; channel++) {
    const data = response.getChannelData(channel);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.8);
  }
  tail.buffer = response;
  tail.connect(wet).connect(master);
  const value = { master, tail };
  mixers.set(ctx, value);
  return value;
}
export function cue(ctx, kind, fire, speed, element) {
  if (!ctx) return;
  const at = ctx.currentTime,
    rate = Math.sqrt(speed);
  const bus = ctx.createGain();
  bus.gain.value = 0.45;
  const { master, tail } = mixer(ctx);
  const pan = ctx.createStereoPanner();
  bus.connect(pan);
  pan.connect(master);
  pan.connect(tail);
  const start =
    kind === "charge" || kind === "launch"
      ? -0.48
      : kind === "impact"
        ? 0.44
        : 0;
  pan.pan.setValueAtTime(start, at);
  pan.pan.linearRampToValueAtTime(
    kind === "launch" ? 0.48 : 0,
    at + 0.89 / rate,
  );
  function sweep(hz, end, len, amp, delay = 0, shape = "sine") {
    const t = at + delay / rate,
      d = len / rate;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(amp, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
    gain.connect(bus);
    let node;
    if (shape === "noise") {
      node = ctx.createBufferSource();
      node.buffer = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * d),
        ctx.sampleRate,
      );
      const samples = node.buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(hz, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + d);
      node.connect(filter).connect(gain);
    } else {
      node = ctx.createOscillator();
      node.type = shape;
      node.frequency.setValueAtTime(hz, t);
      node.frequency.exponentialRampToValueAtTime(end, t + d);
      node.connect(gain);
    }
    node.start(t);
    node.stop(t + d);
  }
  if (element === 13 && kind === "launch") {
    for (let i = 0; i < 16; i++) {
      sweep(3600 + (i % 4) * 390, 270, 0.08, 0.28, 0.055 * i, "sawtooth");
      sweep(6200, 460, 0.1, 0.38, 0.055 * i, "noise");
    }
    return;
  }
  if (kind === "step" || kind === "leap") {
    sweep(220, 65, 0.19, 0.28);
    sweep(
      230,
      kind === "leap" ? 2700 : 1200,
      kind === "leap" ? 0.75 : 0.45,
      0.48,
      0.04,
      "noise",
    );
    if (kind === "leap") sweep(240, 670, 0.63, 0.1, 0.04);
  } else if (kind === "charge") {
    sweep(77, 138, 1.3, 0.24);
    if (!fire)
      for (let i = 0; i < 5; i++)
        sweep(690 * 1.189 ** i, 698 * 1.189 ** i, 0.7, 0.13, 0.14 * i);

    sweep(125, fire ? 540 : 940, 1.15, 0.25, 0, "triangle");
    sweep(270, 2900, 1.2, 0.37, 0, "noise");
  } else if (kind === "launch") {
    if (fire) {
      sweep(360, 120, 1.04, 0.89, 0, "noise");
      for (let j = 0; j < 20; j++)
        sweep(3000 + j * 90, 560, 0.12, 0.19, 0.041 * j, "noise");
    } else {
      for (let j = 0; j < 6; j++)
        sweep(2100 + j * 143, 670 + j * 31, 0.56, 0.091, 0.077 * j);
    }
    sweep(3400, 170, 0.8, 0.86, 0, "noise");
    sweep(fire ? 430 : 1060, 85, 0.64, 0.34, 0, "triangle");
  } else if (kind === "impact") {
    sweep(82, 30, 1.7, 0.58, 0.055);
    sweep(5600, 430, 0.18, 0.81, 0, "noise");
    sweep(fire ? 290 : 3400, fire ? 70 : 1800, 1.45, 0.64, 0.09, "noise");
    sweep(160, 28, 1.3, 0.96);
    sweep(fire ? 950 : 4800, 80, 1.12, 0.95, 0, "noise");
    for (let i = 0; i < 7; i++)
      sweep(
        fire ? 230 + i * 23 : 1300 + i * 213,
        fire ? 55 : 900 + i * 163,
        0.43,
        0.12,
        i * 0.058,
        fire ? "noise" : "sine",
      );
  } else if (kind === "land") {
    sweep(170, 54, 0.24, 0.31);
    sweep(680, 140, 0.19, 0.31, 0, "noise");
  } else if (kind === "promotion") {
    sweep(250, 980, 0.92, 0.16, 0, "triangle");
    for (const [i, n] of [523.25, 659.25, 784, 1046.5, 1568].entries()) {
      sweep(n, n, 0.88, 0.17, 0.59 + i * 0.13);
      sweep(n * 2, n * 2, 0.48, 0.052, 0.59 + i * 0.13);
    }
  } else if (kind === "check") {
    for (let i = 0; i < 3; i++)
      sweep([440, 554, 660][i], [440, 554, 660][i], 0.65, 0.24, 0.09 * i);
  }
}

export function checkWarning(scene, alert) {
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  const rings = [0, 1, 2].map(() => {
    const mesh = new T.Mesh(
      new T.RingGeometry(0.87, 1, 64),
      new T.MeshBasicMaterial({
        color: 0xff3218,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    group.add(mesh);
    return mesh;
  });
  const lamp = new T.PointLight(0xff2b11, 1, 2.3);
  lamp.position.y = 0.66;
  group.add(lamp);
  let start = 0;
  return {
    set(square, position, time) {
      group.visible = !!square;
      alert.hidden = !square;
      if (!square) return;
      alert.textContent = "¡Jaque! · " + square.toUpperCase();
      group.position.copy(position);
      start = time;
    },
    draw(time) {
      if (!group.visible) return;
      const elapsed = time - start;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 6);
      lamp.intensity = (elapsed < 1.6 ? 1.9 : 0.6) * (0.25 + pulse);
      rings.forEach((m, i) => {
        const t = (elapsed * 0.88 + i * 0.5) % 1;
        m.position.y = 0.035;
        m.scale.setScalar(i ? 0.39 + t * 0.4 : 0.46);
        m.material.opacity = i
          ? (1 - t) * (elapsed < 1.6 ? 0.9 : 0.34)
          : 0.6 + 0.35 * pulse;
      });
    },
  };
}
