// Two commit cards drawn from data/commits.json:
//   1. commits by repository (ranked bars under a total)
//   2. commits per month and by hour of day
import { TextSet } from './svgtext.mjs';
import { THEMES, W, PAD, card, kicker, n1 } from './cards.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ymLabel = (ym) => `${MONTHS[ym % 12]} ${Math.floor(ym / 12)}`;
const period = (a, b) =>
  a === b ? ymLabel(a) : Math.floor(a / 12) === Math.floor(b / 12) ? `${MONTHS[a % 12]} – ${ymLabel(b)}` : `${ymLabel(a)} – ${ymLabel(b)}`;

// Counts per repository, month and hour. Hours and months use the time zone
// stored in each commit; a commit made in the GitHub web editor (stored in
// UTC) borrows the zone of the nearest commit that has one.
export function aggregate(commits, repoInfo, { rows = 6, maxMonths = 60, now = new Date() } = {}) {
  const list = commits
    .map((c) => {
      const m = c.date.match(/([+-])(\d\d):?(\d\d)$/);
      const off = m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
      return { repo: c.repo, t: Date.parse(c.date), off: off || null };
    })
    .sort((a, b) => a.t - b.t);
  const zoned = list.filter((c) => c.off !== null);
  for (const c of list) {
    if (c.off === null) {
      const near = zoned.reduce((best, z) => (!best || Math.abs(z.t - c.t) < Math.abs(best.t - c.t) ? z : best), null);
      c.off = near ? near.off : 0;
    }
    const local = new Date(c.t + c.off * 60000);
    c.ym = local.getUTCFullYear() * 12 + local.getUTCMonth();
    c.hour = local.getUTCHours();
  }

  const byRepo = new Map();
  for (const c of list) {
    const r = byRepo.get(c.repo) || { repo: c.repo, count: 0, first: c.ym, last: c.ym };
    r.count++;
    r.first = Math.min(r.first, c.ym);
    r.last = Math.max(r.last, c.ym);
    byRepo.set(c.repo, r);
  }
  const ranked = [...byRepo.values()].sort((a, b) => b.count - a.count || a.repo.localeCompare(b.repo));
  const top = ranked.slice(0, rows).map((r) => ({
    name: repoInfo[r.repo]?.name || r.repo,
    role: repoInfo[r.repo]?.role || '',
    when: period(r.first, r.last),
    count: r.count,
  }));
  const rest = ranked.slice(rows);
  const other = rest.length ? { repos: rest.length, count: rest.reduce((s, r) => s + r.count, 0) } : null;

  const endYm = Math.max(now.getUTCFullYear() * 12 + now.getUTCMonth(), list[list.length - 1].ym);
  const startYm = Math.max(list[0].ym, endYm - maxMonths + 1);
  const months = Array.from({ length: endYm - startYm + 1 }, (_, i) => ({ ym: startYm + i, count: 0 }));
  for (const c of list) if (c.ym >= startYm) months[c.ym - startYm].count++;
  const hours = Array(24).fill(0);
  for (const c of list) hours[c.hour]++;

  return { total: list.length, repoCount: byRepo.size, firstYm: list[0].ym, top, other, months, hours };
}

// A round gridline value at roughly half the tallest column.
function midTick(max) {
  const raw = max / 2;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).filter((v) => v <= raw).pop();
  return Math.max(1, step);
}

