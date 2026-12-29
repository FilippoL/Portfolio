'use strict';
// Shared by the browser ports: fixed-step loop, input, menus, sound, scores, a small 3D camera.
const Play = (() => {
  const canvas = document.querySelector('.stage canvas');
  const ctx = canvas.getContext('2d');
  const menuBox = document.querySelector('.menu');
  const STEP = 1000 / 60;
  const keys = {};
  const pointer = { x: canvas.width / 2, y: canvas.height / 2, down: false };
  let game = null;
  let running = false;
  let muted = false;
  let audio = null;

  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: scores last for the visit */ }
  }

  // Keeps the ten best values, as the originals did
  function scores(key, lowerIsBetter = false) {
    let list = load(key, []);
    return {
      get best() { return list[0]; },
      add(value) {
        const record = list.length === 0 ? value > 0 : lowerIsBetter ? value < list[0] : value > list[0];
        list = [...list, value].sort((a, b) => lowerIsBetter ? a - b : b - a).slice(0, 10);
        store(key, list);
        return record;
      }
    };
  }

  function beep(from, to = from, length = 0.12, type = 'square', volume = 0.05) {
    if (muted) return;
    try {
      audio = audio || new AudioContext();
      const t = audio.currentTime;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = type;
      tone.frequency.setValueAtTime(from, t);
      tone.frequency.exponentialRampToValueAtTime(to, t + length);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      tone.connect(gain).connect(audio.destination);
      tone.start(t);
      tone.stop(t + length);
    } catch (e) { /* no audio device */ }
  }

  function menu(title, text, choices) {
    running = false;
    if (document.pointerLockElement) document.exitPointerLock();
    const heading = document.createElement('h2');
    heading.textContent = title;
    const lines = [].concat(text).map((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      return p;
    });
    const row = document.createElement('div');
    row.className = 'choices';
    choices.forEach(([label, run], i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (i === 0) button.className = 'main';
      button.addEventListener('click', run);
      row.append(button);
    });
    menuBox.replaceChildren(heading, ...lines, row);
    menuBox.hidden = false;
    row.firstChild.focus({ preventScroll: true });
  }

  function play() {
    for (const code in keys) delete keys[code];
    pointer.down = false;
    menuBox.hidden = true;
    canvas.focus({ preventScroll: true });
    running = true;
  }

  function pause() {
    if (running) menu('Paused', [], [['Continue', play], ['Main menu', game.menu]]);
  }

  function press(code) {
    if (!keys[code] && running && game.press) game.press(code);
    keys[code] = true;
  }

  addEventListener('keydown', (e) => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyP' || e.code === 'Escape') { pause(); return; }
    if (/^(Arrow|Space|Tab)/.test(e.code) && e.target === canvas && !(e.code === 'Tab' && !game.useTab)) e.preventDefault();
    if (!e.repeat) press(e.code);
  });
  addEventListener('keyup', (e) => { delete keys[e.code]; });
  addEventListener('blur', () => { for (const code in keys) delete keys[code]; pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function track(e) {
    const box = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - box.left) * canvas.width / box.width;
    pointer.y = (e.clientY - box.top) * canvas.height / box.height;
  }
  canvas.addEventListener('pointermove', (e) => { track(e); if (running && game.drag) game.drag(e); });
  canvas.addEventListener('pointerdown', (e) => {
    track(e);
    pointer.down = true;
    if (!document.pointerLockElement) canvas.setPointerCapture(e.pointerId);
    if (running && game.tap) game.tap(e);
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { pointer.down = false; });

  document.querySelectorAll('[data-key]').forEach((button) => {
    const code = button.dataset.key;
    button.addEventListener('pointerdown', (e) => { e.preventDefault(); button.setPointerCapture(e.pointerId); press(code); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => { delete keys[code]; });
    button.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  document.getElementById('pause').addEventListener('click', pause);
  document.getElementById('mute').addEventListener('click', (e) => {
    muted = !muted;
    e.currentTarget.setAttribute('aria-pressed', muted);
  });

  // game: { menu, step, draw, press?, tap?, drag? }. step runs 60 times per second on any display.
  function start(definition) {
    game = definition;
    let last = performance.now();
    let pending = 0;
    game.menu();
    requestAnimationFrame(function frame(now) {
      requestAnimationFrame(frame);
      pending = Math.min(pending + now - last, 100);
      last = now;
      if (pending < STEP - 2) return;
      while (pending >= STEP - 2) {
        pending -= STEP;
        if (running) game.step();
      }
      game.draw(ctx);
    });
  }

  // Pinhole camera: yaw 0 looks along +z, positive pitch looks down.
  // view = { x, y, w, h } in canvas pixels, fov is vertical, in radians.
  function camera({ x, y, z, yaw, pitch, fov, view }) {
    const f = view.h / 2 / Math.tan(fov / 2);
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const NEAR = 1;
    const toEye = (px, py, pz) => {
      const dx = px - x, dy = py - y, dz = pz - z;
      const right = dx * cy - dz * sy;
      const ahead = dx * sy + dz * cy;
      return [right, dy * cp + ahead * sp, ahead * cp - dy * sp];
    };
    const toScreen = ([r, u, d]) => ({ x: view.x + view.w / 2 + r * f / d, y: view.y + view.h / 2 - u * f / d, d, k: f / d });
    return {
      point(px, py, pz) {
        const eye = toEye(px, py, pz);
        return eye[2] < NEAR ? null : toScreen(eye);
      },
      // Polygon or line clipped against the near plane; null when fully behind
      path(points) {
        const eyes = points.map((p) => toEye(...p));
        const out = [];
        eyes.forEach((a, i) => {
          const b = eyes[(i + 1) % eyes.length];
          if (a[2] >= NEAR) out.push(a);
          if ((a[2] >= NEAR) !== (b[2] >= NEAR)) {
            const t = (NEAR - a[2]) / (b[2] - a[2]);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]);
          }
        });
        return out.length > 1 ? out.map(toScreen) : null;
      },
      horizon: view.y + view.h / 2 - Math.tan(pitch) * f
    };
  }

  function fill(ctx, points, colour, stroke) {
    if (!points) return;
    ctx.beginPath();
    points.forEach((p, i) => { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.closePath();
    if (colour) { ctx.fillStyle = colour; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  return { canvas, keys, pointer, scores, beep, menu, play, pause, start, camera, fill };
})();
