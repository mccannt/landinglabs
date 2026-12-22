// Ferry crosses the header cable as the page scrolls.
const ferry = document.querySelector('.cable svg');
let queued = false;
function cross() {
  queued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const t = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  ferry.style.transform = `translateX(${t * (document.documentElement.clientWidth - ferry.clientWidth)}px)`;
}
function queue() { if (!queued) { queued = true; requestAnimationFrame(cross); } }
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
cross();

// On small screens the riverbank scene sits under the text as a square, framed on the ferry and the lab.
// On wide, short windows it is cropped from the bottom, which keeps the river below the text.
const river = document.querySelector('.river');
const scene = river.querySelector('.scene');
const small = matchMedia('(max-width:860px)');
function frame() {
  scene.setAttribute('viewBox', small.matches ? '605 0 900 900' : '0 0 1600 900');
  scene.setAttribute('preserveAspectRatio', small.matches ? 'xMidYMid slice' : 'xMidYMin slice');
}
small.addEventListener('change', frame);
frame();

// Christmas lights on the ferry and a wreath on the sign, from December 1 to January 6.
const today = new Date();
const festive = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6);
document.documentElement.classList.toggle('festive', festive);

// Light snow over the hero and the river on the same dates. It falls behind the text, stops when its
// section is off screen, and never runs for visitors who ask for reduced motion.
const still = matchMedia('(prefers-reduced-motion:reduce)');
function snowOn(hero) {
  const snow = document.createElement('canvas');
  snow.className = 'snow';
  snow.setAttribute('aria-hidden', 'true');
  hero.append(snow);
  const ctx = snow.getContext('2d');
  let w = 0, h = 0, flakes = [], frameId = 0, last = 0, visible = false;

  // depth runs from 0 (far: small, slow, faint) to 1 (near)
  const flake = () => {
    const depth = Math.random() ** 2;
    return { x: Math.random() * w, y: Math.random() * h, depth, r: 0.7 + depth * 1.7, fall: 16 + depth * 34, sway: Math.random() * 6.28 };
  };
  const draw = now => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#eef3fb';
    for (const f of flakes) {
      f.y += f.fall * dt;
      f.sway += dt * 0.8;
      f.x += (5 + f.depth * 8 + Math.sin(f.sway) * 9) * dt;
      if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      if (f.x > w + 4) f.x = -4;
      ctx.globalAlpha = (0.35 + f.depth * 0.45) * Math.min(1, (h - f.y) / (h * 0.18) + 0.1);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.29);
      ctx.fill();
    }
    frameId = requestAnimationFrame(draw);
  };
  const update = () => {
    cancelAnimationFrame(frameId);
    ctx.clearRect(0, 0, w, h);
    if (visible && !still.matches) { last = performance.now(); frameId = requestAnimationFrame(draw); }
  };
  new ResizeObserver(() => {
    const scale = Math.min(2, devicePixelRatio || 1);
    const count = Math.round(Math.min(130, hero.clientWidth * hero.clientHeight / 9500));
    flakes.forEach(f => { f.x *= hero.clientWidth / (w || 1); f.y *= hero.clientHeight / (h || 1); });
    w = hero.clientWidth;
    h = hero.clientHeight;
    snow.width = w * scale;
    snow.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    flakes.length = Math.min(flakes.length, count);
    while (flakes.length < count) flakes.push(flake());
  }).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(hero);
  still.addEventListener('change', update);
}
if (festive) document.querySelectorAll('.hero, .river').forEach(snowOn);

// Mark the nav link for the section in view; its orange brackets stay on.
const links = new Map([...document.querySelectorAll('#site-nav a')].map(a => [a.hash.slice(1), a]));
const spy = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    links.forEach(a => a.removeAttribute('aria-current'));
    links.get(e.target.id)?.setAttribute('aria-current', 'true');
  }
}, { rootMargin: '-45% 0px -50% 0px' });
// Every section is watched, so the mark clears on sections with no link of their own.
document.querySelectorAll('main > section').forEach(s => spy.observe(s));

