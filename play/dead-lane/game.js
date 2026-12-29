'use strict';
const { canvas, keys, scores, beep, menu, camera, fill } = Play;
const best = scores('play.deadlane');
const DT = 1 / 60, SIDE = 150, BACK = -200;
// homing: how fast a zombie may run, to keep the original's chase playable at any frame rate
const LEVELS = [
  { name: 'Beginner', speed: 100, points: 0.75, damageEvery: 10, homing: 130, slow: 50 },
  { name: 'Medium', speed: 150, points: 1, damageEvery: 9, homing: 165, slow: 35 },
  { name: 'Master', speed: 235, points: 1.5, damageEvery: 7.75, homing: 210, slow: 25 }
];
const SKINS = [['#7f9c5a', '#4a5a7a'], ['#a3a878', '#7a3a3a']];

let level = 0, car, wall, barrel, zombies, scenery, speed, life, score, clock, road = 0, shake = 0;

const between = (a, b) => a + Math.random() * (b - a);
const box = (x, z, w, h) => ({ x, z, w, h });
const meet = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.h + b.h) / 2;
const bonnet = () => box(car.x, car.z + 40, 50, 5);
const doors = () => [box(car.x + 20, car.z, 15, 75), box(car.x - 20, car.z, 15, 75)];
const wallBox = () => box(wall.x, wall.z, 165, 60);
const barrelBox = () => box(barrel.x, barrel.z, 35, 45);
const onDoors = (b) => doors().some((d) => meet(d, b));

const newBarrel = () => {
  const side = Math.random() < 0.5 ? -1 : 1;
  return { x: side * SIDE, z: between(200, 700), way: -side, turn: 0 };
};
const newWall = (z = between(555, 1355)) => ({ x: Math.random() < 0.5 ? 85 : -85, z });

// Each zombie appears behind the previous one of its group, on the other side if that one was near the edge
function spawn(z, previous) {
  const centre = Math.abs(previous.x) > 75 ? -previous.x : previous.x;
  z.x = centre + between(-150, 150);
  z.z = Math.min(3000, Math.max(300, previous.z) + between(750, 2250) / 2);
  z.from = z.z;
  z.state = 'run';
}

function reset() {
  car = { x: 0, z: 0 };
  wall = newWall(1100);
  barrel = newBarrel();
  zombies = [];
  for (let group = 0; group < 2; group++) {
    let previous = { x: 0, z: group * 250 };
    for (let i = 0; i < 4; i++) {
      const z = { group, step: Math.random() * 6 };
      spawn(z, previous);
      zombies.push(z);
      previous = z;
    }
  }
  scenery = Array.from({ length: 26 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * between(230, 900), z: i * 100 - 200, tall: between(30, 75) }));
  speed = LEVELS[level].speed;
  life = 100;
  score = clock = 0;
}

function begin(chosen = level) {
  level = chosen;
  reset();
  Play.play();
}

function mainMenu() {
  menu('Dead Lane', ['Hit them with the bonnet. Do not let them reach the doors.', `Best: ${best.best ?? 0}`],
    LEVELS.map((l, i) => [l.name, () => begin(i)]));
}

function over(reason) {
  beep(300, 40, 0.9, 'sawtooth', 0.1);
  const points = Math.round(score);
  const record = best.add(points);
  menu('Game over', [reason, `${record ? 'New high score' : 'Score'}: ${points}`, `Best: ${best.best}`],
    [['Drive again', () => begin()], ['Main menu', mainMenu]]);
}

function hurt(times) {
  life -= 2.75 * times;
  shake = 12;
  beep(110, 50, 0.2, 'sawtooth', 0.08);
}

function drive() {
  const touching = meet(bonnet(), wallBox());
  const beside = onDoors(wallBox());
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  const gas = keys.ArrowUp || keys.KeyW, brake = keys.ArrowDown || keys.KeyS;

  if (touching) {
    if (car.z < -55) car.z = wall.z - 73;       // carried back by the barrier
    else car.z -= 500 * DT;
    if (shake < 4) { shake = 8; beep(90, 60, 0.1, 'square', 0.05); }
  }
  // the barrier stops a car that is beside it, but only on the side it is on
  if (left && !(beside && wall.x < car.x)) car.x -= 100 * DT;
  if (right && !(beside && wall.x > car.x)) car.x += 100 * DT;
  if (!touching) {
    if (brake) car.z -= 120 * DT;
    else if (gas) { car.z += 120 * DT; if (car.z > 290) speed += DT; }
    else if (car.z > 5) car.z -= 120 * DT;
    else if (car.z < -5) car.z += 120 * DT;
  }
  car.z = Math.min(300, car.z);
  car.x = Math.min(SIDE, Math.max(-SIDE, car.x));
  if (car.z < BACK) {
    if (touching) return false;
    car.z = BACK;
  }
  return true;
}

