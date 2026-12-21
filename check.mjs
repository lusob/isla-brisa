import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
p.on("pageerror", console.log);
p.on("console", (m) => console.log(m.text().slice(0, 200)));
await p.goto("http://127.0.0.1:5173/");
await p.waitForTimeout(2000);
await p.screenshot({ path: "/tmp/arena.jpg" });
import draco from "draco3d";
const d = await draco.createEncoderModule({});
const mesh = new d.Mesh(),
  builder = new d.MeshBuilder(),
  encoder = new d.Encoder(),
  out = new d.DracoInt8Array();
builder.AddFacesToMesh(mesh, 1, new Uint32Array([0, 1, 2]));
const id = builder.AddFloatAttributeToMesh(
  mesh,
  d.POSITION,
  3,
  3,
  new Float32Array([-1, 0, 0, 1, 0, 0, 0, 1, 0]),
);
const length = encoder.EncodeMeshToDracoBuffer(mesh, out);
const data = Buffer.alloc(Math.ceil(length / 4) * 4);
for (let i = 0; i < length; i++) data[i] = out.GetValue(i);
const ext = "KHR_draco_mesh_compression";
const desc = JSON.stringify({
  asset: { version: "2.0" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0 }],
  extensionsUsed: [ext],
  extensionsRequired: [ext],
  meshes: [
    {
      primitives: [
        {
          attributes: { POSITION: 0 },
          indices: 1,
          extensions: {
            [ext]: { bufferView: 0, attributes: { POSITION: id } },
          },
        },
      ],
    },
  ],
  buffers: [{ byteLength: length }],
  bufferViews: [{ buffer: 0, byteLength: length }],
  accessors: [
    {
      componentType: 5126,
      count: 3,
      type: "VEC3",
      min: [-1, 0, 0],
      max: [1, 1, 0],
    },
    { componentType: 5123, count: 3, type: "SCALAR" },
  ],
});
const json = Buffer.from(desc.padEnd(Math.ceil(desc.length / 4) * 4));
function uint(...values) {
  const b = Buffer.alloc(4 * values.length);
  values.forEach((v, i) => b.writeUInt32LE(v, 4 * i));
  return b;
}
const glb = Buffer.concat([
  uint(0x46546c67, 2, 28 + json.length + data.length, json.length, 0x4e4f534a),
  json,
  uint(data.length, 0x004e4942),
  data,
]);
await p.click("#book");
let [chooser] = await Promise.all([
  p.waitForEvent("filechooser"),
  p.getByText("Cargar GLB").first().click(),
]);
await chooser.setFiles({
  name: "Prueba.glb",
  mimeType: "model/gltf-binary",
  buffer: glb,
});
await p.getByText("Restaurar original").waitFor({ timeout: 8000 });
await p.reload();
await p.click("#book");
await p.getByText("Restaurar original").click({ timeout: 8000 });
console.log("restored");
await browser.close();
