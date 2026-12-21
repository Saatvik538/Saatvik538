// A rotating dot-matrix globe as plain SVG, so it animates inside a GitHub
// README (no JavaScript runs there).
//
// How the rotation works: seen from the side, a point on a spinning sphere
// slides left and right as R*cos(lat)*sin(angle). All land dots on one line
// of longitude share that angle, so each longitude is a single <path> of
// dots whose shape is animated between "every dot at the left edge of its
// latitude" and "every dot at the right edge" with a sine-shaped easing.
// While the longitude is on the far side its dots are parked outside the
// sphere's clip circle.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';

const D2R = Math.PI / 180;
const r1 = (n) => Math.round(n * 10) / 10;
const dataFile = (name) => fileURLToPath(new URL(`../data/${name}`, import.meta.url));

// Land dots on a staggered grid: { colStep, cols: { "<column index>": [lat, ...] } }.
export function landGrid({ colStep = 1.5, rowStep = 2.7 } = {}) {
  const cache = dataFile(`land-grid-${colStep}-${rowStep}.json`);
  if (existsSync(cache)) return JSON.parse(readFileSync(cache, 'utf8'));
  const topo = JSON.parse(readFileSync(dataFile('countries-110m.json'), 'utf8'));
  const land = feature(topo, topo.objects.land);
  const nCols = Math.round(360 / colStep);
  const cols = {};
  let row = 0;
  for (let lat = -81; lat <= 82; lat += rowStep, row++) {
    // Keep dots evenly spaced as the columns converge toward the poles.
    const n = Math.max(2, Math.round(2 / Math.cos(lat * D2R)));
    const offset = (row % 2) * Math.floor(n / 2);
    for (let k = offset; k < nCols; k += n) {
      if (geoContains(land, [-180 + k * colStep, lat])) (cols[k] ||= []).push(r1(lat));
    }
  }
  const grid = { colStep, cols };
  writeFileSync(cache, JSON.stringify(grid));
  return grid;
}

