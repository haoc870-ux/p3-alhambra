// Original motion for Little Book of Alhambra — designed and coded by Carol Hao.
// Every shape below is drawn in code (SVG): no third-party video or animation is used.
(() => {
const NS = 'http://www.w3.org/2000/svg';
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const span = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (parent) parent.append(node);
  return node;
}
function svgRoot(host, w, h, fit = 'xMidYMid meet') {
  const svg = el('svg', {viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: fit, class: 'om-svg', 'aria-hidden': 'true', focusable: 'false'});
  host.append(svg);
  return svg;
}

/* ---------- Four-leaf motif: four overlapping lobes, a beaded edge ---------- */
// Unit geometry: lobe centres at distance D, lobe radius R. Overall half-width ≈ D + R.
const D = .36, R = .30;
const CUSP = D / Math.SQRT2 + Math.sqrt(R * R - D * D / 2); // distance of the inner notches
const LOBE_HALF = Math.atan2(CUSP / Math.SQRT2, CUSP / Math.SQRT2 - D); // half-angle of each lobe arc
function cloverPath(s) {
  let d = '';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, cx = D * s * Math.cos(a), cy = D * s * Math.sin(a), r = R * s;
    const a0 = a - LOBE_HALF, a1 = a + LOBE_HALF;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    d += (i ? 'L' : 'M') + x0.toFixed(2) + ' ' + y0.toFixed(2) + `A${r.toFixed(2)} ${r.toFixed(2)} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  return d + 'Z';
}
function beadPoints(s, perLobe = 10, out = .045) {
  const pts = [];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, cx = D * s * Math.cos(a), cy = D * s * Math.sin(a), r = (R + out) * s;
    for (let j = 0; j < perLobe; j++) {
      const b = a - LOBE_HALF * .93 + (2 * LOBE_HALF * .93) * (j + .5) / perLobe;
      pts.push([cx + r * Math.cos(b), cy + r * Math.sin(b)]);
    }
  }
  return pts;
}
// A complete motif drawn at unit size 100; scale it with a transform.
function motif(parent, {stone = '#f3eee3', frame = '#caa24f', bead = '#d9b765', beads = true} = {}) {
  const g = el('g', {class: 'om-motif'}, parent);
  el('path', {d: cloverPath(100), fill: frame}, g);
  el('path', {d: cloverPath(86), fill: stone, class: 'om-stone'}, g);
  if (beads) { const bg = el('g', {fill: bead}, g); for (const [x, y] of beadPoints(100)) el('circle', {cx: x.toFixed(2), cy: y.toFixed(2), r: 3.6}, bg); }
  return g;
}

/* ---------- Butterfly: drawn from simple curves, wings fold around the body ---------- */
const FORE = 'M0 -4C8 -26 30 -40 46 -34C52 -20 40 -4 2 2Z';
const HIND = 'M1 2C20 4 36 16 30 32C20 40 8 26 1 6Z';
function butterfly(parent, {color = '#3f67a6', edge = '#203c6b', tint = '#9bb8e2', flap = 'om-flap'} = {}) {
  const g = el('g', {class: 'om-butterfly'}, parent);
  const body = el('g', {class: 'om-butterfly-body'}, g);
  for (const side of [-1, 1]) {
    const wing = el('g', {class: `om-wing ${flap}`, transform: `scale(${side} 1)`}, body);
    const inner = el('g', {class: 'om-wing-inner'}, wing);
    el('path', {d: HIND, fill: color, stroke: edge, 'stroke-width': 1.2}, inner);
    el('path', {d: FORE, fill: color, stroke: edge, 'stroke-width': 1.2}, inner);
    el('path', {d: 'M4 -4C14 -16 26 -24 38 -28', fill: 'none', stroke: tint, 'stroke-width': 2, opacity: .7, 'stroke-linecap': 'round'}, inner);
  }
  el('ellipse', {cx: 0, cy: 2, rx: 2.6, ry: 15, fill: edge}, body);
  el('path', {d: 'M-1 -12Q-5 -24 -12 -28M1 -12Q5 -24 12 -28', fill: 'none', stroke: edge, 'stroke-width': 1.2, 'stroke-linecap': 'round'}, body);
  return g;
}
// A soft shadow cast by the butterfly on the surface below it.
function shadow(parent, blurId) {
  const g = el('g', {class: 'om-shadow', filter: `url(#${blurId})`}, parent);
  const b = butterfly(g, {color: '#20261f', edge: '#20261f', tint: '#20261f'});
  return g;
}
function blur(svg, id, amount) {
  const defs = svg.querySelector('defs') || el('defs', {}, svg);
  const f = el('filter', {id, x: '-50%', y: '-50%', width: '200%', height: '200%'}, defs);
  el('feGaussianBlur', {stdDeviation: amount}, f);
}
function place(node, x, y, rot = 0, sx = 1, sy = sx) {
  node.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
}

/* ---------- A small timeline player: plays while visible, rests when reduced motion is on ---------- */
let uid = 0;
function player(host, {duration, loop = false, autoplay = true, threshold = .2, render}) {
  let t = 0, last = 0, raf = 0, playing = false, visible = false;
  const api = {
    get time() { return t; }, duration,
    play() { if (reducedQuery.matches) { t = duration; render(t); host.dispatchEvent(new Event('motionend')); return; }
      if (playing) return; playing = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    pause() { playing = false; cancelAnimationFrame(raf); },
    reset() { api.pause(); t = 0; render(0); },
    seek(x) { t = x; render(t); }
  };
  function frame(now) {
    if (!playing) return;
    t += Math.min(.1, (now - last) / 1000); last = now;
    if (t >= duration) {
      if (loop) t %= duration;
      else { t = duration; render(t); playing = false; host.dispatchEvent(new Event('motionend')); return; }
    }
    render(t); raf = requestAnimationFrame(frame);
  }
  render(reducedQuery.matches && !loop ? duration : (reducedQuery.matches ? duration * .6 : 0));
  if (autoplay && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => entries.forEach(e => {
      visible = e.isIntersecting;
      if (visible && !reducedQuery.matches && (loop || t < duration)) api.play(); else api.pause();
    }), {threshold}).observe(host);
  }
  reducedQuery.addEventListener('change', () => { if (reducedQuery.matches) { api.pause(); render(loop ? duration * .6 : duration); } else if (visible && autoplay) api.play(); });
  host.motion = api;
  return api;
}

/* ---------- 1. Chapter divider: a butterfly and its shadow above a few blades of grass ---------- */
function grassBlade(parent, x, h, lean, color) {
  const p = el('path', {d: `M${x - 3} 236Q${x + lean * .4} ${236 - h * .55} ${x + lean} ${236 - h}Q${x + lean * .35 + 2} ${236 - h * .5} ${x + 3} 236Z`, fill: color}, parent);
  return p;
}
function chapterDivider(host) {
  const svg = svgRoot(host, 420, 236);
  const id = 'om-blur-' + (++uid); blur(svg, id, 3.2);
  const ground = el('g', {}, svg);
  const blades = [[150, 92, -12, '#7f9e74'], [166, 128, 6, '#5f8457'], [181, 74, 14, '#93b087'], [236, 104, -8, '#6d9063'], [252, 140, 10, '#567c4f'], [268, 84, 18, '#88a77d']]
    .map(([x, h, l, c]) => { const node = el('g', {}, ground); grassBlade(node, x, h, l, c); return {node, x}; });
  const shadows = [shadow(svg, id), shadow(svg, id)];
  const flies = [butterfly(svg), butterfly(svg, {color: '#e6b0a0', edge: '#a8685a', tint: '#f6d6cc', flap: 'om-flap om-flap--slow'})];
  return player(host, {duration: 16, loop: true, render(t) {
    blades.forEach((b, i) => b.node.setAttribute('transform', `rotate(${(Math.sin(t * 1.1 + i * .9) * 2.4).toFixed(2)} ${b.x} 236)`));
    flies.forEach((f, i) => {
      const w = TAU / 16, ph = i * 2.6;
      const x = 210 + Math.sin(w * t + ph) * (150 - i * 30);
      const y = 92 + i * 18 + Math.sin(2 * w * t + ph * 1.3) * 34;
      const dx = Math.cos(w * t + ph), rot = dx * 14 + Math.cos(2 * w * t + ph) * 6;
      const sc = i ? .42 : .5;
      place(f, x, y, rot, sc);
      const lift = (y - 40) / 140; // nearer the ground: sharper, darker shadow
      place(shadows[i], x + 16 - lift * 6, 222, rot * .6, sc * .95, sc * .32);
      shadows[i].style.opacity = (.12 + lift * .16).toFixed(3);
    });
  }});
}

function mount(selector, build) {
  document.querySelectorAll(selector).forEach(host => { if (!host.motion) build(host); });
}
function boot() {
  mount('[data-divider-motion]', chapterDivider);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once: true}); else boot();
window.OriginalMotion = {boot};
})();