// Small screens: the nav opens as a full-screen menu.
const menu = document.querySelector('.menu');
const nav = document.querySelector('#site-nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
});
matchMedia('(min-width:861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

// Hull built from horizontal slices. z runs from 0 (keel) to 1 (deck).
const LAYERS = 28;
const stack = document.querySelector('#stack');
const slider = document.querySelector('#layer');
const readout = document.querySelector('#readout');

function slice(z) {
  const bow = 0.74 + 0.26 * z ** 0.8;
  const stern = -(0.86 + 0.1 * z);
  const beam = 0.3 * (0.06 + 0.94 * z ** 0.6);
  const transom = 0.62 * z ** 1.4;
  const side = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44;
    const run = transom + (1 - transom) * Math.sin(Math.min(1, t / 0.48) * Math.PI / 2);
    side.push([stern + (bow - stern) * t, beam * run * Math.max(0, 1 - t ** 2.8) ** 0.85]);
  }
  const all = side.concat(side.slice().reverse().map(([x, y]) => [x, -y]));
  return all.map(([x, y]) => [
    400 + x * 345 + y * 250,
    325 - x * 95 + y * 330 - z * 210,
  ].map(n => n.toFixed(1)).join()).join(' ');
}
const slices = Array.from({ length: LAYERS }, (_, i) => slice((i + 1) / LAYERS));

function build() {
  const n = Number(slider.value);
  stack.innerHTML = slices.map((points, i) => {
    if (i < n - 1) return `<polygon points="${points}"/>`;
    if (i === n - 1) return `<polygon class="top" points="${points}"/><polygon class="infill" points="${points}"/>`;
    return i === LAYERS - 1 ? `<polygon class="ghost" points="${points}"/>` : '';
  }).join('');
  readout.textContent = `${n} of ${LAYERS}`;
  slider.setAttribute('aria-valuetext', `Layer ${n} of ${LAYERS}`);
}
slider.max = LAYERS;
slider.addEventListener('input', build);
build();

// Bench: three simple shapes drawn in isometric from the slider values, all in millimetres.
// Each dial is [key, label, min, max, start].
const SHAPES = {
  bracket: {
    name: 'L-shaped bracket, two 5 mm holes',
    dials: [['l', 'Length', 30, 150, 84], ['h', 'Height', 30, 150, 70], ['w', 'Width', 16, 80, 52], ['t', 'Thickness', 2, 12, 6]],
    volume: ({ l, h, w, t }) => (l + h - t) * w * t - 2 * Math.PI * 2.5 ** 2 * t,
  },
  box: {
    name: 'Box, open on top',
    dials: [['l', 'Length', 30, 150, 100], ['h', 'Height', 15, 120, 45], ['w', 'Width', 30, 150, 70], ['t', 'Wall', 1, 6, 3]],
    volume: ({ l, h, w, t }) => l * w * h - (l - 2 * t) * (w - 2 * t) * (h - t),
  },
  spacer: {
    name: 'Round spacer',
    dials: [['d', 'Diameter', 12, 120, 40], ['h', 'Height', 2, 100, 24], ['b', 'Hole', 2, 100, 16]],
    volume: ({ d, h, b }) => Math.PI / 4 * (d * d - b * b) * h,
  },
};
const PLA = 1.24; // grams per cubic centimetre
const bench = document.querySelector('.bench');
const drawing = document.querySelector('#drawing');
const dials = document.querySelector('#sliders');
const sizes = Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, Object.fromEntries(s.dials.map(d => [d[0], d[4]]))]));

const picked = name => bench.querySelector(`input[name=${name}]:checked`).value;
const size = mm => picked('unit') === 'in' ? (mm / 25.4).toFixed(2) : String(mm);

