// Card-shaped SVG graphics: project cards and stack cards.
// Every card is 412px wide so two sit side by side in a GitHub README
// and one fills the column on a phone.
import { TextSet } from './svgtext.mjs';

export const W = 412;
export const PAD = 22;

// GitHub shows each SVG as an image, so there is one file per color theme.
export const THEMES = {
  dark: {
    surface: '#070c18',
    border: 'rgba(160,200,255,.18)',
    line: 'rgba(160,200,255,.14)',
    ink: '#eef3ff',
    ink2: '#a9b4cc',
    ink3: '#8290ad',
    accent: '#89e6ff',
    series: '#38a6e0',
    muted: '#56627c',
    award: '#ffb35c',
    chipFill: 'rgba(137,230,255,.06)',
    chipStroke: 'rgba(160,200,255,.2)',
  },
  light: {
    surface: '#ffffff',
    border: '#d0d7de',
    line: '#e3e7ec',
    ink: '#1f2328',
    ink2: '#59636e',
    ink3: '#656d76',
    accent: '#0550ae',
    series: '#0969da',
    muted: '#afb8c1',
    award: '#9a6700',
    chipFill: '#f6f8fa',
    chipStroke: '#d0d7de',
  },
};

export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const n1 = (n) => Math.round(n * 10) / 10;

// Wraps card content in the SVG document and the card outline.
export function card({ H, title, t, theme, css = '', body }) {
  const c = THEMES[theme];
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs>${t.defsMarkup()}</defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="12" fill="${c.surface}" stroke="${c.border}"/>
<path d="M.5 12a11.5 11.5 0 0 1 11.5 -11.5h60" fill="none" stroke="${c.accent}" stroke-opacity=".6"/>
${body}
</svg>`;
}

// A five-point star centered on (cx, cy).
const star = (cx, cy, R, fill) =>
  `<path d="M${Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? R * 0.42 : R;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${n1(cx + r * Math.cos(a))} ${n1(cy + r * Math.sin(a))}`;
  }).join('L')}Z" fill="${fill}"/>`;

// Small uppercase label on the top row of a card, with optional text on the
// right. An award gets a star and the award color. Returns the markup and the
// x where the right-hand text starts.
export function kicker(t, c, left, right, { award = false } = {}) {
  const parts = [t.text(left, { x: PAD, y: 32, font: 'mono', size: 10.5, tracking: 0.16, fill: c.accent })];
  let rightX = W - PAD;
  if (right) {
    const style = { font: 'mono', size: 9, tracking: 0.12 };
    rightX -= t.measure(right, style);
    parts.push(t.text(right, { x: W - PAD, y: 32, ...style, fill: award ? c.award : c.ink3, anchor: 'end' }));
    if (award) {
      rightX -= 14;
      parts.push(star(rightX + 5, 28.6, 5.4, c.award));
    }
  }
  return { markup: parts.join('\n'), rightX };
}

