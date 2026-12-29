'use strict';
const WIDTH = 1024, HEIGHT = 768, FLOOR = HEIGHT - 25, DT = 1 / 60;
const BAR = WIDTH / 1.5 - 25;                   // time bar length; it is also the score
const PLAYER = { w: 100, h: 200, speed: 450, radius: 25 };
const COLOURS = ['#f0605f', '#4fc3b5', '#ee9bd0', '#7fa2ff'];
const { keys, scores, beep, menu } = Play;
const best = { normal: scores('play.bubble.normal'), arcade: scores('play.bubble.arcade') };

let mode = 'normal';
let balls = [], pops = [], x = 25, right = true, shot = null, time = BAR, lives = 5, walked = 0, split = 0, blink = 0;

const firstBall = () => {
  const size = mode === 'arcade' ? 400 : 250;
  return { x: 100 + size, w: size, vx: 250, vy: 2, angle: HEIGHT / 2, level: 1, colour: COLOURS[3] };
};

function begin(chosen) {
  mode = chosen;
  balls = [firstBall()];
  pops = [];
  x = 25; right = true; shot = null; time = BAR; lives = 5; split = 0; blink = 0;
  Play.play();
}

function over(score, title) {
  score = Math.round(score);
  const record = best[mode].add(score);
  menu(title, [`${record ? 'New high score' : 'Final score'}: ${score}`, `Best: ${best[mode].best}`],
    [['Play again', () => begin(mode)], ['Main menu', mainMenu]]);
}

function mainMenu() {
  menu('Bubble Splitter', ['Big bubbles become small bubbles. Do not stand under them.',
    `Best: ${best.normal.best ?? 0} normal, ${best.arcade.best ?? 0} arcade`],
  [['Normal mode', () => begin('normal')], ['Arcade mode', () => begin('arcade')]]);
}

const ballY = (b) => FLOOR - b.w - Math.abs(Math.sin(b.angle)) * FLOOR / 1.15;
const touches = (b, px, py, r) => Math.hypot(b.x + b.w / 2 - px, ballY(b) + b.w / 2 - py) < b.w / 2 + r;

// Two children at 55% size, alternating right and left, with the speeds of the original
function child(b) {
  const goesRight = ++split % 2 === 1;
  const w = b.w * 0.55;
  return {
    w, level: b.level + 1, angle: b.angle,
    x: Math.min(WIDTH - w - 1, Math.max(1, b.x + (goesRight ? w : -w) / 1.25)),
    vx: Math.abs(b.vx) * 0.55 * (goesRight ? 1.35 : -1.15),
    vy: b.vy * (goesRight ? 0.9 : 0.98),
    colour: COLOURS[split % 3]
  };
}

function step() {
  const left = keys.ArrowLeft || keys.KeyA, go = keys.ArrowRight || keys.KeyD;
  if (go) { x += PLAYER.speed * DT; right = true; }
  if (left) { x -= PLAYER.speed * DT; right = false; }
  if (go || left) walked += DT * 10;
  x = Math.min(WIDTH - PLAYER.w, Math.max(0, x));
  if (blink > 0) blink--;

  const top = FLOOR - PLAYER.h;
  if (keys.Space && !shot) { shot = { x: x + 50, y: top + 75 }; beep(500, 900, 0.1); }
  if (shot) {
    shot.y -= HEIGHT * DT;
    if (shot.y < 25) shot = null;
  }

  for (const b of balls) {
    b.angle += b.vy * DT;
    b.x += b.vx * DT;
    if (b.x + b.w >= WIDTH) b.vx = -Math.abs(b.vx);
    if (b.x < 1) b.vx = Math.abs(b.vx);
  }
  pops = pops.filter((p) => --p.life > 0);

  const hit = shot ? balls.findIndex((b) => touches(b, shot.x, shot.y, 25)) : -1;
  if (hit >= 0) {
    const [b] = balls.splice(hit, 1);
    pops.push({ x: b.x + b.w / 2, y: ballY(b) + b.w / 2, r: b.w / 2, life: 15, colour: b.colour });
    if (b.level < (mode === 'arcade' ? 100 : 4)) balls.unshift(child(b), child(b));
    shot = null;
    beep(300, 1200, 0.08, 'sine', 0.15);
  }

  const caught = balls.some((b) => touches(b, x + PLAYER.w / 2, top + PLAYER.h / 2, PLAYER.radius));
  if (mode === 'arcade') {
    if (caught) { beep(200, 50, 0.5, 'sawtooth'); over(balls.length * 85, 'Caught'); }
    return;
  }
  time = Math.max(0, time - 20 * DT);
  if (!balls.length || time === 0) { over(time + lives * 10, balls.length ? 'Time is up' : 'All clear'); return; }
  if (caught) {
    lives--;
    beep(200, 50, 0.5, 'sawtooth');
    if (lives < 1) { over(0, 'Out of lives'); return; }
    time = BAR;
    balls = [firstBall()];
    shot = null;
    blink = 60;
  }
}

