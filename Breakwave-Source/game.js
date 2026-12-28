const $ = (id) => document.getElementById(id),
  car = makeCar(),
  map = $("map").getContext("2d");
scene.add(car);
const jets = car.userData.exhausts.map((p) => {
  let jet = new T.Group();
  car.add(jet);
  jet.position.copy(p);
  for (let i = 0; i < 2; i++) {
    let j = new T.Mesh(
      new T.ConeGeometry(i ? 0.08 : 0.16, i ? 1.2 : 1.7, 12),
      new T.MeshBasicMaterial({
        color: i ? 0xffffff : 0x00ddff,
        transparent: true,
        opacity: i ? 1 : 0.69,
        depthWrite: false,
      }),
    );
    j.rotation.x = PI / 2;
    j.position.z = i ? 0.6 : 0.85;
    jet.add(j);
  }
  return jet;
});
const marks = Array.from({ length: 100 }, () => {
  let m = new T.Mesh(
    cube,
    new T.MeshBasicMaterial({
      color: 0x1a2533,
      transparent: true,
      opacity: 0.58,
    }),
  );
  scene.add(m);
  m.visible = false;
  return m;
});
let mark = 0;
const gates = [
  [-260, -140],
  [-231, -231],
  [-137, -260],
  [0, -260],
  [140, -260],
  [231, -231],
  [260, -140],
  [260, 0],
  [260, 140],
  [231, 231],
  [140, 260],
  [0, 260],
  [-140, 260],
  [-231, 231],
  [-260, 160],
  [-260, 85],
];
const arch = new T.Group();
scene.add(arch);
let glow = new T.MeshBasicMaterial({ color: 0x27ffff });
for (let s of [-1, 1]) {
  mesh(cube, glow, s * 11.5, 4, 0, 0.55, 8, 0.55, arch);
  mesh(cube, navy, s * 12, 4, 0, 0.55, 8, 0.7, arch);
}
mesh(cube, glow, 0, 7.3, 0, 23, 0.22, 0.55, arch);
mesh(cube, navy, 0, 8.4, 0, 25, 2, 0.5, arch);
const sign = canvasMap(1024, 128, (c) => {
  c.fillStyle = "#35fdff";
  c.font = "italic 900 88px Arial";
  c.textAlign = "center";
  c.fillText("❯❯   CHECKPOINT   ❮❮", 512, 96);
});
mesh(
  new T.PlaneGeometry(16, 2),
  new T.MeshBasicMaterial({ map: sign, transparent: true }),
  0,
  8.4,
  0.27,
  1,
  1,
  1,
  arch,
);
arch.visible = false;
let x = -257,
  z = 94,
  angle = 0,
  heading = 0,
  speed = 0,
  steer = 0,
  fuel = 100,
  boost = false,
  drift = false,
  high = false,
  paused = false,
  race = false,
  next = 0,
  time = 0,
  record = 0,
  toastTime = 0,
  camYaw = 0,
  gear = "N",
  lastMark = null;
try {
  record = Number(localStorage.waveRecord) || 0;
} catch {}
let engine, gain, audio;
function toggleAudio() {
  if (!audio) {
    audio = new AudioContext();
    engine = audio.createOscillator();
    gain = audio.createGain();
    engine.type = "triangle";
    engine.connect(gain).connect(audio.destination);
    engine.start();
  }
  let on = $("sound").classList.toggle("muted");
  gain.gain.value = on ? 0 : 0.095;
  if (!on) audio.resume();
}
$("sound").onclick = toggleAudio;
const keys = new Set(),
  touches = new Map(),
  keyMap = {
    KeyW: "up",
    ArrowUp: "up",
    KeyS: "down",
    ArrowDown: "down",
    KeyA: "left",
    ArrowLeft: "left",
    KeyD: "right",
    ArrowRight: "right",
    ShiftLeft: "boost",
    ShiftRight: "boost",
    Space: "drift",
  };
