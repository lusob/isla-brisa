import * as T from "three";
const V = T.Vector3;
const vertexShader = `
varying vec2 coord;
void main(){
 coord=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
varying vec2 coord;
uniform float time,span,burst,heat;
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
 float alpha=1.-smoothstep(.88,1.08,d);
 vec3 outside=mix(vec3(.015,.23,1.),vec3(1.,.04,.002),heat);
 vec3 mid=mix(vec3(.09,.92,1.),vec3(1.,.47,.012),heat);
 vec3 core=mix(vec3(.8,1.,1.),vec3(1.,.99,.54),heat);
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
    ["time", "span", "burst", "heat"].map((k) => [k, { value: 0 }]),
  );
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
    draw(source, tip, u, hit, color, direction, camera) {
      group.visible = hit < 1 && u > 0.075;
      if (!group.visible) return;
      const fire = color === 0xff550e;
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
      stream.visible = hit < 0.46;
      aura.position.copy(tip);
      aura.material.color.set(fire ? 0xff8222 : 0x37adff);
      aura.material.opacity = 0.68 * (1 - hit);
      aura.scale.setScalar(charge * (1.28 + hit * 2));
      wave.visible = hit > 0;
      wave.position.copy(tip);
      wave.position.y = 0.024;
      wave.material.color.set(fire ? 0xffce52 : 0xb8ffff);
      wave.material.opacity = (1 - hit) ** 2;
      wave.scale.setScalar(Math.sqrt(hit) * 1.54);
      crystals.visible = !fire;
      if (!fire) {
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
          new T.Color(
            i % 4 === 0
              ? 0xfffce5
              : fire
                ? i % 2
                  ? 0xff5712
                  : 0xffcc18
                : i % 2
                  ? 0x58e6ff
                  : 0x2787ff,
          ),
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
export function cue(ctx, kind, fire, speed) {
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
  } else if (kind === "check") {
    for (let i = 0; i < 3; i++)
      sweep([440, 554, 660][i], [440, 554, 660][i], 0.65, 0.24, 0.09 * i);
  }
}