export function globe({
  cx,
  cy,
  R,
  tilt = 16, // lean of the axis, like a desk globe
  period = 60, // seconds per full turn
  lon0 = -78, // longitude facing the viewer when the page loads
  pins = [],
  home,
  colors = {},
  orbit = true,
  bezel = true,
  glow = true,
}) {
  const c = {
    body0: '#0c1830',
    body1: '#050a16',
    rim: 'rgba(137,230,255,.38)',
    dot: '#78b4d6',
    grid: 'rgba(137,230,255,.13)',
    pin: '#ffb35c',
    home: '#89e6ff',
    sat: '#eef3ff',
    orbit: 'rgba(137,230,255,.3)',
    bezel: 'rgba(160,200,255,.3)',
    ...colors,
  };
  const half = period / 2;
  const mod = (a, n) => ((a % n) + n) % n;
  // Seconds into its cycle for a point at this longitude when the page loads.
  // 0 = left edge, half = right edge, then back across the far side.
  const phase = (lon) => {
    const theta = mod(lon - lon0 + 180, 360) - 180;
    return r1(mod(((theta + 90) / 180) * half, period));
  };
  const amp = (lat) => r1(R * Math.cos(lat * D2R));
  const yOf = (lat) => r1(-R * Math.sin(lat * D2R));

  // One path per longitude. values: left edge -> right edge (front of the
  // sphere), then parked outside the clip circle until it comes round again.
  const SINE = '.3642 0 .6358 1';
  const grid = landGrid();
  const dotMarkup = Object.entries(grid.cols)
    .map(([k, lats]) => {
      const at = (f) => lats.map((lat) => `M${f(lat)} ${yOf(lat)}h0`).join('');
      const left = at((lat) => -amp(lat));
      const right = at((lat) => amp(lat));
      const out = at(() => R * 3);
      const begin = phase(-180 + k * grid.colStep);
      return `<path d="${left}"><animate attributeName="d" dur="${period}s" begin="-${begin}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;.5001;.9999;1" keySplines="${SINE};0 0 1 1;0 0 1 1;0 0 1 1" values="${left};${right};${out};${out};${left}"/></path>`;
    })
    .join('\n');

  const pinCss = [];
  const pinMarkup = [...pins.map((p) => ({ ...p, kind: 'pin' })), ...(home ? [{ ...home, kind: 'home' }] : [])]
    .map((p, i) => {
      const a = amp(p.lat);
      pinCss.push(`.p${i}>*{animation-name:p${i},side}@keyframes p${i}{from{transform:translateX(${-a}px)}to{transform:translateX(${a}px)}}`);
      const col = p.kind === 'home' ? c.home : c.pin;
      const core = p.kind === 'home' ? R * 0.026 : R * 0.018;
      const inner =
        `<circle r="${r1(core * 2.4)}" fill="${col}" opacity=".24"/><circle r="${r1(core)}" fill="${col}"/>` +
        (p.kind === 'home' ? `<circle r="${r1(core * 1.4)}" fill="none" stroke="${col}" stroke-width="1" class="ping"/>` : '');
      return `<g class="p${i}" transform="translate(0 ${yOf(p.lat)})"><g style="animation-delay:-${phase(p.lon)}s">${inner}</g></g>`;
    })
    .join('\n');

  const css = `
.spin>g>*{animation-duration:${half}s,${period}s;animation-timing-function:cubic-bezier(.3642,0,.6358,1),linear;animation-iteration-count:infinite;animation-direction:alternate,normal}
${pinCss.join('')}
.ping{animation:ping 2.8s ease-out infinite}
.front{animation:front 16s linear infinite}
@keyframes side{0%,49.8%{opacity:1}50%,99.8%{opacity:0}100%{opacity:1}}
@keyframes front{0%,49.8%{opacity:0}50%,99.8%{opacity:1}100%{opacity:0}}
@keyframes ping{from{transform:scale(1);opacity:.9}to{transform:scale(4.4);opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation-play-state:paused!important}}`;

  const defs = `
<clipPath id="disc"><circle r="${R}"/></clipPath><radialGradient id="body" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${c.body0}"/><stop offset="1" stop-color="${c.body1}"/></radialGradient>
<radialGradient id="limb" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="${c.body1}" stop-opacity="0"/><stop offset=".9" stop-color="${c.body1}" stop-opacity=".5"/><stop offset="1" stop-color="${c.body1}" stop-opacity=".9"/></radialGradient>
<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset=".62" stop-color="${c.home}" stop-opacity=".16"/><stop offset="1" stop-color="${c.home}" stop-opacity="0"/></radialGradient>`;

  // Lines of longitude: a circle seen edge-on is an ellipse whose width follows |sin(angle)|.
  const rings = [0, 30, 60, 90, 120, 150]
    .map((lon) => {
      const theta0 = lon - lon0;
      const begin = r1(mod((theta0 - 90) / (360 / period), half));
      return `<ellipse ry="${R}" rx="${R}"><animate attributeName="rx" dur="${half}s" begin="-${begin}s" repeatCount="indefinite" values="${R};0;${R}" keyTimes="0;.5;1" calcMode="spline" keySplines=".12 0 .39 0;.61 1 .88 1"/></ellipse>`;
    })
    .join('');
  const lats = [-60, -30, 0, 30, 60].map((lat) => `<path d="M${-amp(lat)} ${yOf(lat)}H${amp(lat)}"/>`).join('');

  // Orbit: the far half is drawn under the sphere, the near half over it.
  const orx = r1(R * 1.36);
  const ory = r1(R * 0.34);
  const orbitPath = `M${-orx} 0A${orx} ${ory} 0 0 1 ${orx} 0A${orx} ${ory} 0 0 1 ${-orx} 0`;
  const sat = (cls) =>
    `<circle r="${r1(R * 0.025)}" fill="${c.sat}"${cls ? ` class="${cls}"` : ''}><animateMotion dur="16s" repeatCount="indefinite" path="${orbitPath}"/></circle>`;
  const orbitBack = orbit
    ? `<g transform="rotate(-24)"><path d="M${-orx} 0A${orx} ${ory} 0 0 1 ${orx} 0" fill="none" stroke="${c.orbit}" stroke-dasharray="2 5"/>${sat('')}</g>`
    : '';
  const orbitFront = orbit
    ? `<g transform="rotate(-24)"><path d="M${orx} 0A${orx} ${ory} 0 0 1 ${-orx} 0" fill="none" stroke="${c.orbit}"/>${sat('front')}</g>`
    : '';

  const rb = R + R * 0.14;
  const bezelMarkup = bezel
    ? `<circle r="${r1(rb)}" fill="none" stroke="${c.bezel}" stroke-width="5" stroke-dasharray="1 ${r1((2 * Math.PI * rb) / 72 - 1)}"/>` +
      `<circle r="${r1(rb)}" fill="none" stroke="${c.bezel}" stroke-width="9" stroke-dasharray="1.4 ${r1((2 * Math.PI * rb) / 12 - 1.4)}"/>`
    : '';

  const body = `
<g transform="translate(${cx} ${cy})">
${glow ? `<circle r="${r1(R * 1.3)}" fill="url(#glow)"/>` : ''}
${bezelMarkup}
${orbitBack}
<circle r="${R}" fill="url(#body)"/>
<g transform="rotate(${tilt})" clip-path="url(#disc)">
<g fill="none" stroke="${c.grid}">${lats}${rings}</g>
<g fill="none" stroke="${c.dot}" stroke-width="${r1(R * 0.0196)}" stroke-linecap="round">
${dotMarkup}
</g>
<g class="spin">
${pinMarkup}
</g>
</g>
<circle r="${R}" fill="url(#limb)"/>
<circle r="${R}" fill="none" stroke="${c.rim}"/>
${orbitFront}
</g>`;

  return { css, defs, body };
}