export function projectCard(p, theme) {
  const c = THEMES[theme];
  const t = new TextSet();
  const H = 226;
  const inner = W - PAD * 2;
  const top = kicker(t, c, p.code, p.meta.toUpperCase(), { award: p.award });
  const parts = [top.markup];
  const codeW = t.measure(p.code, { font: 'mono', size: 10.5, tracking: 0.16 });
  parts.push(`<path d="M${n1(PAD + codeW + 12)} 28.5H${n1(top.rightX - 12)}" stroke="${c.line}"/>`);

  let size = 19;
  while (t.measure(p.title, { font: 'sansBold', size, tracking: -0.01 }) > inner) size -= 0.5;
  parts.push(t.text(p.title, { x: PAD, y: 66, font: 'sansBold', size, tracking: -0.01, fill: c.ink }));

  const lines = t.wrap(p.desc, { font: 'sans', size: 12, maxWidth: inner });
  if (lines.length > 3) throw new Error(`Description too long for "${p.title}" (${lines.length} lines)`);
  lines.forEach((line, i) => parts.push(t.text(line, { x: PAD, y: 90 + i * 17, font: 'sans', size: 12, fill: c.ink2 })));

  if (p.stats) {
    const colW = inner / 3;
    p.stats.forEach(([v, label], i) => {
      const x = PAD + i * colW;
      // "~" is drawn smaller and dimmer, in front of the number.
      const approx = v.startsWith('~');
      const dx = approx ? t.measure('~', { font: 'sans', size: 15 }) + 1 : 0;
      if (approx) parts.push(t.text('~', { x, y: 163, font: 'sans', size: 15, fill: c.ink3 }));
      parts.push(t.text(approx ? v.slice(1) : v, { x: x + dx, y: 165, font: 'sansBold', size: 19, tracking: -0.01, fill: c.ink }));
      parts.push(t.text(label.toUpperCase(), { x, y: 180, font: 'mono', size: 8, tracking: 0.1, fill: c.ink3 }));
    });
  } else if (p.note) {
    const y = 168;
    if (p.note.kind === 'award') {
      parts.push(star(PAD + 7.5, y - 5.5, 7.4, c.award));
    } else {
      parts.push(`<circle cx="${PAD + 7.5}" cy="${y - 5.5}" r="7" fill="${c.series}" opacity=".22" class="pulse"/><circle cx="${PAD + 7.5}" cy="${y - 5.5}" r="3.6" fill="${c.series}"/>`);
    }
    parts.push(t.text(p.note.text, { x: PAD + 23, y, font: 'sansBold', size: 15.5, tracking: -0.005, fill: c.ink }));
  }

  parts.push(`<path d="M${PAD} 193.5H${W - PAD}" stroke="${c.line}"/>`);
  const chips = p.chips.join(' · ');
  let chipSize = 9.5;
  while (t.measure(chips, { font: 'mono', size: chipSize }) > inner && chipSize > 8) chipSize -= 0.25;
  if (t.measure(chips, { font: 'mono', size: chipSize }) > inner) throw new Error(`Too many tags for "${p.title}"`);
  parts.push(t.text(chips, { x: PAD, y: 210, font: 'mono', size: chipSize, fill: c.accent }));

  const facts = p.stats ? p.stats.map(([v, l]) => `${v} ${l.toLowerCase()}`).join(', ') : p.note.text;
  return card({
    H,
    t,
    theme,
    title: `${p.title}. ${p.award ? `${p.meta}. ` : ''}${p.desc} ${facts}. Built with ${p.chips.join(', ')}.`,
    css: '.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s ease-in-out infinite}@keyframes pulse{50%{transform:scale(.55);opacity:.5}}',
    body: parts.join('\n'),
  });
}

// Lays out the groups of one stack card and returns its natural height.
function stackLayout(t, c, groups) {
  const inner = W - PAD * 2;
  const parts = [];
  let y = 54;
  for (const [label, items] of groups) {
    parts.push(t.text(label.toUpperCase(), { x: PAD, y, font: 'mono', size: 9, tracking: 0.12, fill: c.ink3 }));
    y += 11;
    let x = PAD;
    for (const item of items) {
      const w = t.measure(item, { font: 'mono', size: 10.5 }) + 16;
      if (x + w > PAD + inner) {
        x = PAD;
        y += 28;
      }
      parts.push(`<rect x="${n1(x)}" y="${y}" width="${n1(w)}" height="22" rx="6" fill="${c.chipFill}" stroke="${c.chipStroke}"/>`);
      parts.push(t.text(item, { x: x + 8, y: y + 15, font: 'mono', size: 10.5, fill: c.ink }));
      x += w + 6;
    }
    y += 22 + 24;
  }
  return { parts, height: y - 24 + PAD };
}

// Both stack cards get the same height so they line up side by side.
export function stackCards(cards, theme) {
  const c = THEMES[theme];
  const laid = cards.map((s) => {
    const t = new TextSet();
    return { s, t, ...stackLayout(t, c, s.groups) };
  });
  const H = Math.max(...laid.map((l) => l.height));
  return laid.map(({ s, t, parts }, i) => ({
    file: s.file,
    svg: card({
      H,
      t,
      theme,
      title: s.groups.map(([label, items]) => `${label}: ${items.join(', ')}`).join('. '),
      body: [kicker(t, c, 'STACK', `${i + 1} / ${cards.length}`).markup, ...parts].join('\n'),
    }),
  }));
}