// Columns rising from a baseline: 4px rounded caps, square feet, a 2px gap,
// one gridline, and a number on the tallest columns only.
function columns(t, c, { x0, y0, width, height, values, labels = 1, delay0 = 0 }) {
  const slot = width / values.length;
  const bw = Math.min(24, slot - 2);
  const max = Math.max(...values, 1);
  const plotH = height - 14; // room for a number above the tallest column
  const parts = [];
  const tick = midTick(max);
  const ty = n1(y0 - (tick / max) * plotH) + 0.5;
  parts.push(`<path d="M${x0} ${ty}H${x0 + width}" stroke="${c.line}"/>`);
  parts.push(t.text(String(tick), { x: x0 - 6, y: ty + 3, font: 'mono', size: 8, fill: c.ink3, anchor: 'end' }));
  parts.push(t.text('0', { x: x0 - 6, y: y0 + 3, font: 'mono', size: 8, fill: c.ink3, anchor: 'end' }));

  const cols = values.map((v, i) => {
    const h = v ? Math.max(2, (v / max) * plotH) : 0;
    return { v, i, h, x: x0 + i * slot + (slot - bw) / 2 };
  });
  for (const col of cols) {
    if (!col.h) continue;
    const r = Math.min(4, bw / 2, col.h);
    const top = y0 - col.h;
    const d = `M${n1(col.x)} ${y0}V${n1(top + r)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(r)} ${n1(-r)}h${n1(bw - 2 * r)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(r)} ${n1(r)}V${y0}Z`;
    parts.push(`<path class="col" style="animation-delay:${(delay0 + col.i * 0.012).toFixed(2)}s" d="${d}" fill="${c.series}"/>`);
  }
  // Number the tallest columns, skipping any whose label would touch another.
  const placed = [];
  for (const col of [...cols].sort((a, b) => b.v - a.v).slice(0, labels + 2)) {
    if (placed.length >= labels || col.v < max * 0.08) break;
    const text = String(col.v);
    const w = t.measure(text, { font: 'sansBold', size: 10 });
    const cx = Math.min(Math.max(col.x + bw / 2, x0 + w / 2), x0 + width - w / 2);
    if (placed.some((p) => Math.abs(p.cx - cx) < (p.w + w) / 2 + 4)) continue;
    placed.push({ cx, w });
    parts.push(t.text(text, { x: cx, y: y0 - col.h - 5, font: 'sansBold', size: 10, fill: c.ink, anchor: 'middle' }));
  }
  parts.push(`<path d="M${x0} ${y0 + 0.5}H${x0 + width}" stroke="${c.muted}"/>`);
  return { parts, slot };
}

const GROW = `
.bar,.col{transform-box:fill-box;animation:grow .7s cubic-bezier(.2,.7,.2,1) both}
.bar{transform-origin:left center}
.col{transform-origin:center bottom}
.bar{animation-name:growx}
@keyframes growx{from{transform:scaleX(0)}}
@keyframes grow{from{transform:scaleY(0)}}`;

export function repoCard(stats, theme) {
  const c = THEMES[theme];
  const t = new TextSet();
  const inner = W - PAD * 2;
  const parts = [kicker(t, c, 'COMMITS BY REPOSITORY', 'PUBLIC').markup];

  // The one big number, then what it counts.
  const total = stats.total.toLocaleString('en-US');
  parts.push(t.text(total, { x: PAD - 2, y: 88, font: 'sansBold', size: 48, tracking: -0.03, fill: c.ink }));
  const tx = PAD + t.measure(total, { font: 'sansBold', size: 48, tracking: -0.03 }) + 12;
  parts.push(t.text('public commits', { x: tx, y: 70, font: 'sansBold', size: 13, fill: c.ink }));
  parts.push(t.text(`${stats.repoCount} repositories · since ${ymLabel(stats.firstYm)}`, { x: tx, y: 87, font: 'sans', size: 11.5, fill: c.ink2 }));

  const rows = [...stats.top];
  if (stats.other) rows.push({ name: `${stats.other.repos} other ${stats.other.repos === 1 ? 'repository' : 'repositories'}`, count: stats.other.count, other: true });
  const max = Math.max(...rows.map((r) => r.count));
  let y = 122;
  rows.forEach((r, i) => {
    const value = r.count.toLocaleString('en-US');
    const valueW = t.measure(value, { font: 'sansBold', size: 12.5 });
    const name = t.fit(r.name, { font: 'sansBold', size: 12.5, maxWidth: inner - valueW - 12 });
    const nameW = t.measure(name, { font: 'sansBold', size: 12.5 });
    parts.push(t.text(name, { x: PAD, y, font: 'sansBold', size: 12.5, fill: r.other ? c.ink2 : c.ink }));
    parts.push(t.text(value, { x: W - PAD, y, font: 'sansBold', size: 12.5, fill: c.ink, anchor: 'end' }));
    const sub = [r.role, r.when].filter(Boolean).join(' · ');
    const room = inner - nameW - valueW - 22;
    if (sub && room > 40) parts.push(t.text(t.fit(sub, { font: 'sans', size: 10.5, maxWidth: room }), { x: PAD + nameW + 9, y, font: 'sans', size: 10.5, fill: c.ink3 }));
    // Bar: square at the baseline, rounded at the data end.
    const w = Math.max(4, (r.count / max) * inner);
    const by = y + 7;
    parts.push(`<path class="bar" style="animation-delay:${(0.05 + i * 0.05).toFixed(2)}s" d="M${PAD} ${by}h${n1(w - 3)}a3 3 0 0 1 0 6H${PAD}Z" fill="${r.other ? c.muted : c.series}"/>`);
    y += 29;
  });

  const H = y - 29 + 13 + PAD;
  const said = rows.map((r) => `${r.name} ${r.count}`).join(', ');
  return card({
    H,
    t,
    theme,
    css: GROW,
    title: `${total} public commits in ${stats.repoCount} repositories since ${ymLabel(stats.firstYm)}. ${said}.`,
    body: parts.join('\n'),
  });
}

