'use strict';
const { canvas, keys, scores, beep, menu, camera, fill } = Play;
const best = scores('play.hilltop');
const DT = 1 / 60, DEER = 70, RADIUS = 50, FIELD = 80;
const HILL = { x: 0, z: -95, top: 16 }, EYE = HILL.top + 1.7;
const FOV = Math.PI / 4, BULLET = 350, WIND = 10, SENSES = 8, MAX_FLOCK = 5;

let deer = [], bullet = null, marks = [], score = 0, time = 60, reload = 0, wind = 1, alertFor = 0;
let yaw = 0, pitch = 0.1, scoped = false, zoom = 1, touch = null;

const ground = (x, z) => HILL.top * Math.exp(-((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / 900);
// The same wood in every game
const noise = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
const trees = Array.from({ length: 27 }, (_, i) => {
  const a = noise(i + 1) * Math.PI * 2, r = 12 + noise(i + 50) * 66;
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, h: 7 + noise(i + 90) * 5 };
});
const fov = () => scoped && zoom > 1 ? FOV / (zoom + 1) : FOV;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function reset() {
  deer = Array.from({ length: DEER }, (_, i) => {
    const a = Math.random() * Math.PI * 2;
    return { x: Math.sin(a) * RADIUS, z: Math.cos(a) * RADIUS, dir: a + Math.PI + Math.random() - 0.5, leads: i % 5 === 0, state: 'wander', leader: null, scare: null, idle: 0, step: Math.random() * 6, hop: 0 };
  });
  bullet = null; marks = []; score = 0; time = 60; reload = 0; alertFor = 0;
  wind = Math.random() < 0.5 ? -1 : 1;
  yaw = 0; pitch = 0.1; scoped = false; zoom = 1;
}

function begin() {
  reset();
  Play.play();
  // refused on touch screens and in some frames: the mouse then aims while it is over the picture
  if (matchMedia('(pointer: fine)').matches) canvas.requestPointerLock?.()?.catch?.(() => {});
}
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) Play.pause(); });

function mainMenu() {
  menu('Hilltop', ['Raise the scope, mind the wind, and stop the red ones before they reach you.', `Best: ${best.best ?? 0}`], [['Start the hunt', begin]]);
}

function over(title) {
  const record = best.add(score);
  menu(title, [`${record ? 'New high score' : 'Your score'}: ${score}`, `Highest score: ${best.best}`], [['Hunt again', begin], ['Main menu', mainMenu]]);
}

// ---------------------------------------------------------------- the herd

function avoid(d) {
  const fx = Math.sin(d.dir), fz = Math.cos(d.dir);
  const ahead = { x: d.x + fx * 3, z: d.z + fz * 3 };
  let near = null;
  for (const t of trees) if (far(t, ahead) < 2.5 && (!near || far(t, d) < far(near, d))) near = t;
  if (!near) return [0, 0];
  const ox = near.x - d.x, oz = near.z - d.z, size = Math.hypot(ox, oz) || 1;
  const sign = Math.sign(fz * ox - fx * oz) || 1; // obstacle on the right: turn left
  return [-oz / size * sign, ox / size * sign];
}

function flockSize(leader) {
  let n = 0;
  for (const d of deer) if (d.leader === leader) n++;
  return n;
}

function steer(d) {
  let [x, z] = avoid(d);
  if (d.state === 'wander') {
    x += Math.sin(d.dir) + (Math.random() - 0.5) * 0.2;
    z += Math.cos(d.dir) + (Math.random() - 0.5) * 0.2;
  } else if (d.state === 'flock') {
    const l = d.leader;
    x += l.x - Math.sin(l.dir) * 1.15 - d.x;
    z += l.z - Math.cos(l.dir) * 1.15 - d.z;
    const mates = deer.filter((o) => o !== d && o.leader === l && far(o, d) < 4);
    for (const o of mates) {
      const size = far(o, d) || 0.01;
      x -= (o.x - d.x) / size * 2 / mates.length;
      z -= (o.z - d.z) / size * 2 / mates.length;
    }
  } else if (d.state === 'evade') {
    x += (d.x - d.scare.x) / (far(d, d.scare) || 1);
    z += (d.z - d.scare.z) / (far(d, d.scare) || 1);
  } else if (d.state === 'attack') {
    const size = far(d, HILL);
    x += (HILL.x - d.x) / size;
    z += (HILL.z - d.z) / size;
  }
  return [x, z];
}

