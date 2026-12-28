// Apex Kestrel — local +Z points toward the exhausts. All dimensions in metres.
function makeCar() {
  const T = THREE,
    car = new T.Group(),
    batches = new Map();
  car.name = "Kestrel GT";
  const paint = (color, metalness = 0.18, roughness = 0.4, extra = {}) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
      ...extra,
    });
  const lit = (color) =>
    new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false });
  const yellow = paint(0xffce05, 0.18, 0.28, { emissive: 0x402400 }),
    carbon = paint(0x151b26),
    stripe = paint(0x202637, 0.42, 0.27),
    black = paint(0x070910, 0.03, 0.82),
    tire = paint(0x171821, 0.04, 0.85),
    steel = paint(0xa9b6c5, 0.68, 0.24),
    graphite = paint(0x414c61, 0.55, 0.32),
    glass = paint(0xffffff, 0.33, 0.14, { vertexColors: true }),
    red = paint(0xc00022, 0.15, 0.24, { emissive: 0x80000b }),
    neon = lit(0xff2439),
    hot = lit(0xffb5a8),
    white = lit(0xe3fcff),
    ice = lit(0x71dfff);
  // Bake rigid details together by finish, retaining the source vertex normals.
  function add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!batches.has(m)) batches.set(m, { p: [], n: [], i: [], c: [] });
    const b = batches.get(m),
      a = g.attributes,
      off = b.p.length / 3;
    b.p.push(...a.position.array);
    b.n.push(...a.normal.array);
    if (a.color) b.c.push(...a.color.array);
    for (let j = 0; j < (g.index ? g.index.count : a.position.count); j++)
      b.i.push(off + (g.index ? g.index.getX(j) : j));
  }
  function grid(m, rows, colors) {
    const g = new T.BufferGeometry(),
      w = rows[0].length,
      idx = [];
    g.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
    if (colors)
      g.setAttribute("color", new T.Float32BufferAttribute(colors.flat(2), 3));
    for (let j = 1; j < rows.length; j++)
      for (let k = 1; k < w; k++) {
        const a = (j - 1) * w + k - 1;
        idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
      }
    g.setIndex(idx);
    add(m, g);
  }
  function box(m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    add(m, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  }
  function cyl(m, x, y, z, r, h, side = false, n = 32) {
    add(
      m,
      new T.CylinderGeometry(r, r, h, n),
      x,
      y,
      z,
      side ? 0 : Math.PI / 2,
      0,
      side ? Math.PI / 2 : 0,
    );
  }
  function line(m, pts, r, n = 6) {
    for (let i = 1; i < pts.length; i++) {
      const a = new T.Vector3(...pts[i - 1]),
        v = new T.Vector3(...pts[i]).sub(a),
        mid = a.clone().addScaledVector(v, 0.5);
      const g = new T.CylinderGeometry(r, r, v.length() + 0.002, n);
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          v.normalize(),
        ),
      );
      add(m, g, ...mid.toArray());
    }
  }
  // Longitudinal stations: z, half beam, centre height, fender crown.
  const hull = [
    [-2.28, 0.87, 0.52, 0.53],
    [-2.17, 1.01, 0.6, 0.65],
    [-1.96, 1.074, 0.67, 0.78],
    [-1.68, 1.106, 0.73, 0.87],
    [-1.39, 1.12, 0.78, 0.91],
    [-1.05, 1.088, 0.82, 0.88],
    [-0.74, 1.031, 0.84, 0.84],
    [0, 1.01, 0.83, 0.84],
    [0.53, 1.068, 0.85, 0.92],
    [0.98, 1.133, 0.89, 0.997],
    [1.41, 1.15, 0.91, 1.025],
    [1.78, 1.132, 0.915, 0.99],
    [2.075, 1.084, 0.94, 0.952],
    [2.2, 1.015, 0.91, 0.9],
  ];
  function sample(table, z) {
    const i = Math.max(
        1,
        table.findIndex((p) => p[0] >= z),
      ),
      a = table[i - 1],
      b = table[i];
    return a.map((v, k) => v + ((b[k] - v) * (z - a[0])) / (b[0] - a[0]));
  }
  const axles = [-1.39, 1.41],
    signs = [-1, 1];
  const stations = [
    ...new Set(
      hull
        .map((p) => p[0])
        .concat(
          axles.flatMap((z) =>
            Array.from(
              { length: 25 },
              (_, i) => z + 0.452 * Math.cos((i * Math.PI) / 24),
            ),
          ),
        ),
    ),
  ]
    .sort((a, b) => a - b)
    .map((z) => sample(hull, z));
  function bands(rows) {
    for (const s of signs)
      for (const [l, r] of [
        [0.032, 0.186],
        [0.21, 0.232],
      ])
        grid(
          stripe,
          rows.map(([z, y]) => [
            [s * l, y + 0.004, z],
            [s * r, y + 0.004, z],
          ]),
        );
  }
  bands(hull.map(([z, w, y]) => [z, y]));
  box(black, 0, 0.366, 0, 1.72, 0.272, 4.36);
  box(black, 0, 0.552, 0.11, 1.79, 0.314, 3.76);
  for (const s of signs) {
    grid(
      yellow,
      stations.map(([z, w, y, h]) => [
        [0, y, z],
        [s * 0.32, y, z],
        [s * w * 0.615, y - 0.022, z],
        [s * w * 0.819, h - 0.016, z],
        [s * w * 0.913, h, z],
        [s * w * 0.973, h - 0.018, z],
        [s * w, h - 0.047, z],
      ]),
    );
    const edge = stations.map(([z, w, y, h]) => {
      const d = Math.min(...axles.map((a) => Math.abs(z - a)));
      const low =
        d <= 0.452001
          ? 0.404 + Math.sqrt(Math.max(0, 0.452 ** 2 - d * d))
          : 0.215;
      return [
        [s * w, h - 0.047, z],
        [s * (w - 0.014), low, z],
        [s * (w - 0.128), low - 0.012, z],
      ];
    });
    grid(
      yellow,
      edge.map((p) => p.slice(0, 2)),
    );
    grid(
      carbon,
      edge.map((p) => p.slice(1)),
    );
    box(carbon, s * 1.005, 0.201, 0, 0.15, 0.091, 1.89);
    box(yellow, s * 1.077, 0.237, -0.05, 0.026, 0.034, 1.74);
    grid(black, [
      [
        [s * 1.024, 0.333, -0.23],
        [s * 1.09, 0.355, 0.79],
      ],
      [
        [s * 1.024, 0.36, -0.23],
        [s * 1.092, 0.738, 0.79],
      ],
    ]);
    line(
      yellow,
      [
        [s * 1.036, 0.357, -0.22],
        [s * 1.107, 0.758, 0.795],
        [s * 1.108, 0.78, 0.91],
      ],
      0.023,
    );
    // Wide tires with rounded shoulders, turned rim lips and paired swept spokes.
    for (const z of axles) {
      const cx = s * (z > 0 ? 0.98 : 0.953),
        cy = 0.397,
        face = cx + s * 0.151;
      cyl(tire, cx, cy, z, 0.397, 0.268, true, 48);
      for (const k of signs)
        add(
          tire,
          new T.TorusGeometry(0.354, 0.043, 8, 44),
          cx + s * k * 0.11,
          cy,
          z,
          0,
          Math.PI / 2,
        );
      cyl(black, face, cy, z, 0.309, 0.02, true);
      cyl(graphite, face + s * 0.012, cy, z, 0.239, 0.01, true);
      add(
        steel,
        new T.TorusGeometry(0.286, 0.014, 6, 40),
        face + s * 0.02,
        cy,
        z,
        0,
        Math.PI / 2,
      );
      box(red, face + s * 0.022, cy, z + 0.18, 0.032, 0.215, 0.066);
      for (let j = 0; j < 5; j++)
        for (const k of signs) {
          const a = j * Math.PI * 0.4,
            p = (r, t) => [
              face + s * 0.038,
              cy + r * Math.cos(t),
              z + r * Math.sin(t),
            ];
          line(
            steel,
            [p(0.052, a), p(0.164, a + 0.16), p(0.277, a + 0.19 + k * 0.145)],
            0.017,
            5,
          );
        }
      cyl(carbon, face + s * 0.04, cy, z, 0.081, 0.033, true, 12);
      cyl(yellow, face + s * 0.06, cy, z, 0.035, 0.012, true, 8);
    }
  }
  // Curved panoramic canopy. A baked sky gradient keeps glass readable without an environment map.
  const canopy = [
    [-1.11, 0.81, 0.822, 0.809],
    [-0.88, 0.822, 0.976, 0.827],
    [-0.47, 0.798, 1.239, 0.843],
    [-0.245, 0.783, 1.342, 0.852],
    [0.005, 0.78, 1.385, 0.858],
    [0.39, 0.797, 1.38, 0.866],
    [0.584, 0.818, 1.34, 0.875],
    [0.91, 0.84, 1.21, 0.886],
    [1.26, 0.845, 1.052, 0.9],
    [1.581, 0.848, 0.918, 0.916],
  ];
  function pane([z, w, h, b], s, t) {
    const f =
      t < 0.72
        ? 0.062 * (t / 0.72) ** 2
        : 0.062 + 0.938 * ((t - 0.72) / 0.28) ** 1.29;
    return [w * s * t, h - (h - b) * f, z];
  }
  const ts = [0, 0.23, 0.46, 0.62, 0.69, 0.72, 0.755, 0.81, 0.9, 0.97, 1];
  for (const s of signs) {
    grid(
      glass,
      canopy.map((p) => ts.map((t) => pane(p, s, t))),
      canopy.map(([z]) =>
        ts.map((t) =>
          new T.Color(
            t > 0.755
              ? 0x112036
              : z < -0.4
                ? 0x477398
                : z > 0.9
                  ? 0x203854
                  : 0x345576,
          )
            .multiplyScalar(1 - 0.45 * t)
            .toArray(),
        ),
      ),
    );
    const roof = canopy.slice(3, 7);
    grid(
      yellow,
      roof.map((p) =>
        ts.slice(0, 6).map((t) => {
          const [x, y, z] = pane(p, s, t);
          return [x, y + 0.012, z];
        }),
      ),
    );
    line(
      yellow,
      canopy.slice(0, 9).map((p) => pane(p, s, 0.72)),
      0.029,
    );
    line(
      carbon,
      canopy.map((p) => pane(p, s, 1)),
      0.022,
    );
    line(carbon, [pane(canopy[5], s, 0.72), pane(canopy[6], s, 1)], 0.027);
    grid(
      yellow,
      canopy.slice(6).map((p, i) =>
        [0.71, 0.76, 0.86, 1].map((t) => {
          const [x, y, z] = pane(p, s, t);
          return [x + s * 0.014, y + 0.012, z + i * 0.002];
        }),
      ),
    );
    line(
      carbon,
      [
        [s * 0.799, 0.872, -0.644],
        [s * 1.021, 0.972, -0.71],
      ],
      0.028,
    );
    const mirror = new T.SphereGeometry(1, 14, 8);
    mirror.scale(0.139, 0.061, 0.101);
    add(yellow, mirror, s * 1.032, 0.983, -0.711);
    box(graphite, s * 1.034, 0.982, -0.632, 0.167, 0.069, 0.02);
  }
  bands(canopy.slice(3, 7).map(([z, w, h]) => [z, h + 0.013]));
  for (let j = 0; j < 5; j++) {
    const z = 0.85 + j * 0.143,
      p = sample(canopy, z);
    box(carbon, 0, p[2] + 0.009, z, 1.11, 0.022, 0.055, 0.414);
  }
  // Nose, splitter and inset light blades.
  box(yellow, 0, 0.386, -2.219, 1.752, 0.266, 0.12);
  box(black, 0, 0.326, -2.28, 1.632, 0.142, 0.035);
  box(carbon, 0, 0.19, -2.219, 1.97, 0.066, 0.221);
  for (const s of signs) {
    box(yellow, s * 0.516, 0.332, -2.302, 0.069, 0.21, 0.054, 0, 0, s * 0.39);
    line(
      carbon,
      [
        [s * 0.48, 0.521, -2.27],
        [s * 0.85, 0.57, -2.223],
        [s * 0.977, 0.687, -2.057],
      ],
      0.062,
    );
    line(
      white,
      [
        [s * 0.495, 0.534, -2.319],
        [s * 0.853, 0.59, -2.272],
        [s * 1.014, 0.702, -2.088],
      ],
      0.024,
    );
    line(
      ice,
      [
        [s * 0.56, 0.488, -2.322],
        [s * 0.838, 0.529, -2.276],
      ],
      0.009,
    );
    box(carbon, s * 0.515, 0.742, -1.5, 0.142, 0.02, 0.412, -0.16, 0, s * 0.09);
  }
  // Deep-set rear fascia and a continuous fine light bar between two folded lamps.
  box(yellow, 0, 0.725, 2.135, 2.026, 0.348, 0.124);
  box(carbon, 0, 0.724, 2.2, 1.974, 0.243, 0.044);
  box(black, 0, 0.726, 2.218, 1.909, 0.204, 0.023);
  box(yellow, 0, 0.564, 2.2, 1.99, 0.073, 0.096);
  box(carbon, 0, 0.374, 2.173, 1.927, 0.319, 0.152);
  box(black, 0, 0.387, 2.244, 1.83, 0.235, 0.03);
  box(red, 0, 0.784, 2.238, 1.763, 0.032, 0.016);
  box(neon, 0, 0.788, 2.249, 1.78, 0.012, 0.01);
  box(graphite, 0, 0.445, 2.263, 0.542, 0.126, 0.015);
  box(black, 0, 0.445, 2.275, 0.511, 0.104, 0.013);
  for (let j = -2; j <= 2; j++)
    box(steel, j * 0.062, 0.447, 2.284, 0.036, 0.053, 0.008, 0, 0, -0.35);
  for (const s of signs) {
    const fold = [
      [s * 0.305, 0.747, 2.252],
      [s * 0.442, 0.696, 2.252],
      [s * 0.807, 0.696, 2.252],
      [s * 0.916, 0.784, 2.252],
      [s * 0.777, 0.784, 2.252],
    ];
    line(red, fold, 0.044, 8);
    line(
      neon,
      fold.map(([x, y, z]) => [x, y, z + 0.029]),
      0.022,
      8,
    );
    line(
      hot,
      fold.slice(0, 4).map(([x, y, z]) => [x, y + 0.006, z + 0.049]),
      0.006,
    );
    for (let j = 0; j < 3; j++)
      box(
        neon,
        s * (0.544 + j * 0.089),
        0.743,
        2.267,
        0.038,
        0.036,
        0.014,
        0,
        0,
        -s * 0.59,
      );
    line(
      steel,
      [
        [0, 0.661, 2.247],
        [s * 0.084, 0.724, 2.247],
        [s * 0.029, 0.716, 2.247],
      ],
      0.013,
    );
    box(stripe, s * 0.109, 0.868, 2.202, 0.154, 0.087, 0.009);
    box(stripe, s * 0.221, 0.868, 2.202, 0.022, 0.087, 0.009);
    box(yellow, s * 0.966, 0.412, 2.155, 0.095, 0.339, 0.158, 0, 0, -s * 0.23);
    box(red, s * 0.961, 0.448, 2.243, 0.041, 0.122, 0.019, 0, 0, -s * 0.23);
    for (let j = 0; j < 4; j++)
      box(graphite, s * 0.403, 0.364 + j * 0.037, 2.261, 0.19, 0.011, 0.022);
    // Heat-treated rim and recessed bore. Outlet plane = z 2.33.
    const x = s * 0.68;
    cyl(graphite, x, 0.37, 2.268, 0.145, 0.096, false, 12);
    cyl(black, x, 0.37, 2.313, 0.112, 0.014);
    add(steel, new T.TorusGeometry(0.117, 0.015, 8, 32), x, 0.37, 2.315);
    add(graphite, new T.TorusGeometry(0.092, 0.007, 6, 28), x, 0.37, 2.322);
    line(
      carbon,
      [
        [s * 0.993, 0.232, 2.198],
        [s * 0.839, 0.181, 2.277],
        [s * 0.502, 0.181, 2.285],
        [s * 0.372, 0.273, 2.286],
        [0, 0.273, 2.286],
      ],
      0.041,
    );
    for (let i = 0; i < 3; i++)
      box(
        carbon,
        s * (0.083 + 0.173 * i),
        0.186,
        2.195,
        0.034,
        0.171,
        0.285,
        -0.24,
      );
    // Twin swan-neck uprights and end plates.
    line(
      carbon,
      [
        [s * 0.552, 0.935, 1.849],
        [s * 0.552, 1.169, 2.031],
        [s * 0.552, 1.245, 1.951],
      ],
      0.042,
      5,
    );
    box(graphite, s * 0.552, 0.963, 1.862, 0.15, 0.028, 0.22);
    box(carbon, s * 1.016, 1.241, 1.997, 0.037, 0.16, 0.354, 0.137);
    box(yellow, s * 1.017, 1.238, 2.17, 0.039, 0.124, 0.024, 0.137);
  }
  box(stripe, 0, 1.238, 1.995, 2.032, 0.056, 0.274, -0.105);
  box(carbon, 0, 1.277, 2.122, 2.045, 0.038, 0.041);
  box(yellow, 0, 1.269, 2.144, 1.98, 0.013, 0.009);
  for (const [m, b] of batches) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(b.n, 3));
    if (b.c.length)
      g.setAttribute("color", new T.Float32BufferAttribute(b.c, 3));
    g.setIndex(b.i);
    car.add(new T.Mesh(g, m));
  }
  // Rounded contact patch with feathered edges, no textures or shadow map.
  const shadow = new T.MeshBasicMaterial({
    color: 0x060919,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  });
  const pos = [],
    rgba = [],
    ind = [];
  for (const [r, a] of [
    [0.001, 0.77],
    [0.79, 0.72],
    [0.94, 0.46],
    [1.09, 0.12],
    [1.22, 0],
  ]) {
    const start = pos.length / 3;
    for (let i = 0; i < 48; i++) {
      const theta = (i * Math.PI) / 24,
        curve = (v) => Math.sign(v) * Math.abs(v) ** 0.46;
      pos.push(
        1.13 * r * curve(Math.cos(theta)),
        0.014,
        2.25 * r * curve(Math.sin(theta)),
      );
      rgba.push(1, 1, 1, a);
      const u = start + i,
        v = start + ((i + 1) % 48);
      if (start) ind.push(u - 48, v - 48, u, v - 48, v, u);
    }
  }
  const patch = new T.BufferGeometry();
  patch.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  patch.setAttribute("color", new T.Float32BufferAttribute(rgba, 4));
  patch.setIndex(ind);
  const contact = new T.Mesh(patch, shadow);
  contact.name = "contact";
  car.add(contact);
  car.userData.exhausts = signs.map((s) => new T.Vector3(s * 0.68, 0.37, 2.33));
  return car;
}
