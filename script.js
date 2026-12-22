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

// On small screens the riverbank scene sits under the headline as a square, framed on the ferry and the lab.
// On wide, short windows it is cropped from the bottom, which keeps the river below the headline.
const hero = document.querySelector('.hero');
const scene = hero.querySelector('.scene');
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