function think(d) {
  if (d.state === 'idle' && (d.idle -= DT) < 0) d.state = 'wander';
  if (d.state === 'evade' && far(d, d.scare) > 10) d.state = 'wander';
  if (d.state === 'flock' && (!deer.includes(d.leader) || d.leader.state === 'attack' || far(d, d.leader) > SENSES * 1.5)) { d.leader = null; d.state = 'wander'; }
  if (d.state === 'wander' && !d.leads) {
    const leader = deer.find((l) => l.leads && l.state !== 'attack' && far(l, d) < SENSES && flockSize(l) < MAX_FLOCK);
    if (leader) { d.leader = leader; d.state = 'flock'; }
  }
}

function moveDeer(d) {
  think(d);
  const [x, z] = steer(d);
  if (d.state !== 'idle' && Math.hypot(x, z) > 0.05) {
    const turn = Math.atan2(x, z) - d.dir;
    d.dir += Math.max(-0.12, Math.min(0.12, Math.atan2(Math.sin(turn), Math.cos(turn))));
    const speed = d.state === 'attack' ? 6 : d.state === 'evade' ? 7 : 3.5;
    d.x += Math.sin(d.dir) * speed * DT;
    d.z += Math.cos(d.dir) * speed * DT;
    d.step += speed * DT * 2.2;
  }
  d.hop = d.state === 'evade' ? Math.abs(Math.sin(d.step / 2)) * 0.8 : 0;
  // They turn back at the edge of the valley
  if (d.state !== 'attack' && Math.hypot(d.x, d.z) > FIELD) d.dir = Math.atan2(-d.x, -d.z) + Math.random() - 0.5;
  return d.state === 'attack' && far(d, HILL) < 3;
}

// ---------------------------------------------------------------- the rifle

function fire() {
  if (!scoped || reload > 0) return;
  reload = 1;
  const c = Math.cos(pitch);
  bullet = { x: HILL.x, y: EYE, z: HILL.z, vx: Math.sin(yaw) * c * BULLET, vy: -Math.sin(pitch) * BULLET, vz: Math.cos(yaw) * c * BULLET, seen: new Set() };
  beep(900, 40, 0.35, 'sawtooth', 0.15);
}

function toggleScope() { scoped = !scoped; zoom = 1; }
function changeZoom(by) { if (scoped) zoom = Math.min(15, Math.max(1, zoom + by)); }

function moveBullet() {
  const PARTS = 12, dt = DT / PARTS;
  for (let i = 0; i < PARTS && bullet; i++) {
    const b = bullet;
    b.vx += wind * WIND * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const hit = deer.find((d) => Math.hypot(d.x - b.x, d.z - b.z) < 0.9 && Math.abs(ground(d.x, d.z) + d.hop + 1.1 - b.y) < 0.9);
    for (const d of deer) if (d !== hit && !b.seen.has(d) && far(d, b) < SENSES && b.y - ground(d.x, d.z) < SENSES) { b.seen.add(d); startle(d, b); }
    if (hit) {
      deer.splice(deer.indexOf(hit), 1);
      marks.push({ x: hit.x, y: ground(hit.x, hit.z) + 1, z: hit.z, life: 40, hit: true });
      score++;
      beep(500, 1000, 0.15, 'triangle', 0.15);
      bullet = null;
    } else if (b.y < ground(b.x, b.z) || trees.some((t) => far(t, b) < 0.45 && b.y < t.h)) {
      marks.push({ x: b.x, y: b.y, z: b.z, life: 40 });
      bullet = null;
    } else if (Math.abs(b.x) > 400 || Math.abs(b.z) > 400) bullet = null;
  }
}

function startle(d, at) {
  if (d.leads) {
    if (d.state !== 'attack') { d.state = 'attack'; alertFor = 3; beep(140, 240, 0.4, 'sawtooth', 0.06); }
  } else {
    d.leader = null;
    d.state = 'evade';
    d.scare = { x: at.x, z: at.z };
  }
}

// ---------------------------------------------------------------- input

function aim(dx, dy) {
  yaw = Math.max(-1.3, Math.min(1.3, yaw + dx * fov() / FOV));
  pitch = Math.max(-0.3, Math.min(0.9, pitch + dy * fov() / FOV));
}

function drag(e) {
  if (e.pointerType === 'mouse') { aim(e.movementX * 0.002, e.movementY * 0.002); return; }
  if (touch) aim((e.clientX - touch.x) * 0.004, (e.clientY - touch.y) * 0.004);
  touch = { x: e.clientX, y: e.clientY };
}

function tap(e) {
  if (e.pointerType !== 'mouse') touch = { x: e.clientX, y: e.clientY };
  else if (e.button === 2) toggleScope();
  else if (e.button === 0) fire();
}

