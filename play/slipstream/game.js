'use strict';
const { canvas, keys, scores, beep, menu, camera, fill } = Play;
const best = scores('play.slipstream', true);
const FIELD = 1000, MAX_SPEED = 4.5, START_SPEED = 2.5, MAX_BOOST = 7.5, FULL = 52;
const TRAIL = 30, REACH = 5, LEAN = Math.PI / 3;
const CONTROLS = [{ left: 'KeyA', right: 'KeyD', boost: 'KeyW' }, { left: 'ArrowLeft', right: 'ArrowRight', boost: 'ArrowUp' }];
const COLOURS = [['#ff5a4f', '255 90 79'], ['#4fb4ff', '79 180 255']];

let riders = [], versusComputer = true, seconds = 0, level = 1;

const LEVELS = [['Easy', 0.35], ['Normal', 0.18], ['Hard', 0.06]];

function rider(z, curve) {
  return { x: 0, z, curve, lean: 0, speed: START_SPEED, boost: 0, bar: FULL / 2, boosting: false, trail: [{ x: 0, z }] };
}
const heading = (r) => r.curve * 1.75;

function begin(computer, difficulty = level) {
  versusComputer = computer;
  level = difficulty;
  riders = [rider(50, -Math.PI / 2), rider(-50, Math.PI / 2)];
  seconds = 0;
  Play.play();
}

function mainMenu() {
  menu('Slipstream', ['Catch the light trail of the other craft before they catch yours.',
    best.best ? `Fastest win: ${best.best.toFixed(1)} s` : ''],
  [...LEVELS.map(([name], i) => [`Computer: ${name.toLowerCase()}`, () => begin(true, i)]), ['Two players', () => begin(false)]]);
}

const turnTo = (r, x, z) => {
  const a = Math.atan2(x - r.x, z - r.z) - heading(r);
  return Math.atan2(Math.sin(a), Math.cos(a));
};

// The computer uses the same three controls as a player. It aims behind the other craft,
// goes round instead of crossing in front of it, and turns away when it is being chased.
function computer(me, foe) {
  const distance = Math.hypot(foe.x - me.x, foe.z - me.z);
  const bearing = turnTo(me, foe.x, foe.z), seen = turnTo(foe, me.x, me.z);
  const s = Math.sin(heading(foe)), c = Math.cos(heading(foe));
  let angle;
  if (Math.abs(seen) < 1 && Math.abs(bearing) > 1.6 && distance < 350) angle = -Math.sign(bearing) * 1.5;
  else {
    const inFront = Math.abs(seen) < 1.3 && distance < 450;
    const side = inFront ? Math.sign(seen) * 120 : 0;
    const back = inFront ? 0 : Math.min(60, distance / me.speed * 0.4) * foe.speed - 35;
    angle = turnTo(me, foe.x + s * back + c * side, foe.z + c * back - s * side);
  }
  const slack = LEVELS[level][1];
  // the craft keeps turning while it levels out, so steer against that
  const after = angle - me.lean / 0.04 * 0.005 * 1.75;
  return { right: after > slack, left: after < -slack, boost: Math.abs(angle) < 0.4 + slack };
}

function move(r, input) {
  r.speed = Math.min(r.speed, MAX_SPEED);
  if (Math.abs(r.lean) < 0.04) r.lean = 0;
  else { r.curve += 0.005 * Math.sign(r.lean); r.lean -= 0.04 * Math.sign(r.lean); }

  if (input.boost && (r.bar >= FULL || (r.boosting && r.bar > 2))) {
    if (!r.boosting) beep(120, 480, 0.5, 'sawtooth', 0.04);
    r.boosting = true;
    r.bar -= 0.15;
    r.boost = Math.min(MAX_BOOST, r.boost + 1);
  } else {
    r.boosting = false;
    r.bar = Math.min(FULL, r.bar + 0.025);
    r.boost = Math.max(0, r.boost - 0.25);
    r.speed = Math.max(START_SPEED, r.speed - 0.0025);
  }
  if (input.right) r.lean += r.lean < LEAN ? 0.08 : 0.04;
  if (input.left) r.lean -= r.lean > -LEAN ? 0.08 : 0.04;

  r.speed += r.boost / 60;
  const v = Math.min(r.speed, MAX_SPEED);
  r.x = Math.min(FIELD, Math.max(-FIELD, r.x + v * Math.sin(heading(r))));
  r.z = Math.min(FIELD, Math.max(-FIELD, r.z + v * Math.cos(heading(r))));

  const last = r.trail[r.trail.length - 1];
  if (Math.hypot(r.x - last.x, r.z - last.z) > 1) r.trail.push({ x: r.x, z: r.z });
  if (r.trail.length > TRAIL) r.trail.shift();
}