function drawPlayer(ctx) {
  const top = FLOOR - PLAYER.h, swing = Math.sin(walked) * 22;
  ctx.save();
  ctx.translate(x + 50, top);
  if (!right) ctx.scale(-1, 1);
  if (blink % 10 > 5) ctx.globalAlpha = 0.3;
  ctx.lineCap = 'round';
  ctx.lineWidth = 20;
  ctx.strokeStyle = '#27406b';
  ctx.beginPath();
  ctx.moveTo(0, 125); ctx.lineTo(swing, 190); ctx.moveTo(0, 125); ctx.lineTo(-swing, 190);
  ctx.stroke();
  ctx.fillStyle = '#f2b632';
  ctx.beginPath(); ctx.roundRect(-24, 55, 48, 80, 16); ctx.fill();
  ctx.lineWidth = 13;
  ctx.strokeStyle = '#d79a1c';
  ctx.beginPath(); ctx.moveTo(-14, 72); ctx.lineTo(-20, 105); ctx.moveTo(12, 72); ctx.lineTo(24, 45); ctx.stroke();
  ctx.fillStyle = '#e9b990';
  ctx.beginPath(); ctx.arc(0, 32, 24, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3420';
  ctx.beginPath(); ctx.arc(-3, 26, 25, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(12, 32, 3, 0, 7); ctx.fill();
  ctx.restore();
}

function draw(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  if (mode === 'arcade') { sky.addColorStop(0, '#1b1036'); sky.addColorStop(1, '#6a2a5c'); }
  else { sky.addColorStop(0, '#1d3b53'); sky.addColorStop(1, '#88b7b5'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = 'rgb(0 0 0 / .18)';
  for (let i = 0; i < 9; i++) ctx.fillRect(i * 125 - 20, 420 - (i * 97 % 160), 90, 400);
  ctx.fillStyle = '#2a2320';
  ctx.fillRect(0, FLOOR, WIDTH, 25);

  if (shot) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(shot.x, shot.y + 30); ctx.lineTo(shot.x, shot.y - 12); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(shot.x, shot.y - 26); ctx.lineTo(shot.x - 14, shot.y); ctx.lineTo(shot.x + 14, shot.y); ctx.fill();
  }
  drawPlayer(ctx);

  for (const b of balls) {
    const r = b.w / 2, cx = b.x + r, cy = ballY(b) + r;
    const shade = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
    shade.addColorStop(0, '#fff');
    shade.addColorStop(0.25, b.colour);
    shade.addColorStop(1, '#0008');
    ctx.fillStyle = b.colour;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.fillStyle = shade;
    ctx.fill();
  }
  ctx.lineWidth = 6;
  for (const p of pops) {
    ctx.strokeStyle = p.colour;
    ctx.globalAlpha = p.life / 15;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.5 - p.life / 30), 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.font = '700 34px "Sofia Sans Condensed", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${mode === 'arcade' ? balls.length * 85 : Math.round(time)}`, WIDTH - 20, 40);
  ctx.textAlign = 'left';
  if (mode === 'normal') {
    ctx.fillStyle = '#0008';
    ctx.fillRect(10, 12, BAR + 8, 34);
    ctx.fillStyle = time < 150 ? '#f0605f' : '#f2b632';
    ctx.fillRect(14, 16, time, 26);
    ctx.fillStyle = '#f0605f';
    ctx.font = '30px sans-serif';
    ctx.fillText('♥'.repeat(lives), 20, 82);
  }
}

Play.start({ menu: mainMenu, step, draw });
