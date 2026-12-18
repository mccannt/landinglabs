// Ferry crosses the header cable as the page scrolls.
const ferry = document.querySelector('.cable svg');
let queued = false;
function cross() {
  queued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const t = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  ferry.style.transform = `translateX(${t * (document.documentElement.clientWidth - 20)}px)`;
}
function queue() { if (!queued) { queued = true; requestAnimationFrame(cross); } }
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
cross();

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