const touching = (r, foe) => foe.trail.some((p) => Math.hypot(r.x - p.x, r.z - p.z) < REACH);

function step() {
  seconds += 1 / 60;
  riders.forEach((r, i) => {
    const c = CONTROLS[i];
    move(r, i === 1 && versusComputer ? computer(r, riders[0]) : { left: keys[c.left], right: keys[c.right], boost: keys[c.boost] });
  });
  const winner = touching(riders[0], riders[1]) ? 0 : touching(riders[1], riders[0]) ? 1 : -1;
  if (winner < 0) return;
  beep(200, 1200, 0.5, 'triangle', 0.12);
  const human = winner === 0 || !versusComputer;
  const record = human && best.add(seconds);
  menu(versusComputer ? (human ? 'You won' : 'The computer won') : `Player ${winner ? 'two' : 'one'} won`,
    [`${record ? 'New record. ' : ''}Opponent caught in ${seconds.toFixed(1)} s`, best.best ? `Fastest win: ${best.best.toFixed(1)} s` : ''],
    [['Play again', () => begin(versusComputer)], ['Main menu', mainMenu]]);
}

// ---------------------------------------------------------------- drawing

const HULL = [[0, 1.2, 9], [-5, 1, -6], [0, 3.6, -5], [5, 1, -6]];
const FACES = [[[0, 1, 2], 0.95], [[0, 2, 3], 0.7], [[1, 3, 2], 0.35]];

function drawCraft(ctx, cam, r, rgb) {
  const a = heading(r), s = Math.sin(a), c = Math.cos(a), sl = -Math.sin(r.lean), cl = Math.cos(r.lean);
  const points = HULL.map(([x, y, z]) => {
    const lx = x * cl - y * sl, ly = Math.abs(x) * Math.abs(sl) * 0.5 + x * sl + y * cl;
    return [r.x + lx * c + z * s, Math.max(0.3, ly + 1), r.z - lx * s + z * c];
  });
  for (const [face, light] of FACES) {
    fill(ctx, cam.path(face.map((i) => points[i])), `rgb(${rgb.split(' ').map((v) => Math.round(v * light)).join(' ')})`, '#fff');
  }
}

