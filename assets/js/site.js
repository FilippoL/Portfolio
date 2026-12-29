const byId = (id) => document.getElementById(id);
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

byId('theme-toggle').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* private mode */ }
});

const menuToggle = byId('menu-toggle');
menuToggle?.addEventListener('click', () => {
    const open = byId('site-menu').classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', open);
});

// ---- typing line
const typed = byId('typed-text');
if (typed && !still) {
    const phrases = JSON.parse(typed.dataset.phrases);
    let phrase = 0, length = phrases[0].length, step = -1;
    const tick = () => {
        length += step;
        typed.textContent = phrases[phrase].slice(0, length);
        let wait = step > 0 ? 100 : 50;
        if (length === phrases[phrase].length) { step = -1; wait = 2000; }
        else if (length === 0) { step = 1; phrase = (phrase + 1) % phrases.length; }
        setTimeout(tick, wait);
    };
    setTimeout(tick, 2000);
}

// ---- constellation behind the home page: follows the pointer, takes the shape of the hovered words
const canvas = byId('particle-canvas');
if (canvas) {
    const ctx = canvas.getContext('2d');
    const stage = canvas.parentElement;
    const hello = stage.querySelector('.hello');
    const reach = 160;
    let link = reach;
    let width = canvas.clientWidth, height = canvas.clientHeight;
    let skyTop = 0, skyBottom = height;
    // one dot per day of GitHub activity, bigger on busier days
    const days = JSON.parse(canvas.dataset.days || '[]');
    const busiest = Math.max(1, ...days.map((d) => d.count));
    let pinned = days.length ? 'activity' : null, shape = pinned, pointer = null, turn = 0;
    const dots = Array.from({ length: Math.max(60, days.length) }, (_, i) => ({
        size: 2.5 + 6 * Math.sqrt((days[i]?.count ?? 0) / busiest),
        x: Math.random() * width, y: Math.random() * height,
        dx: (Math.random() - .5) / 2, dy: (Math.random() - .5) / 2, kx: 0, ky: 0
    }));

    const ring = (n, at) => Array.from({ length: n }, (_, i) => at(i / n * Math.PI * 2));
    const loop = (from, n) => Array.from({ length: n }, (_, i) => [from + i, from + (i + 1) % n]);
    // rotate around the vertical axis, then a little perspective
    const spin = (x, y, z) => {
        const a = x * Math.cos(turn) - z * Math.sin(turn), b = x * Math.sin(turn) + z * Math.cos(turn);
        const depth = 3 / (3 + b);
        return [a * depth, y * depth];
    };
    const shapes = {
        // contributions over time, stretched across the sky
        activity: () => ({
            scale: [width * .92, (skyBottom - skyTop) * .72],
            points: days.map((d, i) => [i / Math.max(1, days.length - 1) - .5, .5 - d.count / busiest]),
            edges: days.slice(1).map((_, i) => [i, i + 1])
        }),
        eye: () => ({
            points: [
                ...ring(24, (t) => [1.4 * Math.cos(t), .75 * Math.sin(t) * Math.abs(Math.sin(t))]),
                ...ring(16, (t) => [.42 * Math.cos(t), .42 * Math.sin(t)]),
                ...ring(6, (t) => [.14 * Math.cos(t), .14 * Math.sin(t)])
            ],
            edges: [...loop(0, 24), ...loop(24, 16), ...loop(40, 6)]
        }),
        net: () => {
            const layers = [4, 6, 6, 3], points = [], edges = [];
            let before = [];
            layers.forEach((n, col) => {
                const here = Array.from({ length: n }, (_, i) => points.push([(col - 1.5) * .8, (i - (n - 1) / 2) * .38]) - 1);
                before.forEach((a) => here.forEach((b) => edges.push([a, b])));
                before = here;
            });
            return { points, edges };
        },
        cube: () => {
            const corners = [], edges = [];
            for (const s of [.8, .4]) {
                const base = corners.length;
                for (let i = 0; i < 8; i++) {
                    corners.push([i & 1 ? s : -s, i & 2 ? s : -s, i & 4 ? s : -s]);
                    for (const bit of [1, 2, 4]) if (!(i & bit)) edges.push([base + i, base + i + bit]);
                }
            }
            for (let i = 0; i < 8; i++) edges.push([i, i + 8]);
            return { points: corners.map((c) => spin(...c)), edges };
        },
        // a globe with a piece missing
        globe: () => {
            const lats = 5, lons = 10, ids = [], points = [], edges = [];
            for (let r = 0; r < lats; r++) for (let c = 0; c < lons; c++) {
                if ((r === 1 || r === 2) && (c === 1 || c === 2)) continue;
                const lat = (r - 2) * .5, lon = c / lons * Math.PI * 2;
                ids[r * lons + c] = points.push(spin(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon))) - 1;
            }
            ids.forEach((id, k) => {
                const r = Math.floor(k / lons), c = k % lons;
                for (const next of [ids[r * lons + (c + 1) % lons], ids[k + lons]]) if (next !== undefined) edges.push([id, next]);
            });
            return { points, edges };
        }
    };

    const line = (a, b, alpha) => {
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
    };
    const step = (ease) => {
        turn += .006;
        const form = shape && shapes[shape]();
        const fitted = Math.min(width * .32, (skyBottom - skyTop) * .38);
        const [sx, sy] = form?.scale ?? [fitted, fitted];
        dots.forEach((d, i) => {
            const goal = form && form.points[i];
            if (goal) {
                d.x += (width / 2 + goal[0] * sx - d.x) * ease;
                d.y += ((skyTop + skyBottom) / 2 + goal[1] * sy - d.y) * ease;
                d.kx = d.ky = 0;
                return;
            }
            if (ease === 1) return;
            d.x += d.dx + d.kx;
            d.y += d.dy + d.ky;
            d.kx *= .94;
            d.ky *= .94;
            if (pointer) {
                const gap = Math.hypot(pointer.x - d.x, pointer.y - d.y);
                if (gap < reach * 1.5 && gap > 40) { d.x += (pointer.x - d.x) / gap * .6; d.y += (pointer.y - d.y) / gap * .6; }
            }
            if (d.x < 0 || d.x > width) { d.dx *= -1; d.kx *= -1; d.x = Math.min(width, Math.max(0, d.x)); }
            if (d.y < 0 || d.y > height) { d.dy *= -1; d.ky *= -1; d.y = Math.min(height, Math.max(0, d.y)); }
        });
        return form;
    };
    const draw = (form) => {
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color;
        const used = form ? form.points.length : 0;
        dots.forEach((a, i) => {
            ctx.globalAlpha = i < used ? 1 : .6;
            ctx.fillRect(a.x - a.size / 2, a.y - a.size / 2, a.size, a.size);
            if (i < used) return;
            for (const b of dots.slice(i + 1)) {
                const gap = Math.hypot(a.x - b.x, a.y - b.y);
                if (gap < link) line(a, b, (form ? .2 : .45) * (1 - gap / link));
            }
            if (pointer) {
                const gap = Math.hypot(a.x - pointer.x, a.y - pointer.y);
                if (gap < reach * 1.5) line(a, pointer, .8 * (1 - gap / (reach * 1.5)));
            }
        });
        form?.edges.forEach(([a, b]) => line(dots[a], dots[b], .6));
        if (shape === 'activity' && pointer && pointer.y > skyTop && pointer.y < skyBottom) {
            const gapTo = (d) => Math.abs(d.x - pointer.x);
            const near = dots.slice(0, used).reduce((a, b) => (gapTo(b) < gapTo(a) ? b : a));
            const day = days[dots.indexOf(near)];
            const left = near.x < width / 2;
            line(near, { x: near.x, y: skyBottom - 12 }, .6);
            ctx.globalAlpha = 1;
            ctx.font = '14px Plex, monospace';
            ctx.textAlign = left ? 'left' : 'right';
            ctx.fillText(`${day.date} / ${day.count}`, near.x + (left ? 8 : -8), skyBottom - 14);
        }
    };
    const redraw = () => draw(step(still ? 1 : 0));

    const show = (name) => {
        // dots the new shape does not need spread out instead of staying in the old one
        if (shape !== name && !still) for (const d of dots) { d.kx += (Math.random() - .5) * 12; d.ky += (Math.random() - .5) * 12; }
        shape = name;
        for (const s of sparks) s.classList.toggle('lit', s.dataset.shape === name);
        if (still) redraw();
    };
    const sparks = [...stage.querySelectorAll('.spark')];
    for (const spark of sparks) {
        const name = spark.dataset.shape;
        spark.addEventListener('pointerenter', () => show(name));
        spark.addEventListener('focus', () => show(name));
        spark.addEventListener('pointerleave', () => show(pinned));
        spark.addEventListener('blur', () => show(pinned));
        spark.addEventListener('click', () => show(pinned = name));
    }

    const at = (e) => {
        const box = canvas.getBoundingClientRect();
        return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    stage.addEventListener('pointermove', (e) => { pointer = at(e); if (still) redraw(); });
    stage.addEventListener('pointerleave', () => { pointer = null; if (still) redraw(); });
    stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('a, button')) return;
        show(pinned = null);
        if (still) return;
        const hit = at(e);
        for (const d of dots) {
            const gap = Math.hypot(d.x - hit.x, d.y - hit.y) || 1;
            const push = Math.max(0, 14 - gap / 25);
            d.kx += (d.x - hit.x) / gap * push;
            d.ky += (d.y - hit.y) / gap * push;
        }
    });

    const fit = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        for (const d of dots) { d.x *= w / width; d.y *= h / height; }
        width = w;
        height = h;
        // narrow skies are crowded: shorter links keep the free dots from knotting
        link = Math.min(reach, w / 7);
        // shapes stay between the top links and the first line of text
        const links = stage.querySelector('.strip');
        const pulse = stage.querySelector('.pulse');
        skyTop = Math.max(...[links, pulse].map((el) => (el ? el.offsetTop + el.offsetHeight : 0)));
        skyBottom = hello.offsetTop + hello.firstElementChild.offsetTop;
        canvas.width = w * devicePixelRatio;
        canvas.height = h * devicePixelRatio;
        ctx.scale(devicePixelRatio, devicePixelRatio);
        redraw();
    };
    fit();
    const resized = new ResizeObserver(fit);
    resized.observe(canvas);
    resized.observe(hello);
    const move = () => { draw(step(.08)); requestAnimationFrame(move); };
    if (!still) requestAnimationFrame(move);
    else new MutationObserver(redraw).observe(root, { attributeFilter: ['data-theme'] });
}

// ---- contact form
const form = byId('contact-form');
if (form) {
    const text = JSON.parse(form.dataset.messages);
    const status = byId('form-status');
    const button = form.querySelector('[type="submit"]');
    const label = button.firstElementChild;
    const idle = label.textContent;

    const url = new URL(location);
    if (url.searchParams.get('success') === 'true') {
        status.textContent = text.successRedirect;
        url.searchParams.delete('success');
        history.replaceState({}, '', url);
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        button.disabled = true;
        label.textContent = text.sending;
        try {
            const reply = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
            if (!reply.ok) throw new Error(reply.status);
            label.textContent = text.sent;
            status.textContent = text.success;
            form.reset();
        } catch {
            label.textContent = text.failed;
            status.textContent = text.error;
        }
        button.disabled = false;
        setTimeout(() => { label.textContent = idle; }, 4000);
    });
}

for (const img of document.images) {
    const broken = () => { img.style.visibility = 'hidden'; };
    if (img.complete && !img.naturalWidth && img.loading !== 'lazy') broken();
    else img.addEventListener('error', broken);
}