function drawPart(kind, v) {
  const W = drawing.clientWidth, H = drawing.clientHeight;
  if (!W || !H) return;
  const X = 0.866, Y = 0.5;
  const iso = (x, y, z) => [(x + y) * X, (x - y) * Y - z];
  const depth = kind === 'spacer' ? 0 : v.w;
  const rx = kind === 'spacer' ? v.d / 2 * 1.2247 : 0, ry = kind === 'spacer' ? v.d / 2 * 0.7071 : 0;
  const box = kind === 'spacer' ? [-rx, -v.h - ry, rx, ry] : [0, -depth * Y - v.h, (v.l + depth) * X, v.l * Y];
  const pad = W < 480 ? [54, 48] : [90, 64];
  const k = Math.min((W - 2 * pad[0]) / (box[2] - box[0]), (H - 2 * pad[1]) / (box[3] - box[1]), 5);
  const ox = W / 2 - k * (box[0] + box[2]) / 2, oy = H / 2 - k * (box[1] + box[3]) / 2;
  const at = ([x, y]) => [ox + x * k, oy + y * k];
  const p = (x, y, z) => at(iso(x, y, z));
  const str = pts => pts.map(q => q.map(n => n.toFixed(1)).join()).join(' ');
  const face = (cls, ...pts) => `<polygon class="${cls}" points="${str(pts.map(q => p(...q)))}"/>`;
  const line = (...pts) => `<polyline class="l" points="${str(pts.map(q => p(...q)))}"/>`;
  // Dimension line from a to b, pushed off the part by (dx, dy) pixels, with its label a little further out.
  const dim = (a, b, dx, dy, label) => {
    const [x1, y1, x2, y2] = [a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy];
    const u = Math.hypot(dx, dy), g = 14 / u;
    const len = Math.hypot(x2 - x1, y2 - y1) || 1, ex = (x2 - x1) / len, ey = (y2 - y1) / len;
    const tip = (x, y, s) => len < 18 ? `M${x - 4} ${y + 4}l8 -8` : `M${x + s * (ex * 8 - ey * 3)} ${y + s * (ey * 8 + ex * 3)}L${x} ${y}L${x + s * (ex * 8 + ey * 3)} ${y + s * (ey * 8 - ex * 3)}`;
    const anchor = dx < -Math.abs(dy) * 0.6 ? 'end' : dx > Math.abs(dy) * 0.6 ? 'start' : 'middle';
    return `<path class="e" d="M${a}L${x1 + dx * 0.15} ${y1 + dy * 0.15}M${b}L${x2 + dx * 0.15} ${y2 + dy * 0.15}"/><path class="d" d="M${x1} ${y1}L${x2} ${y2}${tip(x1, y1, 1)}${tip(x2, y2, -1)}"/>`
      + `<text x="${(x1 + x2) / 2 + dx * g}" y="${(y1 + y2) / 2 + dy * g + 5}" text-anchor="${anchor}">${label}</text>`;
  };
  const heights = Array.from({ length: 15 }, (_, i) => (i + 1) / 16 * v.h);
  let out = '';
  if (kind === 'spacer') {
    const [cx, bottom] = at([0, 0]), top = bottom - v.h * k, a = rx * k, b = ry * k, m = v.b / v.d;
    const oval = (cls, y, s, extra = '') => `<ellipse class="${cls}" cx="${cx}" cy="${y}" rx="${a * s}" ry="${b * s}" ${extra}/>`;
    out += `<clipPath id="bore">${oval('', top, m)}</clipPath>`
      + `<path class="f" d="M${cx - a} ${top}V${bottom}A${a} ${b} 0 0 0 ${cx + a} ${bottom}V${top}"/>`
      + heights.map(z => `<path class="l" d="M${cx - a} ${bottom - z * k}A${a} ${b} 0 0 0 ${cx + a} ${bottom - z * k}"/>`).join('')
      + oval('f', top, 1) + oval('f', top, m) + `<g clip-path="url(#bore)">${oval('h', bottom, m)}</g>`
      + dim([cx - a, bottom], [cx + a, bottom], 0, b + 24, `⌀ ${size(v.d)}`)
      + dim([cx + a, top], [cx + a, bottom], 24, 0, size(v.h))
      + dim([cx - a * m, top], [cx + a * m, top], 0, -b - 18, `⌀ ${size(v.b)}`);
  } else {
    const { l, h, w, t } = v;
    if (kind === 'bracket') {
      const ring = f => Array.from({ length: 28 }, (_, i) => f(2.5 * Math.cos(i / 28 * 6.2832), 2.5 * Math.sin(i / 28 * 6.2832)));
      out += face('f', [0, 0, h], [t, 0, h], [t, w, h], [0, w, h])
        + face('f', [t, 0, t], [t, w, t], [t, w, h], [t, 0, h])
        + face('f', [t, 0, t], [l, 0, t], [l, w, t], [t, w, t])
        + face('f', [l, 0, 0], [l, w, 0], [l, w, t], [l, 0, t])
        + face('f', [0, 0, 0], [l, 0, 0], [l, 0, t], [t, 0, t], [t, 0, h], [0, 0, h])
        + heights.map(z => z < t ? line([0, 0, z], [l, 0, z], [l, w, z]) : line([0, 0, z], [t, 0, z], [t, w, z])).join('')
        + face('h', ...ring((a, b) => [t, w / 2 + a, (h + t) / 2 + b]))
        + face('h', ...ring((a, b) => [(l + t) / 2 + a, w / 2 + b, t]));
    } else {
      const mouth = [[t, t, h], [l - t, t, h], [l - t, w - t, h], [t, w - t, h]];
      out += `<clipPath id="mouth">${face('', ...mouth)}</clipPath>`
        + face('f', [0, 0, h], [l, 0, h], [l, w, h], [0, w, h]) + face('h', ...mouth)
        + `<g clip-path="url(#mouth)">` + face('h', [t, t, t], [l - t, t, t], [l - t, w - t, t], [t, w - t, t])
        + face('f', [t, t, t], [t, w - t, t], [t, w - t, h], [t, t, h]) + face('f', [t, w - t, t], [l - t, w - t, t], [l - t, w - t, h], [t, w - t, h]) + '</g>'
        + face('f', [0, 0, 0], [l, 0, 0], [l, 0, h], [0, 0, h]) + face('f', [l, 0, 0], [l, w, 0], [l, w, h], [l, 0, h])
        + heights.map(z => line([0, 0, z], [l, 0, z], [l, w, z])).join('');
    }
    out += dim(p(0, 0, 0), p(l, 0, 0), -17, 29, size(l)) + dim(p(l, 0, 0), p(l, w, 0), 17, 29, size(w))
      + dim(p(0, 0, 0), p(0, 0, h), -24, 0, size(h)) + dim(p(0, 0, h), p(t, 0, h), 0, -24, size(t));
  }
  drawing.setAttribute('viewBox', `0 0 ${W} ${H}`);
  drawing.innerHTML = out;
}