function press(code) {
  if (code === 'Space') fire();
  if (code === 'KeyF' || code === 'ShiftLeft' || code === 'ShiftRight') toggleScope();
  if (code === 'KeyE') changeZoom(1);
  if (code === 'KeyQ') changeZoom(-1);
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { if (scoped) { e.preventDefault(); changeZoom(-Math.sign(e.deltaY)); } }, { passive: false });

function step() {
  const turn = 0.012;
  aim(((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * turn, ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * turn);
  reload = Math.max(0, reload - DT);
  alertFor = Math.max(0, alertFor - DT);
  marks = marks.filter((m) => --m.life > 0);
  if (bullet) moveBullet();
  let caught = false;
  for (const d of deer) caught = moveDeer(d) || caught;
  time -= DT;
  if (caught) { beep(200, 40, 0.8, 'sawtooth', 0.1); over('They reached you'); }
  else if (time < 0) over('Time is up');
  else if (!deer.length) over('The valley is empty');
}

// ---------------------------------------------------------------- drawing

const CELL = 13;
const tiles = [];
for (let x = -10; x < 10; x++) for (let z = -9; z < 12; z++) {
  const x0 = x * CELL, z0 = z * CELL, corners = [[x0, z0], [x0 + CELL, z0], [x0 + CELL, z0 + CELL], [x0, z0 + CELL]];
  const light = 34 + noise(x * 31 + z * 17 + 7) * 4 + (ground(x0, z0 + CELL) - ground(x0, z0)) * 1.2;
  tiles.push({ x: x0 + CELL / 2, z: z0 + CELL / 2, points: corners.map(([a, b]) => [a, ground(a, b), b]), colour: `hsl(82 32% ${light}%)` });
}

function drawDeer(ctx, p, d) {
  const coat = d.state === 'attack' ? '#d3261b' : d.leads ? '#6e4426' : '#a8743f';
  const across = Math.sin(d.dir - yaw), facing = across < 0 ? -1 : 1, long = 0.35 + Math.abs(across) * 0.65;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k * facing, p.k);
  ctx.translate(0, -d.hop);
  ctx.lineCap = 'round';
  ctx.strokeStyle = coat;
  ctx.lineWidth = 0.13;
  const s = Math.sin(d.step) * 0.25;
  ctx.beginPath();
  for (const [x, k] of [[-0.6, s], [-0.45, -s], [0.45, s], [0.6, -s]]) { ctx.moveTo(x * long, -0.9); ctx.lineTo((x + k) * long, 0); }
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.ellipse(0, -1.1, 0.85 * long, 0.36, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 0.26;
  ctx.beginPath(); ctx.moveTo(0.65 * long, -1.25); ctx.lineTo(0.95 * long, -1.8); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(1.08 * long, -1.9, 0.27, 0.15, 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#f1e6d2';
  ctx.beginPath(); ctx.arc(-0.82 * long, -1.2, 0.12, 0, 7); ctx.fill();
  if (d.leads) {
    ctx.strokeStyle = '#e6d6b4'; ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (const k of [-1, 1]) { ctx.moveTo(0.95 * long, -2); ctx.lineTo(0.95 * long + k * 0.3, -2.45); ctx.lineTo(0.95 * long + k * 0.22, -2.85); ctx.moveTo(0.95 * long + k * 0.3, -2.45); ctx.lineTo(0.95 * long + k * 0.55, -2.65); }
    ctx.stroke();
  }
  ctx.restore();
}

function drawTree(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k, p.k);
  ctx.fillStyle = '#4b3524'; ctx.fillRect(-0.3, -2.5, 0.6, 2.5);
  for (let i = 0; i < 3; i++) {
    const y = -1.8 - i * (t.h - 2) / 3.4, w = 2.1 - i * 0.5;
    ctx.fillStyle = ['#27472f', '#2e5437', '#376341'][i];
    ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.lineTo(0, y - (t.h - 2) / 2.1); ctx.fill();
  }
  ctx.restore();
}

function drawScope(ctx, w, h) {
  const r = h * 0.46;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.moveTo(w / 2 + r, h / 2); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2, true); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w / 2 - r, h / 2); ctx.lineTo(w / 2 + r, h / 2); ctx.moveTo(w / 2, h / 2 - r); ctx.lineTo(w / 2, h / 2 + r);
  for (let i = -4; i <= 4; i++) { ctx.moveTo(w / 2 + i * 40, h / 2 - 7); ctx.lineTo(w / 2 + i * 40, h / 2 + 7); }
  ctx.stroke();
}

