// Turns text into SVG outlines so the graphics look the same on every
// device, whatever fonts it has. Each glyph is defined once and reused.
import opentype from 'opentype.js';
import { readFileSync } from 'node:fs';

// Fonts come from the @fontsource npm packages (Manrope and JetBrains Mono, both under the SIL Open Font License).
const load = (pkg, name) => {
  const file = readFileSync(new URL(`../node_modules/@fontsource/${pkg}/files/${name}`, import.meta.url));
  return opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
};

const FONTS = {
  sans: load('manrope', 'manrope-latin-500-normal.woff'),
  sansBold: load('manrope', 'manrope-latin-700-normal.woff'),
  mono: load('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff'),
};

const r2 = (n) => Math.round(n * 100) / 100;

export class TextSet {
  constructor() {
    this.defs = new Map();
  }

  // Width of a string in px, including tracking (in em).
  measure(str, { font = 'sans', size = 14, tracking = 0 } = {}) {
    return this.layout(str, { font, size, tracking }).width;
  }

  layout(str, { font, size, tracking }) {
    const f = FONTS[font];
    const scale = size / f.unitsPerEm;
    const glyphs = f.stringToGlyphs(str);
    let x = 0;
    const placed = [];
    glyphs.forEach((g, i) => {
      if (g.index === 0 && str[i] !== ' ') {
        throw new Error(`Font "${font}" has no glyph for "${str[i]}" in "${str}"`);
      }
      placed.push({ g, x });
      let adv = g.advanceWidth * scale;
      if (i < glyphs.length - 1) {
        adv += f.getKerningValue(g, glyphs[i + 1]) * scale + tracking * size;
      }
      x += adv;
    });
    return { placed, width: x, f };
  }

  // Returns an SVG fragment for one line of text. anchor: start | middle | end.
  text(str, { x = 0, y = 0, font = 'sans', size = 14, tracking = 0, fill = '#fff', anchor = 'start', opacity } = {}) {
    const { placed, width } = this.layout(str, { font, size, tracking });
    const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    const uses = [];
    for (const { g, x: gx } of placed) {
      if (!g.path || g.path.commands.length === 0) continue;
      const key = `${font}-${size}-${g.index}`;
      if (!this.defs.has(key)) {
        const id = `g${this.defs.size.toString(36)}`;
        const d = g.getPath(0, 0, size).toPathData(2);
        this.defs.set(key, { id, d });
      }
      uses.push(`<use href="#${this.defs.get(key).id}" x="${r2(x0 + gx)}"/>`);
    }
    const op = opacity == null ? '' : ` opacity="${opacity}"`;
    return `<g fill="${fill}"${op} transform="translate(0 ${r2(y)})">${uses.join('')}</g>`;
  }

  // Breaks text into lines no wider than maxWidth.
  wrap(str, { font = 'sans', size = 14, tracking = 0, maxWidth }) {
    const words = str.split(/\s+/);
    const lines = [];
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && this.measure(next, { font, size, tracking }) > maxWidth) {
        lines.push(line);
        line = w;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  // Shortens text with "…" until it fits maxWidth.
  fit(str, { font = 'sans', size = 14, tracking = 0, maxWidth }) {
    if (this.measure(str, { font, size, tracking }) <= maxWidth) return str;
    let s = str;
    while (s.length > 1 && this.measure(`${s}…`, { font, size, tracking }) > maxWidth) s = s.slice(0, -1).trimEnd();
    return `${s}…`;
  }

  defsMarkup() {
    return [...this.defs.values()].map(({ id, d }) => `<path id="${id}" d="${d}"/>`).join('');
  }
}