function measure() {
  const kind = picked('shape'), unit = picked('unit'), shape = SHAPES[kind], v = sizes[kind];
  // The spacer always keeps at least 1 mm of wall around its hole.
  if (kind === 'spacer') {
    v.b = Math.min(v.b, v.d - 2);
    dials.querySelector('[data-key=b]').value = v.b;
  }
  for (const input of dials.querySelectorAll('input')) {
    const text = `${size(v[input.dataset.key])} ${unit}`;
    input.parentElement.querySelector('output').textContent = text;
    input.setAttribute('aria-valuetext', text);
  }
  const cm3 = shape.volume(v) / 1000;
  const short = n => n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString('en-CA');
  document.querySelector('#r-volume').textContent = unit === 'in' ? `${(cm3 / 16.387).toFixed(2)} in³` : `${short(cm3)} cm³`;
  document.querySelector('#r-weight').textContent = `${short(cm3 * PLA)} g`;
  document.querySelector('#r-layers').textContent = v.h * 5;
  const list = shape.dials.map(([key, label]) => `${label}: ${size(v[key])} ${unit}`);
  drawing.setAttribute('aria-label', `Drawing of the part. ${shape.name}. ${list.join(', ')}`);
  const body = [shape.name, ...list, '', 'What it has to do, and where it will live:', ''].join('\r\n');
  document.querySelector('#send').href = `mailto:hello@landinglabs.ca?subject=${encodeURIComponent('A part I need')}&body=${encodeURIComponent(body)}`;
  drawPart(kind, v);
}
function setShape() {
  const kind = picked('shape');
  dials.innerHTML = SHAPES[kind].dials.map(([key, label, min, max]) =>
    `<div class="dial"><label for="d-${key}">${label}</label><output for="d-${key}"></output><input id="d-${key}" data-key="${key}" type="range" min="${min}" max="${max}" value="${sizes[kind][key]}"></div>`).join('');
  measure();
}
bench.addEventListener('submit', e => e.preventDefault());
bench.addEventListener('input', e => {
  if (e.target.name === 'shape') return setShape();
  if (e.target.dataset.key) sizes[picked('shape')][e.target.dataset.key] = Number(e.target.value);
  measure();
});
new ResizeObserver(measure).observe(drawing);
setShape();
