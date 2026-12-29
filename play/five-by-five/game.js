'use strict';
const { keys, scores, beep, menu } = Play;
const best = scores('play.fivebyfive');
const TICK = 5;                                 // 75 ms on the board, close to five steps here
const TILT = 8;                                 // degrees before a tilt counts

let player, enemy, bullet, shooting, fallEvery, counter, score, frames = 0;
let moves = { x: 0, y: 0 }, held = 0, tilt = null;

function begin() {
  player = { x: 3, y: 3 };
  enemy = { x: Math.floor(Math.random() * 5), y: 0 };
  bullet = { ...player };
  shooting = false;
  fallEvery = 2;
  counter = score = 0;
  Play.play();
}

function mainMenu() {
  const choices = [['Start', begin]];
  if (matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window) choices.push(['Start with tilt', startTilt]);
  menu('Five by Five', ['Shoot the falling lights. Do not let one touch you.', `Best: ${best.best ?? 0}`], choices);
}

async function startTilt() {
  const ask = DeviceOrientationEvent.requestPermission;
  if (ask && await ask.call(DeviceOrientationEvent).catch(() => 'denied') !== 'granted') { begin(); return; }
  let rest = null;                              // however the phone is held at the start is level
  addEventListener('deviceorientation', (e) => {
    if (e.gamma === null) return;
    rest = rest || { x: e.gamma, y: e.beta };
    tilt = { x: e.gamma - rest.x, y: e.beta - rest.y };
  });
  begin();
}

const DIRECTIONS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };

// A key press moves one light at once; holding repeats after a moment
function press(code) {
  const d = DIRECTIONS[code];
  if (d) { moves.x += d[0]; moves.y += d[1]; held = 0; }
}

function respawn() {
  enemy = { x: Math.floor(Math.random() * 5), y: 0 };
}

function tick() {
  if (++held > 3) for (const code in DIRECTIONS) if (keys[code]) { moves.x += DIRECTIONS[code][0]; moves.y += DIRECTIONS[code][1]; }
  if (tilt) {
    if (Math.abs(tilt.x) > TILT) moves.x += Math.sign(tilt.x);
    if (Math.abs(tilt.y) > TILT) moves.y += Math.sign(tilt.y);
  }
  const clamp = (v) => Math.min(4, Math.max(0, v));
  player = { x: clamp(player.x + Math.sign(moves.x)), y: clamp(player.y + Math.sign(moves.y)) };
  moves = { x: 0, y: 0 };

  const before = enemy.y;
  counter += 0.1;
  if (counter > fallEvery) { enemy.y++; counter = 0; }

  // Bullet and enemy can swap places in one tick, which the original let through
  const crossed = bullet.y === before || bullet.y === enemy.y;
  if (shooting && bullet.x === enemy.x && crossed) {
    fallEvery -= 0.125;
    shooting = false;
    score++;
    beep(600, 1300, 0.08);
    respawn();
  } else if (enemy.y > 4) respawn();
  if (bullet.y < 1) shooting = false;

  if (player.x === enemy.x && player.y === enemy.y) {
    beep(250, 60, 0.6, 'sawtooth');
    const record = best.add(score);
    menu('Game over', [`${record ? 'New best' : 'Score'}: ${score}`, `Best: ${best.best}`], [['Retry', begin], ['Main menu', mainMenu]]);
    return;
  }

  if (shooting) bullet.y--;
  else bullet = { ...player };
  if (!shooting && keys.Space) { shooting = true; beep(900, 500, 0.05); }
}

function step() {
  if (++frames % TICK === 0) tick();
}

function draw(ctx) {
  ctx.fillStyle = '#17181c';
  ctx.fillRect(0, 0, 640, 640);
  ctx.fillStyle = '#c9a227';
  for (let i = 0; i < 16; i++) ctx.fillRect(20 + i * 38, 610, 26, 30);
  const level = (x, y) => {
    if (!player) return (x + y + Math.floor(performance.now() / 300)) % 5 === 0 ? 5 : 0;
    if ((x === player.x && y === player.y) || (x === enemy.x && y === enemy.y)) return 9;
    return x === bullet.x && y === bullet.y ? 5 : 0;
  };
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const on = level(x, y), px = 80 + x * 105, py = 60 + y * 105;
    ctx.shadowBlur = on * 5;
    ctx.shadowColor = '#ff2a2a';
    ctx.fillStyle = on ? `rgb(255 ${on === 9 ? 70 : 20} 50 / ${on / 9})` : '#2c2d33';
    ctx.beginPath(); ctx.roundRect(px + 14, py, 32, 60, 6); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f4f1ea';
  ctx.font = '700 30px "Sofia Sans Condensed", sans-serif';
  ctx.fillText(`Score ${score ?? 0}`, 20, 38);
}

Play.start({ menu: mainMenu, step, draw, press });