function pressed(key) {
  return (
    [...keys].some((k) => keyMap[k] === key) ||
    [...touches.values()].includes(key)
  );
}
function clear() {
  keys.clear();
  touches.clear();
  document.querySelectorAll(".held").forEach((b) => b.classList.remove("held"));
}
for (let b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, b.dataset.key);
    b.classList.add("held");
  };
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      (e) => {
        touches.delete(e.pointerId);
        b.classList.remove("held");
      };
}
window.onkeydown = (e) => {
  if (e.code === "Escape") {
    e.preventDefault();
    if (!e.repeat) pause();
    return;
  }
  if (paused) return;
  if (keyMap[e.code]) {
    e.preventDefault();
    keys.add(e.code);
  }
  if (e.repeat) return;
  ({ KeyC: () => (high = !high), KeyR: reset, KeyM: toggleAudio, KeyT: start })[
    e.code
  ]?.();
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  clear();
  if (!paused && (race || abs(speed) > 1)) pause();
};
document.onvisibilitychange = () => {
  if (document.hidden) window.onblur();
};
window.oncontextmenu = (e) => e.preventDefault();
function notify(t, d = 1.8) {
  $("toast").hidden = false;
  $("toast").textContent = t;
  toastTime = d;
}
function reset() {
  let a = nearest(x, z, race);
  x = a.x;
  z = a.z;
  angle = Math.atan2(a.e.u, -a.e.v);
  if (!race && cos(angle - heading) < 0) angle += PI;
  heading = camYaw = angle;
  speed = steer = 0;
  notify("已回到公路");
}
function fmt(t) {
  return `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`;
}
function show(finished = false) {
  paused = true;
  clear();
  if (audio) audio.suspend();
  $("title").textContent = finished ? "冲线成功！" : "暂停驾驶";
  $("info").textContent = finished
    ? `本次 ${fmt(time)}　最佳 ${fmt(record)}`
    : `${record ? "环岛最佳 " + fmt(record) + "\n" : ""}按住刹车可倒车，转向时漂移补充氮气。\n沿环岛公路依次穿过 16 道光门。`;
  $("resume").hidden = finished;
  $("leave").hidden = !race;
  $("again").textContent = race ? "重新挑战" : "环岛挑战";
  $("panel").showModal();
}
function resume() {
  paused = false;
  $("panel").close();
  if (audio && !$("sound").classList.contains("muted")) audio.resume();
}
function pause() {
  if (!paused) show();
  else if (!$("resume").hidden) resume();
  else free();
}
function free() {
  race = false;
  arch.visible = false;
  $("raceHud").hidden = true;
  $("mode").textContent = "自由漫游";
  $("race").querySelector("span").textContent = "环岛挑战";
  resume();
}
function checkpoint() {
  let [a, b] = gates[next],
    e = nearest(a, b, true).e;
  arch.position.set(a, 0, b);
  arch.rotation.y = Math.atan2(-e.u, -e.v);
  arch.visible = true;
}
function start() {
  resume();
  clear();
  race = true;
  next = 0;
  time = 0;
  x = -257;
  z = 94;
  speed = heading = angle = camYaw = steer = 0;
  fuel = 100;
  checkpoint();
  $("raceHud").hidden = false;
  $("mode").textContent = "环岛挑战";
  $("race").querySelector("span").textContent = "退出挑战";
  notify("踩下油门开始计时", 3);
}
$("pause").onclick = pause;
$("panel").oncancel = (e) => {
  e.preventDefault();
  pause();
};
$("reset").onclick = reset;
$("cam").onclick = () => (high = !high);
$("race").onclick = () => (race ? free() : start());
$("resume").onclick = resume;
$("again").onclick = start;
$("leave").onclick = free;
function step(dt) {
  const dir = Number(pressed("right")) - Number(pressed("left")),
    gas = pressed("up"),
    brake = pressed("down");
  if (race && (time > 0 || gas || brake)) {
    if (!time) $("toast").hidden = true;
    time += dt;
  }
  steer += (dir - steer) * (1 - Math.exp(-9 * dt));
  drift = pressed("drift") && abs(steer) > 0.24 && speed > 9;
  boost = pressed("boost") && fuel > (boost ? 0 : 5) && !brake;
  fuel = max(0, min(100, fuel + dt * ((boost ? -29 : 2.3) + (drift ? 22 : 0))));
  let road = nearest(x, z),
    off = road.d > (road.e.index ? 8 : 11),
    limit = off ? 19 : boost ? 75 : 53;
  if (brake) speed = max(-13, speed - dt * (speed > 0 ? 35 : 10));
  else if (gas || boost)
    speed += dt * (boost ? 31 : speed < 0 ? 27 : 17 - speed * 0.13);
  else
    speed -= Math.sign(speed) * min(abs(speed), dt * (4 + abs(speed) * 0.09));
  if (speed > limit) speed = max(limit, speed - dt * (off ? 46 : 33));
  if (drift) speed -= dt * 8;
  angle +=
    steer *
    min(1, abs(speed) / 7) *
    Math.sign(speed) *
    dt *
    (drift ? 1.95 : 1.55 - abs(speed) * 0.009);
  heading += (angle - heading) * (1 - Math.exp(-dt * (drift ? 3.4 : 12)));
  camYaw += (heading - camYaw) * (1 - Math.exp(-dt * 9));
  const nx = x + sin(heading) * speed * dt,
    nz = z - cos(heading) * speed * dt;
  if (
    hypot(max(0, abs(nx) - 160), max(0, abs(nz) - 160)) > 113 ||
    blocks.some(([a, b, w, d]) => abs(nx - a) < w && abs(nz - b) < d)
  ) {
    if (abs(speed) > 4) speed *= -0.25;
    else speed = 0;
  } else {
    x = nx;
    z = nz;
  }
  if (drift && (!lastMark || hypot(x - lastMark.x, z - lastMark.z) > 0.6)) {
    lastMark = { x, z };
    for (let s of [-1, 1]) {
      let m = marks[mark++ % marks.length];
      m.visible = true;
      m.position.set(
        x + s * 0.83 * cos(angle) - 1.6 * sin(angle),
        0.08,
        z + s * 0.83 * sin(angle) + 1.6 * cos(angle),
      );
      m.scale.set(0.23, 0.008, 1.25);
      m.rotation.y = -heading;
    }
  }
  if (race && time > 0 && hypot(x - gates[next][0], z - gates[next][1]) < 13) {
    if (++next === gates.length) {
      record = record ? min(record, time) : time;
      try {
        localStorage.waveRecord = record;
      } catch {}
      arch.visible = false;
      speed = 0;
      show(true);
    } else {
      checkpoint();
      fuel = min(100, fuel + 10);
      notify(`通过 ${next} / 16　氮气 +10`, 0.8);
    }
  }
  if ((toastTime -= dt) <= 0) $("toast").hidden = true;
}
function drawMap() {
  let c = map;
  c.setTransform(0.55, 0, 0, 0.55, 180, 180);
  c.clearRect(-330, -330, 660, 660);
  c.lineJoin = "round";
  c.beginPath();
  loop.forEach(([a, b]) => c.lineTo(a, b));
  c.closePath();
  c.fillStyle = "#207f83";
  c.fill();
  for (let p of roads) {
    c.beginPath();
    p.forEach(([a, b]) => c.lineTo(a, b));
    c.strokeStyle = "#102952";
    c.lineWidth = 28;
    c.stroke();
    c.strokeStyle = p === roads[0] && race ? "#ffda27" : "#e4f7ff";
    c.lineWidth = 15;
    c.stroke();
  }
  if (race && next < 16) {
    c.beginPath();
    c.arc(...gates[next], 27, 0, tau);
    c.fillStyle = "#00eaff";
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = "#fff";
    c.stroke();
  }
  c.translate(x, z);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, -39);
  c.lineTo(28, 27);
  c.lineTo(0, 16);
  c.lineTo(-28, 27);
  c.closePath();
  c.lineWidth = 12;
  c.strokeStyle = "#122548";
  c.stroke();
  c.fillStyle = "#ffdf14";
  c.fill();
}
const bars = Array.from({ length: 24 }, () =>
  $("meter").appendChild(document.createElement("i")),
);
function draw() {
  car.position.set(x, 0.082, z);
  car.rotation.set(0, -angle, -steer * min(abs(speed) / 40, 1) * 0.045, "YXZ");
  for (let jet of jets) {
    jet.visible = boost;
    jet.scale.z = 0.78 + Math.random() * 0.7;
  }
  const ratio = innerWidth / innerHeight,
    dist = (high ? 10 : 7.1) + max(0, 1.25 - ratio) * 3.2;
  camera.position.set(
    x - sin(camYaw) * dist,
    high ? 5.8 : 3.24,
    z + cos(camYaw) * dist,
  );
  camera.lookAt(x + sin(camYaw) * 9, high ? 0.1 : 0.59, z - cos(camYaw) * 9);
  camera.fov =
    55 + max(0, 1.15 - ratio) * 23 + abs(speed) * 0.095 + (boost ? 5 : 0);
  camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
  drawMap();
  let km = Math.round(abs(speed) * 3.6);
  $("speed").textContent = String(km).padStart(3, "0");
  $("gear").textContent =
    speed < 0 ? "R" : km ? min(6, 1 + Math.floor(km / 38)) : "N";
  bars.forEach((m, i) => m.classList.toggle("lit", i < km / 11));
  $("tank").style.width = fuel + "%";
  $("fuel").textContent = Math.round(fuel);
  $("area").textContent =
    x < -180
      ? z < 0
        ? "摩天湾"
        : "日光海岸"
      : x > 180
        ? "东岬灯塔"
        : z < -160
          ? "北港大道"
          : z > 160
            ? "椰林沙滩"
            : "彩虹城";
  if (race && next < 16) {
    $("clock").textContent = fmt(time);
    $("gate").textContent =
      `光门 ${next + 1} / 16 · ${Math.round(hypot(x - gates[next][0], z - gates[next][1]))} m`;
  }
  if (engine)
    engine.frequency.setTargetAtTime(
      53 + abs(speed) * 2 + (km % 38) * 1.8 + (boost ? 70 : 0),
      audio.currentTime,
      0.09,
    );
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  renderer.setPixelRatio(
    min(devicePixelRatio, 1.5, Math.sqrt(2200000 / (innerWidth * innerHeight))),
  );
  renderer.setSize(innerWidth, innerHeight);
  draw();
}
window.onresize = resize;
resize();
let last = performance.now();
function frame(now) {
  let dt = min(0.1, (now - last) / 1000);
  last = now;
  if (!paused) {
    while (dt > 0 && !paused) {
      let h = min(dt, 1 / 90);
      step(h);
      dt -= h;
    }
    draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
