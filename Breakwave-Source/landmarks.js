// Classic script. All geometry is indexed, with position, normal and uv.
const islandLandmarkKit = (() => {
  const tau = Math.PI * 2;
  const ivory = 0xfff6db,
    red = 0xfa4948,
    gold = 0xffb928,
    teal = 0x13738a,
    glass = 0x174866;
  const materials = new Map();
  function mesh(g, geo, color, x, y, z) {
    if (!materials.has(color))
      materials.set(
        color,
        new THREE.MeshStandardMaterial({
          color,
          flatShading: true,
          roughness: 0.78,
        }),
      );
    const m = new THREE.Mesh(geo, materials.get(color));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  function box(g, c, x, y, z, w, h, d) {
    return mesh(g, new THREE.BoxGeometry(w, h, d), c, x, y, z);
  }
  function drum(g, c, x, y, z, top, base, h, n = 16) {
    return mesh(g, new THREE.CylinderGeometry(top, base, h, n), c, x, y, z);
  }
  function rod(g, c, a, b, r, n = 6) {
    const p = new THREE.Vector3(...a),
      q = new THREE.Vector3(...b);
    const d = q.clone().sub(p),
      mid = p.lerp(q, 0.5);
    const m = drum(g, c, mid.x, mid.y, mid.z, r, r, d.length(), n);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  function hoop(g, c, y, z, r, t, n = 48) {
    return mesh(g, new THREE.TorusGeometry(r, t, 6, n), c, 0, y, z);
  }
  return { tau, ivory, red, gold, teal, glass, mesh, box, drum, rod, hoop };
})();

function ferris() {
  const { tau, ivory, red, gold, teal, glass, box, drum, rod, hoop } =
    islandLandmarkKit;
  const g = new THREE.Group();
  g.name = "Sunburst";
  const H = 35,
    R = 29,
    count = 16;
  const at = (i, r, z) => [
    r * Math.sin((i * tau) / count),
    H + r * Math.cos((i * tau) / count),
    z,
  ];
  const colors = [
    red,
    0x16c6bc,
    gold,
    0x6686fb,
    0xff70a0,
    0x79d647,
    0xff8033,
    0x29b7ed,
  ];
  // Boarding deck and steps, clear of the lowest cabin.
  box(g, teal, 0, 0.38, 0, 31, 0.76, 16);
  box(g, ivory, 0, 0.89, 0, 31.5, 0.26, 16.5);
  for (let j = 0; j < 3; j++)
    box(g, ivory, 0, 0.13 * (3 - j), 8.6 + j * 0.7, 9, 0.26 * (3 - j), 0.76);
  for (const s of [-1, 1]) {
    for (const x of [-13, 13]) {
      box(g, red, x, 1.85, s * 6, 3.6, 1.7, 3.6);
      box(g, gold, x, 2.75, s * 6, 3.8, 0.32, 3.8);
      rod(g, ivory, [x, 2.7, s * 6], [0, H, s * 4.4], 1.06, 8);
      rod(g, red, [x, 2.7, s * 6], [x * 0.73, 11.42, s * 5.57], 1.13, 8);
    }
    rod(g, red, [-7, 18, s * 5.24], [7, 18, s * 5.24], 0.56);
    hoop(g, red, H, s * 2.25, R, 0.56, 64);
    hoop(g, ivory, H, s * 2.25, R - 2.6, 0.33, 64);
    hoop(g, red, H, s * 2.25, 10, 0.31, 48);
    for (let i = 0; i < count; i++) {
      const point = at(i, R, s * 2.25);
      rod(g, ivory, at(i, 2, s * 2.25), point, 0.2);
      rod(g, red, at(i + 0.5, 10, s * 2.25), point, 0.115);
      rod(g, gold, point, at(i + 0.5, R - 2.6, s * 2.25), 0.18);
      rod(
        g,
        gold,
        at(i + 0.5, R - 2.6, s * 2.25),
        at(i + 1, R, s * 2.25),
        0.18,
      );
    }
    // Sun medallions cap both ends of the axle.
    for (let j = 0; j < 12; j++) {
      const t = (j * tau) / 12;
      box(
        g,
        gold,
        3.87 * Math.sin(t),
        H + 3.87 * Math.cos(t),
        s * 5.45,
        0.73,
        1.95,
        0.55,
      ).rotation.z = -t;
    }
    for (const [r, z, c] of [
      [3.45, 5.6, red],
      [2.76, 6.04, ivory],
      [2.12, 6.48, gold],
    ])
      drum(g, c, 0, H, s * z, r, r, 0.58, 24).rotation.x = Math.PI / 2;
  }
  rod(g, teal, [0, H, -5.5], [0, H, 5.5], 2.46, 16);
  for (let i = 0; i < count; i++) {
    const [x, y] = at(i, R, 0),
      c = colors[i % colors.length];
    rod(g, teal, [x, y, -2.75], [x, y, 2.75], 0.38, 8);
    for (const s of [-1, 1]) {
      drum(g, gold, x, y, s * 2.8, 0.68, 0.68, 0.35, 8).rotation.x =
        Math.PI / 2;
      rod(g, teal, [x, y, s * 1.4], [x, y - 1.3, s * 1.4], 0.14);
    }
    drum(g, c, x, y - 1.25, 0, 1.35, 2.27, 0.69, 10);
    drum(g, ivory, x, y - 1.68, 0, 2.27, 2.27, 0.2, 10);
    drum(g, glass, x, y - 2.57, 0, 1.94, 1.94, 1.62, 10);
    for (let k = 0; k < 5; k++) {
      const t = (k * tau) / 5;
      drum(
        g,
        ivory,
        x + 1.93 * Math.sin(t),
        y - 2.57,
        1.93 * Math.cos(t),
        0.105,
        0.105,
        1.68,
        5,
      );
    }
    drum(g, ivory, x, y - 3.38, 0, 2.08, 2.08, 0.19, 10);
    drum(g, c, x, y - 3.98, 0, 2.1, 1.46, 1.05, 10);
  }
  return g;
}

function lighthouse() {
  const { tau, ivory, red, gold, teal, glass, box, drum, rod, hoop } =
    islandLandmarkKit;
  const g = new THREE.Group();
  g.name = "Cape Lantern";
  const band = (c, y, h, b, t = b) => drum(g, c, 0, y + h / 2, 0, t, b, h, 20);
  band(teal, 0, 1, 6.8, 6.55);
  band(ivory, 1, 0.65, 6.55, 6.22);
  band(red, 1.65, 0.85, 5.95, 5.7);
  for (let j = 0; j < 5; j++) {
    const r = 5.7 - j * 0.46;
    band(j % 2 ? red : ivory, 2.5 + j * 4.65, 4.65, r, r - 0.46);
    if (j === 0) continue;
    for (let k = 0; k < 3; k++) {
      const t = (k * tau) / 3 + j * 0.72,
        y = 4.82 + j * 4.65;
      const p = (d) => [d * Math.sin(t), y, d * Math.cos(t)];
      rod(g, j % 2 ? ivory : teal, p(r - 0.55), p(r - 0.06), 0.91, 12);
      rod(g, glass, p(r - 0.08), p(r + 0.02), 0.66, 12);
    }
  }
  box(g, teal, 0, 3.27, 5.53, 2.48, 4.4, 0.58);
  box(g, gold, 0, 3.18, 5.86, 1.86, 3.78, 0.15);
  box(g, red, 0, 5.57, 5.8, 3.25, 0.39, 1.76);
  for (let j = 0; j < 4; j++)
    box(
      g,
      ivory,
      0,
      0.19 * (4 - j),
      6.1 + j * 0.66,
      3.25,
      0.38 * (4 - j),
      0.73,
    );
  band(teal, 25.75, 1.45, 3.4, 5.1);
  band(ivory, 27.2, 0.55, 5.26);
  band(red, 27.75, 1.15, 3.36);
  hoop(g, teal, 29.12, 0, 4.91, 0.135, 20).rotation.x = Math.PI / 2;
  for (let i = 0; i < 20; i++) {
    const t = (tau * i) / 20;
    drum(
      g,
      teal,
      4.91 * Math.sin(t),
      28.4,
      4.91 * Math.cos(t),
      0.09,
      0.09,
      1.44,
      5,
    );
    if (!(i % 2))
      drum(
        g,
        glass,
        3.05 * Math.sin(t),
        30.9,
        3.05 * Math.cos(t),
        0.18,
        0.18,
        4.2,
        6,
      );
  }
  band(0xffdd66, 28.9, 4, 3.02);
  band(0xfff8ad, 30.15, 1.5, 3.06);
  band(teal, 32.9, 0.46, 3.93);
  band(red, 33.36, 2.95, 4.08, 0.63);
  band(gold, 36.31, 0.65, 0.64);
  band(teal, 36.96, 1.04, 0.16, 0.08);
  return g;
}

function balloon(color = 0xff6150) {
  const { tau, ivory, gold, teal, mesh, box, drum, rod } = islandLandmarkKit;
  const g = new THREE.Group();
  g.name = "Festival Balloon";
  box(g, 0xad5428, 0, 0.7, 0, 2.2, 1.4, 2.2);
  box(g, 0xe69a4d, 0, 0.72, 0, 2.26, 0.81, 2.26);
  box(g, gold, 0, 1.42, 0, 2.45, 0.22, 2.45);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      rod(g, teal, [x, 1.5, z], [x * 1.32, 4.65, z * 1.32], 0.071, 5);
  drum(g, teal, 0, 3.75, 0, 1.68, 1.46, 0.55);
  // Sewn gores: two facets across each panel give the seams a subtle recess.
  const profile = [
    [4, 1.57],
    [5.6, 2.52],
    [8.7, 4.88],
    [10.8, 5.75],
    [12.55, 5.92],
    [14.42, 5.42],
    [16, 4.34],
    [17.22, 2.78],
    [17.83, 1.05],
  ];
  for (let parity = 0; parity < 2; parity++) {
    const pos = [],
      uv = [],
      idx = [];
    for (let i = parity; i < 16; i += 2) {
      const base = pos.length / 3;
      for (let j = 0; j < profile.length; j++) {
        const [y, r] = profile[j];
        for (let k = 0; k <= 2; k++) {
          const t = ((i + k / 2) * tau) / 16,
            radius = r * (k === 1 ? 1.032 : 1);
          pos.push(radius * Math.sin(t), y, radius * Math.cos(t));
          uv.push(k / 2, j / (profile.length - 1));
          if (j && k) {
            const a = base + j * 3 + k - 4;
            idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
          }
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(g, geo, parity ? ivory : color, 0, 0, 0);
  }
  drum(g, gold, 0, 17.89, 0, 0.74, 1.23, 0.22);
  return g;
}
