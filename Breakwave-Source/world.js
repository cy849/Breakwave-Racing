const T = THREE,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(60, 1, 0.25, 1700),
  renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
document.body.prepend(renderer.domElement);
const V = T.Vector3,
  PI = Math.PI,
  tau = 2 * PI,
  { sin, cos, abs, hypot, min, max } = Math;
let seed = 24;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
scene.fog = new T.FogExp2(0xb6edff, 0.0036);
scene.add(new T.HemisphereLight(0xfffaff, 0xffe1de, 1.75));
const sun = new T.DirectionalLight(0xfff9df, 2.13);
sun.position.set(-180, 260, 100);
scene.add(sun);
const sky = new T.Mesh(
  new T.SphereGeometry(1250, 32, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;void main(){float h=max(normalize(v).y,0.);vec3 c=mix(vec3(.77,.95,1.),vec3(.09,.66,.99),smoothstep(-.06,.29,h));gl_FragColor=vec4(mix(c,vec3(.035,.28,.87),smoothstep(.21,.77,h)),1.);}`,
  }),
);
sky.renderOrder = -5;
scene.add(sky);
const root = new T.Group(),
  cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 1),
  cache = {},
  blocks = [];
function mesh(g, c, x, y, z, w = 1, h = 1, d = 1, parent = root) {
  const m = new T.Mesh(
    g,
    c.isMaterial
      ? c
      : (cache[c] ?? (cache[c] = new T.MeshLambertMaterial({ color: c }))),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
function box(x, y, z, w, h, d, c, r = 0) {
  let m = mesh(cube, c, x, y, z, w, h, d);
  m.rotation.y = r;
  return m;
}
function pole(x, y, z, a, b, h, c, n = 10) {
  return mesh(new T.CylinderGeometry(a, b, h, n), c, x, y, z);
}
function blob(x, y, z, w, h, d, c) {
  return mesh(ball, c, x, y, z, w, h, d);
}
function set(obj, x, z, r = 0, y = 0) {
  obj.position.set(x, y, z);
  obj.rotation.y = r;
  root.add(obj);
}
function canvasMap(w, h, draw) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  draw(a.getContext("2d"));
  let t = new T.CanvasTexture(a);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function floor(w, d, y, mat) {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), mat);
  m.rotation.x = -PI / 2;
  m.position.y = y;
  scene.add(m);
  return m;
}
const sea = floor(
  2600,
  2600,
  -1.3,
  new T.MeshBasicMaterial({ color: 0x15cbd9 }),
);
for (let i = 0; i < 1800; i++)
  box(
    rand() * 1300 - 650,
    -1.26,
    rand() * 1300 - 650,
    1 + rand() * 10,
    0.01,
    0.1 + rand() * 0.65,
    i % 3 ? 0x51e2df : 0xf0ffff,
  );
const white = 0xfffdf3,
  red = 0xff394d,
  blue = 0x0086dc,
  navy = 0x14355e,
  yellow = 0xffb311;
for (let i = 0; i < 56; i++) {
  let r = i * 2.4,
    x = cos(r) * (465 + rand() * 190),
    z = sin(r) * (465 + rand() * 190),
    h = 35 + rand() * 115;
  blob(x, -16, z, 60 + rand() * 90, h, 85, i % 2 ? 0x56a7b4 : 0x6499c4);
  if (h > 120) blob(x, h * 0.63, z, 43, h * 0.27, 38, 0xdffcff);
}
// Clouds follow the camera, beyond the island fog.
const cloudMat = new T.MeshBasicMaterial({ color: 0xffffff, fog: false });
for (let i = 0; i < 26; i++) {
  let r = rand() * tau,
    h = 45 + rand() * 220;
  for (let j = -4; j <= 4; j++) {
    let m = mesh(
      ball,
      cloudMat,
      670 * cos(r) - sin(r) * j * 24,
      h,
      670 * sin(r) + cos(r) * j * 24,
      36,
      (5 - abs(j)) * (4 + rand() * 9),
      35,
      sky,
    );
    m.rotation.y = -r;
  }
}
function roundPath(a, b) {
  let arr = [];
  for (let i = 0; i < 4; i++) {
    let angle = (i * PI) / 2;
    for (let j = 0; j <= 24; j++) {
      let t = angle + (j * PI) / 48;
      arr.push([
        (a - b) * Math.sign(cos(angle + 0.7)) + b * cos(t),
        (a - b) * Math.sign(sin(angle + 0.7)) + b * sin(t),
      ]);
    }
  }
  return arr;
}
const loop = roundPath(260, 100),
  inner = roundPath(129, 65),
  roads = [
    loop.concat([loop[0]]),
    inner.concat([inner[0]]),
    [
      [-260, 0],
      [260, 0],
    ],
    [
      [0, -260],
      [0, 260],
    ],
    [
      [-129, 64],
      [-40, 155],
      [40, 155],
      [129, 64],
    ],
    [
      [-129, -64],
      [-40, -155],
      [40, -155],
      [129, -64],
    ],
  ];
function island(a, b, y, c) {
  let s = new T.Shape(roundPath(a, b).map(([x, z]) => new T.Vector2(x, -z)));
  let m = mesh(new T.ShapeGeometry(s), c, 0, y, 0);
  m.rotation.x = -PI / 2;
}
island(289, 129, -0.36, 0xffde92);
island(278, 118, -0.18, 0x74d766);
island(276, 116, -0.09, 0xf4d3ac);
island(246, 86, -0.06, 0x81d859);
const edges = [];
roads.forEach((p, index) => {
  for (let i = 1; i < p.length; i++) {
    let [x, z] = p[i - 1],
      [a, b] = p[i],
      l = hypot(a - x, b - z);
    edges.push({ x, z, u: (a - x) / l, v: (b - z) / l, l, index });
  }
});
function nearest(x, z, outer = false) {
  let d = Infinity,
    res;
  for (let e of edges) {
    if (outer && e.index) break;
    let t = max(0, min(e.l, (x - e.x) * e.u + (z - e.z) * e.v)),
      a = e.x + t * e.u,
      b = e.z + t * e.v,
      k = (x - a) ** 2 + (z - b) ** 2;
    if (k < d) {
      d = k;
      res = { x: a, z: b, e };
    }
  }
  res.d = Math.sqrt(d);
  return res;
}
const asphalt = canvasMap(512, 512, (c) => {
  c.fillStyle = "#556074";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 130000; i++) {
    c.fillStyle = rand() > 0.5 ? "#ffffff14" : "#040e2522";
    c.fillRect(rand() * 512, rand() * 512, 1 + rand(), 1.1);
  }
});
asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping;
const roadMat = new T.MeshLambertMaterial({ map: asphalt });
for (let { x, z, u, v, l, index } of edges) {
  const r = Math.atan2(u, v),
    width = index ? 8 : 11;
  function strip(t, off, w, len, y, c, h = 0.022) {
    return box(x + u * t + v * off, y, z + v * t - u * off, w, h, len, c, r);
  }
  let g = new T.PlaneGeometry(width * 2, l + 1.25);
  g.rotateX(-PI / 2);
  let uv = g.attributes.uv;
  for (let j = 0; j < uv.count; j++)
    uv.setXY(j, (uv.getX(j) * width) / 6, (uv.getY(j) * (l + 1.25)) / 12);
  let m = mesh(g, roadMat, x + (u * l) / 2, index * 0.002, z + (v * l) / 2);
  m.rotation.y = r;
  for (let s of [-1, 1]) {
    strip(l / 2, s * (width - 0.86), 0.19, l + 0.12, 0.02, white);
    for (let j = 0; j < l - 0.05; j += 3)
      strip(
        j + min(l - j, 3) / 2,
        s * (width - 0.27),
        0.57,
        min(l - j, 3) + 0.04,
        0.042,
        j % 6 ? white : red,
        0.065,
      );
    if (!index)
      for (let j = 0; j < l; j += 10)
        strip(j + 1.55, s * 5, 0.19, 3.1, 0.026, white);
    strip(l / 2, s * 0.155, 0.12, l + 0.04, 0.025, 0xffce5b);
  }
  if (!index) {
    strip(l / 2, 15, 0.38, l + 0.22, 0.28, white, 0.65);
    for (let j = 0; j < l; j += 5) {
      strip(j, 15, 0.34, 0.3, 0.93, navy, 1);
      strip(
        j + min(5, l - j) / 2,
        15,
        0.14,
        min(5, l - j) + 0.13,
        1.25,
        white,
        0.14,
      );
    }
  }
}
// Ground shadows are baked into flat shapes for mobile GPUs.
function shade(x, z, w, d) {
  blob(x + 0.7, -0.053, z - 0.55, w, 0.012, d, 0x57b15b);
}
function palm(x, z, h) {
  pole(x, h / 2, z, 0.16, 0.35, h, 0xb26536, 8).rotation.z = -0.085;
  let a = x + h * 0.0425;
  for (let j = 0; j < 10; j++) {
    let r = j * 2.4,
      l = h * (0.42 + rand() * 0.2),
      s = j % 2 ? 0.75 : 0.17;
    const pts = [];
    for (let k = 0; k <= 5; k++) {
      let t = k / 5,
        w = l * 0.15 * sin(PI * t);
      for (let side of [-1, 1])
        pts.push(
          a + cos(r) * l * t + side * w * sin(r),
          h + l * (s * t + 0.29 * sin(PI * t) - 0.34 * t * t),
          z + sin(r) * l * t - side * w * cos(r),
        );
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    let ix = [];
    for (let k = 0; k < 10; k += 2)
      ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    g.setIndex(ix);
    g.computeVertexNormals();
    mesh(g, [0x06975a, 0x5bc639, 0x16ae50, 0x8ed835][j % 4], 0, 0, 0);
  }
  for (let j = -1; j <= 1; j++)
    blob(a + j * 0.27, h - 0.22, z + 0.16, 0.24, 0.34, 0.26, 0xbe762c);
}
for (let i = 0; i < 4; i++)
  for (let j = -148; j <= 148; j += 22) {
    let r = (i * PI) / 2;
    for (let k of [-273, -246]) {
      if (abs(j) < 13 && k === -246) continue;
      let x = k * cos(r) + j * sin(r),
        z = -k * sin(r) + j * cos(r);
      palm(x, z, 7 + rand() * 5);
      if (k === -246) shade(x, z, 2, 1.8);
    }
  }
function hotel(x, z, w, h, d, c) {
  blocks.push([x, z, w / 2 + 1, d / 2 + 1]);
  box(x, h / 2, z, w, h, d, white);
  box(x, h + 0.6, z, w * 0.7, 1.2, d * 0.78, c);
  for (let j = 3; j < h - 1; j += 4) {
    box(x, j, z, w + 0.16, 2.65, d + 0.16, 0x3393be);
    box(x, j - 1.5, z, w + 1.5, 0.4, d + 1.5, c);
  }
  for (let s of [-1, 1])
    for (let q of [-1, 1])
      box(
        x + s * w * 0.43,
        h / 2,
        z + q * d * 0.43,
        w * 0.18,
        h + 0.4,
        d * 0.17,
        white,
      );
}
for (let i = 0; i < 370; i++) {
  let x = rand() * 464 - 232,
    z = rand() * 464 - 232;
  if (
    nearest(x, z).d < 26 ||
    hypot(x + 206, z + 51) < 55 ||
    (abs(x) > 192 && abs(z) > 195)
  )
    continue;
  if (i % 5 === 0 && !blocks.some(([a, b]) => hypot(a - x, b - z) < 36)) {
    hotel(
      x,
      z,
      17 + rand() * 11,
      11 + Math.floor(rand() * 14) * 4,
      18 + rand() * 9,
      [red, white, yellow, blue][i % 4],
    );
    continue;
  }
  let s = 3 + rand() * 6;
  shade(x, z, s, s);
  blob(x, 0, z, s, s * 0.52, s, 0x4fbd48);
  pole(x, s * 0.6, z, 0.36, 0.62, s, 0x955a42);
  blob(
    x,
    s * 1.4,
    z,
    s * 0.73,
    s * 0.96,
    s * 0.71,
    i % 2 ? 0x19aa63 : 0x96d839,
  );
}
set(ferris(), -205, -51, -0.61);
blocks.push([-205, -51, 25, 16]);
set(lighthouse(), -278, -191);
set(lighthouse(), 268, 172);
for (let i = 0; i < 10; i++)
  set(
    balloon([red, yellow, 0x9b5aff, 0x00b4cd][i % 4]),
    i === 0 ? -299 : rand() * 580 - 290,
    i === 0 ? -65 : rand() * 580 - 290,
    0,
    i === 0 ? 41 : 55 + rand() * 70,
  );
for (let i = 0; i < 32; i++) {
  let x = i % 2 ? 335 + rand() * 85 : -315 - rand() * 90,
    z = rand() * 760 - 380;
  box(x, -0.4, z, 11, 1.8, 4, white);
  pole(x, 6, z, 0.1, 0.16, 14, navy);
  let g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 1, 0, 0, 14, 0, 6, 1, 2, -1, 1, 0, -1, 11, 0, -4, 1, -2],
      3,
    ),
  );
  g.computeVertexNormals();
  mesh(g, i % 3 ? white : red, x, 0, z);
}
// Racing pennants, directional chevrons and a checkered start stripe.
for (let z = -145; z < 159; z += 19)
  for (let s of [-1, 1]) {
    if (abs(z) < 12) continue;
    let x = -260 + s * 12;
    pole(x, 3, z, 0.055, 0.08, 6, navy);
    box(x + s * 0.68, 4.35, z, 1.36, 3.32, 0.09, s > 0 ? blue : red);
    for (let j = 0; j < 3; j++)
      box(x + s * 0.68, 4 + j * 0.51, z, 1.36, 0.18, 0.115, white).rotation.z =
        0.32 * s;
  }
for (let i = 0; i < 40; i++)
  for (let j = 0; j < 3; j++)
    box(
      -270.14 + i * 0.52,
      0.047,
      85 + j * 0.52,
      0.52,
      0.015,
      0.52,
      (i + j) % 2 ? white : navy,
    );
for (let i = 0; i < 4; i++)
  for (let j = 1; j < 8; j++) {
    let r = ((i + j / 8) * PI) / 2,
      x = 160 * Math.sign(cos(r)) + 114 * cos(r),
      z = 160 * Math.sign(sin(r)) + 114 * sin(r);
    box(x, 2.1, z, 4.3, 2.7, 0.33, navy, PI / 2 - r);
    for (let s of [-1, 1])
      box(
        x - 0.22 * cos(r),
        2.1 + s * 0.52,
        z - 0.22 * sin(r),
        2.3,
        0.49,
        0.1,
        yellow,
        PI / 2 - r,
      ).rotateZ(s * 0.53);
  }
// Batch static models into spatial cells, keeping frustum culling effective.
function bake() {
  root.updateMatrixWorld();
  const cells = new Map(),
    pt = new V(),
    n = new V(),
    normal = new T.Matrix3();
  root.traverse((m) => {
    if (!m.isMesh || m.material === roadMat) return;
    const key =
      Math.floor(m.matrixWorld.elements[12] / 95) +
      "," +
      Math.floor(m.matrixWorld.elements[14] / 95);
    if (!cells.has(key)) cells.set(key, { p: [], n: [], c: [], ix: [] });
    let o = cells.get(key),
      g = m.geometry,
      base = o.p.length / 3,
      A = g.attributes,
      color = m.material.color || new T.Color("white");
    normal.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < A.position.count; i++) {
      pt.fromBufferAttribute(A.position, i).applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(A.normal, i).applyNormalMatrix(normal);
      o.p.push(pt.x, pt.y, pt.z);
      o.n.push(n.x, n.y, n.z);
      o.c.push(color.r, color.g, color.b);
    }
    if (g.index) for (let k of g.index.array) o.ix.push(k + base);
    else for (let k = 0; k < A.position.count; k++) o.ix.push(base + k);
  });
  let mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  for (let o of cells.values()) {
    let g = new T.BufferGeometry();
    for (let [key, data] of [
      ["position", o.p],
      ["normal", o.n],
      ["color", o.c],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(o.ix);
    scene.add(new T.Mesh(g, mat));
  }
  for (let m of [...root.children]) if (m.material === roadMat) scene.add(m);
  root.clear();
}
bake();