function drawView(ctx, me, view, index) {
  const r = riders[index];
  const a = heading(r);
  const cam = camera({ x: r.x - Math.sin(a) * 34, y: 15, z: r.z - Math.cos(a) * 34, yaw: a, pitch: 0.2, fov: 1.15, view });
  ctx.save();
  ctx.beginPath(); ctx.rect(view.x, view.y, view.w, view.h); ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, cam.horizon);
  sky.addColorStop(0, '#05060f'); sky.addColorStop(1, '#2a1a4a');
  ctx.fillStyle = sky; ctx.fillRect(view.x, 0, view.w, view.h);
  ctx.fillStyle = '#080a14'; ctx.fillRect(view.x, cam.horizon, view.w, view.h);

  const cell = 50, far = 500, gx = Math.round(r.x / cell) * cell, gz = Math.round(r.z / cell) * cell;
  const inField = (v) => Math.min(FIELD, Math.max(-FIELD, v));
  const x0 = inField(gx - far), x1 = inField(gx + far), z0 = inField(gz - far), z1 = inField(gz + far);
  const row = (points, away) => {
    ctx.strokeStyle = `rgb(120 130 200 / ${Math.max(0.06, 0.55 - away / 900)})`;
    fill(ctx, cam.path(points), null, ctx.strokeStyle);
  };
  ctx.lineWidth = 1;
  for (let x = x0; x <= x1; x += cell) row([[x, 0, z0], [x, 0, z1]], Math.abs(x - r.x));
  for (let z = z0; z <= z1; z += cell) row([[x0, 0, z], [x1, 0, z]], Math.abs(z - r.z));
  for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
    fill(ctx, cam.path([[p[0] * FIELD, 0, p[1] * FIELD], [q[0] * FIELD, 0, q[1] * FIELD], [q[0] * FIELD, 45, q[1] * FIELD], [p[0] * FIELD, 45, p[1] * FIELD]]), 'rgb(242 182 50 / .15)', '#f2b632');
  }

  const order = riders.map((o, i) => [o, i]).sort(([p], [q]) => (p === r) - (q === r));
  for (const [o, i] of order) {
    for (let t = 1; t < o.trail.length; t++) {
      const p = o.trail[t - 1], q = o.trail[t];
      fill(ctx, cam.path([[p.x, 0, p.z], [q.x, 0, q.z], [q.x, 5, q.z], [p.x, 5, p.z]]), `rgb(${COLOURS[i][1]} / ${0.2 + t / TRAIL * 0.6})`);
    }
    drawCraft(ctx, cam, o, COLOURS[i][1]);
  }

  // Pointer to the other craft
  const foe = riders[1 - index], angle = turnTo(r, foe.x, foe.z);
  ctx.save();
  ctx.translate(view.x + view.w / 2 + Math.sin(angle) * 60, 90 - Math.cos(angle) * 40);
  ctx.rotate(angle);
  ctx.fillStyle = COLOURS[1 - index][0];
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 10); ctx.lineTo(-10, 10); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = '15px "IBM Plex Mono", monospace';
  ctx.fillText(`${Math.round(Math.hypot(foe.x - r.x, foe.z - r.z))}`, view.x + view.w / 2, 95);

  const x = view.x + (index ? 80 : 24), y = view.h - 36, w = view.w - 104, full = r.bar >= FULL;
  ctx.strokeStyle = '#fff'; ctx.strokeRect(x, y, w, 16);
  ctx.fillStyle = full || r.boosting ? COLOURS[index][0] : '#777';
  ctx.fillRect(x + 2, y + 2, (w - 4) * r.bar / FULL, 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  const controls = ['A D steer, W boost', '← → steer, ↑ boost'][index];
  ctx.fillText(index && versusComputer ? 'Computer' : `Player ${index ? 'two: ' : 'one: '}${full ? 'boost ready' : controls}`, x, y - 10);
  ctx.restore();
}

function drawMap(ctx) {
  const size = 110, left = canvas.width / 2 - size / 2, top = canvas.height - size - 12;
  ctx.fillStyle = 'rgb(0 0 0 / .75)'; ctx.strokeStyle = '#888';
  ctx.fillRect(left, top, size, size); ctx.strokeRect(left, top, size, size);
  riders.forEach((r, i) => {
    ctx.fillStyle = COLOURS[i][0];
    ctx.beginPath(); ctx.arc(left + (r.x / FIELD + 1) / 2 * size, top + (1 - r.z / FIELD) / 2 * size, 4, 0, 7); ctx.fill();
  });
}

function draw(ctx) {
  if (!riders.length) riders = [rider(50, -Math.PI / 2), rider(-50, Math.PI / 2)];
  const w = canvas.width / 2;
  drawView(ctx, 0, { x: 0, y: 0, w, h: canvas.height }, 0);
  drawView(ctx, 1, { x: w, y: 0, w, h: canvas.height }, 1);
  ctx.fillStyle = '#fff'; ctx.fillRect(w - 1, 0, 2, canvas.height);
  drawMap(ctx);
}

Play.start({ menu: mainMenu, step, draw });