export function historyCard(stats, theme, H) {
  const c = THEMES[theme];
  const t = new TextSet();
  const x0 = PAD + 22; // room for the gridline numbers
  const width = W - PAD - x0;
  const first = stats.months[0].ym;
  const last = stats.months[stats.months.length - 1].ym;
  const parts = [kicker(t, c, 'COMMIT HISTORY', `${ymLabel(first)} – ${ymLabel(last)}`.toUpperCase()).markup];

  // Split the space under the header between the two charts.
  const free = H - 46 - PAD;
  const hA = Math.round((free - 2 * 34 - 22) * 0.58);
  const hB = free - 2 * 34 - 22 - hA;

  // Chart A: commits per month.
  let y = 60;
  parts.push(t.text('Commits per month', { x: PAD, y, font: 'sansBold', size: 11.5, fill: c.ink }));
  const baseA = y + 8 + hA;
  const peak = stats.months.reduce((a, b) => (b.count > a.count ? b : a));
  const a = columns(t, c, { x0, y0: baseA, width, height: hA, values: stats.months.map((m) => m.count), labels: 3, delay0: 0.1 });
  parts.push(...a.parts);
  // Year labels under each January, and the first month if it has room.
  const marks = [];
  stats.months.forEach((m, i) => {
    if (m.ym % 12 === 0) marks.push({ x: x0 + i * a.slot + a.slot / 2, text: String(m.ym / 12), anchor: 'middle', tick: x0 + i * a.slot });
  });
  const firstText = ymLabel(first);
  const firstW = t.measure(firstText, { font: 'mono', size: 8 });
  if (first % 12 !== 0 && (!marks.length || x0 + firstW + 10 < marks[0].x - 12)) marks.unshift({ x: x0, text: firstText, anchor: 'start' });
  for (const m of marks) {
    if (m.tick) parts.push(`<path d="M${n1(m.tick)} ${baseA + 1}v4" stroke="${c.muted}"/>`);
    parts.push(t.text(m.text, { x: m.x, y: baseA + 15, font: 'mono', size: 8, fill: c.ink3, anchor: m.anchor }));
  }

  // Chart B: commits by hour of day.
  y = baseA + 34 + 12;
  parts.push(t.text('By hour of day', { x: PAD, y, font: 'sansBold', size: 11.5, fill: c.ink }));
  parts.push(t.text('local time', { x: W - PAD, y, font: 'sans', size: 10.5, fill: c.ink3, anchor: 'end' }));
  const baseB = y + 8 + hB;
  const b = columns(t, c, { x0, y0: baseB, width, height: hB, values: stats.hours, labels: 1, delay0: 0.25 });
  parts.push(...b.parts);
  [
    [0, '12am'],
    [6, '6am'],
    [12, '12pm'],
    [18, '6pm'],
  ].forEach(([h, text]) => {
    // The first label starts at the axis; the others sit under their column.
    const x = h === 0 ? x0 : x0 + h * b.slot + b.slot / 2;
    parts.push(t.text(text, { x, y: baseB + 15, font: 'mono', size: 8, fill: c.ink3, anchor: h === 0 ? 'start' : 'middle' }));
  });

  const busiest = stats.hours.indexOf(Math.max(...stats.hours));
  const hourName = (h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
  return card({
    H,
    t,
    theme,
    css: GROW,
    title: `Commits per month from ${ymLabel(first)} to ${ymLabel(last)}: the busiest month is ${ymLabel(peak.ym)} with ${peak.count}. By hour of day, most commits are made around ${hourName(busiest)} local time.`,
    body: parts.join('\n'),
  });
}