function moveZombie(z, i, damage) {
  const group = zombies.filter((o) => o.group === z.group);
  const previous = group[(group.indexOf(z) + 3) % 4];
  z.step += DT * 9;
  if (z.state === 'dead') {
    z.z -= speed * DT;
    if (z.z < BACK - 50) spawn(z, previous);
    return;
  }
  if (z.state === 'hold') {
    z.x = car.x + z.side * 35;
    z.z = car.z + z.along;
    const me = box(z.x, z.z, 15, 10);
    if (meet(me, wallBox())) kill(z);
    else if (meet(me, barrelBox())) { kill(z); barrel = newBarrel(); }
    else if (damage) hurt(1);
    return;
  }
  // The farther it has run, the faster it gets
  const tx = car.x + (z.x > car.x ? 20 : -20) - z.x, tz = car.z - z.z, d = Math.hypot(tx, tz) || 1;
  const run = Math.min(LEVELS[level].homing, d * Math.max(0, z.from - z.z) / LEVELS[level].slow);
  z.x += tx / d * run * DT;
  z.z += (tz / d * run - speed) * DT;
  const me = box(z.x, z.z, 15, 10);
  if (meet(bonnet(), me)) { kill(z); score += 1; }
  else if (z.z < BACK - 50) { score -= 0.75; spawn(z, previous); }
  else if (onDoors(me)) {
    z.state = 'hold';
    z.side = z.x > car.x ? 1 : -1;
    z.along = [-25, 0, 25, 12][i % 4];
    score -= 1;
    beep(160, 90, 0.35, 'sawtooth', 0.06);
  }
}

function kill(z) {
  z.state = 'dead';
  beep(220, 60, 0.12, 'square', 0.08);
}

function step() {
  if (shake > 0) shake--;
  const rules = LEVELS[level];
  score = Math.max(0, score) + rules.points * DT;
  speed += 1.8 * DT;
  road = (road + speed * DT) % 200;
  clock += 1.5 * DT;
  const damage = clock > rules.damageEvery;
  if (damage) clock = 0;

  wall.z -= speed * DT;
  if (wall.z < -350) wall = newWall();
  if (!drive()) { over('A barrier pushed you off the road.'); return; }

  zombies.forEach((z, i) => moveZombie(z, i, damage));
  for (const s of scenery) {
    s.z -= speed * DT;
    if (s.z < -330) { s.z += 2600; s.x = Math.sign(s.x) * between(230, 900); }
  }

  barrel.x += barrel.way * speed * DT;
  barrel.z -= speed * DT;
  barrel.turn += 3.5 * DT;
  if (Math.abs(barrel.x) > SIDE) barrel = newBarrel();
  if (score > 1 && onDoors(barrelBox())) { hurt(level + 1); barrel = newBarrel(); }
  if (life < 0) over('The car did not hold.');
}

// ---------------------------------------------------------------- drawing

function block(ctx, cam, x, y, z, w, h, d, colours) {
  const [front, top, side] = colours;
  const l = x - w / 2, r = x + w / 2, n = z - d / 2, f = z + d / 2, u = y + h;
  const flank = cam.x < l ? l : cam.x > r ? r : null;
  if (flank !== null) fill(ctx, cam.path([[flank, y, n], [flank, y, f], [flank, u, f], [flank, u, n]]), side);
  fill(ctx, cam.path([[l, u, n], [r, u, n], [r, u, f], [l, u, f]]), top);
  fill(ctx, cam.path([[l, y, n], [r, y, n], [r, u, n], [l, u, n]]), front);
}

function drawZombie(ctx, cam, z) {
  const p = cam.point(z.x, 0, z.z);
  if (!p) return;
  const [skin, shirt] = SKINS[z.group];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k, p.k);
  if (z.state === 'dead') {
    ctx.fillStyle = '#7a1c1c';
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = shirt; ctx.fillRect(-12, -5, 18, 6);
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(11, -3, 4.5, 0, 7); ctx.fill();
    ctx.restore();
    return;
  }
  if (z.state === 'hold') ctx.scale(z.side, 1);
  const swing = Math.sin(z.step) * 5;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#33302c';
  ctx.beginPath(); ctx.moveTo(-3, -16); ctx.lineTo(-3 + swing, -1); ctx.moveTo(3, -16); ctx.lineTo(3 - swing, -1); ctx.stroke();
  ctx.fillStyle = shirt; ctx.fillRect(-7, -34, 14, 20);
  ctx.strokeStyle = skin; ctx.lineWidth = 4;
  ctx.beginPath();
  if (z.state === 'hold') { ctx.moveTo(-5, -30); ctx.lineTo(-17, -29 + swing / 3); ctx.moveTo(-5, -25); ctx.lineTo(-17, -23 - swing / 3); }
  else { ctx.moveTo(-7, -31); ctx.lineTo(-13, -26 + swing); ctx.moveTo(7, -31); ctx.lineTo(13, -26 - swing); }
  ctx.stroke();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(swing / 4, -40, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#300'; ctx.fillRect(-4, -42, 3, 3); ctx.fillRect(2, -42, 3, 3); ctx.fillRect(-3, -37, 6, 2);
  ctx.restore();
}