function drawRifle(ctx, w, h) {
  ctx.fillStyle = '#5a3b22';
  ctx.beginPath(); ctx.moveTo(w * 0.62, h); ctx.lineTo(w * 0.8, h); ctx.lineTo(w * 0.6, h * 0.76); ctx.lineTo(w * 0.565, h * 0.78); ctx.fill();
  ctx.fillStyle = '#22252a';
  ctx.beginPath(); ctx.moveTo(w * 0.6, h * 0.84); ctx.lineTo(w * 0.63, h * 0.81); ctx.lineTo(w * 0.532, h * 0.62); ctx.lineTo(w * 0.525, h * 0.625); ctx.fill();
  ctx.beginPath(); ctx.ellipse(w * 0.612, h * 0.79, 17, 42, -0.5, 0, 7); ctx.fill();
}

function draw(ctx) {
  const { width: w, height: h } = canvas;
  const cam = camera({ x: HILL.x, y: EYE, z: HILL.z, yaw, pitch, fov: fov(), view: { x: 0, y: 0, w, h } });
  const sky = ctx.createLinearGradient(0, cam.horizon - h, 0, cam.horizon);
  sky.addColorStop(0, '#5f93b8'); sky.addColorStop(1, '#f3dfc0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  for (let i = -12; i < 12; i++) {              // mountains, far enough to look still
    const a = i * 0.16;
    fill(ctx, cam.path([[a - 0.2, 0], [a, 60 + noise(i + 20) * 90], [a + 0.2, 0]].map(([b, y]) => [HILL.x + Math.sin(b) * 900, y - 8, HILL.z + Math.cos(b) * 900])), i % 2 ? '#8fa3a8' : '#a3b3b2');
  }
  ctx.fillStyle = '#5f7340';
  if (cam.horizon < h) ctx.fillRect(0, Math.max(0, cam.horizon), w, h);

  const things = tiles.map((t) => [far(t, HILL) + CELL, () => { const p = cam.path(t.points); if (p) { ctx.lineWidth = 1; fill(ctx, p, t.colour, t.colour); } }]);
  things.sort((a, b) => b[0] - a[0]).forEach(([, paint]) => paint());

  const standing = [];
  const put = (o, y, paint) => {
    const p = cam.point(o.x, y, o.z);
    if (p && p.x > -300 * p.k / 10 - 200 && p.x < w + 300 * p.k / 10 + 200) standing.push([p.d, () => paint(p)]);
  };
  for (const t of trees) put(t, ground(t.x, t.z), (p) => drawTree(ctx, p, t));
  for (const d of deer) put(d, ground(d.x, d.z), (p) => drawDeer(ctx, p, d));
  for (const m of marks) put(m, m.y, (p) => {
    ctx.fillStyle = m.hit ? `rgb(200 40 30 / ${m.life / 40})` : `rgb(120 95 60 / ${m.life / 40})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, (1.4 - m.life / 40) * p.k), 0, 7); ctx.fill();
  });
  if (bullet) put(bullet, bullet.y, (p) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, 0.08 * p.k), 0, 7); ctx.fill(); });
  standing.sort((a, b) => b[0] - a[0]).forEach(([, paint]) => paint());

  if (scoped) drawScope(ctx, w, h); else drawRifle(ctx, w, h);

  ctx.font = '700 34px "Sofia Sans Condensed", sans-serif';
  ctx.fillStyle = scoped ? '#fff' : '#1c1c1c';
  ctx.textAlign = 'left'; ctx.fillText(`Score ${score}`, 24, 44);
  ctx.textAlign = 'right'; ctx.fillText(`Time ${Math.max(0, Math.round(time))}`, w - 24, 44);
  if (scoped) ctx.fillText(`Zoom ${zoom}`, w - 24, h - 24);
  if (reload > 0) { ctx.textAlign = 'left'; ctx.fillText('Reloading', 24, h - 24); }
  // The flag shows where the wind blows
  ctx.fillStyle = '#c0392b';
  const wave = Math.sin(performance.now() / 150) * 4;
  ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w / 2 + wind * 46, 22 + wave); ctx.lineTo(w / 2, 34); ctx.fill();
  ctx.fillRect(w / 2 - 2, 10, 4, 44);
  if (alertFor > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d3261b';
    ctx.fillText('KILL THE LEADERS BEFORE THEY REACH YOU', w / 2, 100);
  }
}

reset();
Play.start({ menu: mainMenu, step, draw, press, tap, drag });