function drawCar(ctx, cam) {
  const { x, z } = car;
  for (const [dx, dz] of [[-19, 26], [19, 26], [-19, -26], [19, -26]]) block(ctx, cam, x + dx, 0, z + dz, 7, 11, 15, ['#111', '#222', '#1a1a1a']);
  block(ctx, cam, x, 6, z, 40, 13, 80, ['#a93226', '#d64533', '#8a251c']);
  block(ctx, cam, x, 19, z - 5, 34, 12, 38, ['#2d3b45', '#c0392b', '#22303a']);
  for (const s of [-15, 15]) fill(ctx, cam.path([[x + s - 4, 11, z - 40], [x + s + 4, 11, z - 40], [x + s + 4, 15, z - 40], [x + s - 4, 15, z - 40]]), '#ffd34d');
  const p = cam.point(x, 58, z);
  ctx.fillStyle = '#000a'; ctx.fillRect(p.x - 62, p.y - 6, 124, 14);
  ctx.fillStyle = life > 50 ? '#7ac74f' : life > 25 ? '#f2b632' : '#f0605f';
  ctx.fillRect(p.x - 60, p.y - 4, 120 * Math.max(0, life) / 100, 10);
}

function drawBarrel(ctx, cam) {
  const p = cam.point(barrel.x, 12.5, barrel.z);
  if (!p) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k, p.k);
  ctx.rotate(barrel.turn * barrel.way);
  ctx.fillStyle = '#d9622b'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#7d3212'; ctx.fillRect(-15, -2, 30, 4); ctx.fillRect(-2, -15, 4, 30);
  ctx.strokeStyle = '#f4d9b0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.stroke();
  ctx.restore();
}

function drawWall(ctx, cam) {
  block(ctx, cam, wall.x, 0, wall.z, 165, 34, 60, ['#b9b4a8', '#d8d3c6', '#8d897f']);
  for (let i = 0; i < 6; i += 2) {
    const l = wall.x - 82 + i * 27.5, n = wall.z - 30;
    fill(ctx, cam.path([[l, 8, n], [l + 27, 8, n], [l + 40, 26, n], [l + 13, 26, n]]), '#c0392b');
  }
}

function drawCactus(ctx, cam, s) {
  const p = cam.point(s.x, 0, s.z);
  if (!p) return;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9 * p.k;
  ctx.strokeStyle = '#4f7a4a';
  const h = s.tall * p.k, w = 14 * p.k;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - h);
  ctx.moveTo(p.x, p.y - h * 0.4); ctx.lineTo(p.x + w, p.y - h * 0.45); ctx.lineTo(p.x + w, p.y - h * 0.75);
  ctx.moveTo(p.x, p.y - h * 0.3); ctx.lineTo(p.x - w, p.y - h * 0.35); ctx.lineTo(p.x - w, p.y - h * 0.6);
  ctx.stroke();
}

function draw(ctx) {
  const { width: w, height: h } = canvas;
  const eye = { x: car.x * 0.75 + (shake % 4 > 1 ? 3 : 0), y: 190, z: -350 };
  const cam = camera({ ...eye, yaw: 0, pitch: 0.36, fov: 0.95, view: { x: 0, y: 0, w, h } });
  cam.x = eye.x;
  const sky = ctx.createLinearGradient(0, 0, 0, cam.horizon);
  sky.addColorStop(0, '#39305c'); sky.addColorStop(1, '#f0a060');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, cam.horizon + 1);
  ctx.fillStyle = '#c98f56'; ctx.fillRect(0, cam.horizon, w, h);
  fill(ctx, cam.path([[-185, 0, -360], [185, 0, -360], [185, 0, 6000], [-185, 0, 6000]]), '#4a4644');
  for (let z = -400 - road; z < 3000; z += 200) {
    fill(ctx, cam.path([[-4, 0, z], [4, 0, z], [4, 0, z + 90], [-4, 0, z + 90]]), '#e8dfc8');
    for (const s of [-1, 1]) fill(ctx, cam.path([[s * 185, 0, z], [s * 176, 0, z], [s * 176, 0, z + 100], [s * 185, 0, z + 100]]), '#e8dfc8');
  }

  const things = [
    ...scenery.map((s) => [s.z, () => drawCactus(ctx, cam, s)]),
    ...zombies.map((z) => [z.state === 'dead' ? z.z + 60 : z.z, () => drawZombie(ctx, cam, z)]),
    [car.z, () => drawCar(ctx, cam)], [wall.z, () => drawWall(ctx, cam)], [barrel.z, () => drawBarrel(ctx, cam)]
  ];
  things.filter(([z]) => z < 2600).sort((a, b) => b[0] - a[0]).forEach(([, paint]) => paint());

  ctx.fillStyle = '#fff';
  ctx.font = '700 40px "Sofia Sans Condensed", sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(`Score ${Math.round(score)}`, 24, 48);
  ctx.textAlign = 'right'; ctx.fillText(LEVELS[level].name, w - 24, 48);
}

reset();
Play.start({ menu: mainMenu, step, draw });
