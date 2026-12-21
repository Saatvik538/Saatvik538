// Builds every graphic the README uses, into ../assets.
//
//   cd tools && npm install
//   npm run build      redraw from the saved data
//   npm run refresh    download the latest commit list first, then redraw
//
// Words and numbers live in content.mjs, travel pins in data/travel.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globe } from './lib/globe.mjs';
import { projectCard, stackCards } from './lib/cards.mjs';
import { aggregate, repoCard, historyCard } from './lib/commits.mjs';
import { projects, stack, repos } from './content.mjs';

const out = resolve(process.argv[2] || fileURLToPath(new URL('../assets', import.meta.url)));
mkdirSync(out, { recursive: true });
const readJson = (name) => JSON.parse(readFileSync(new URL(`./data/${name}`, import.meta.url), 'utf8'));
const save = (name, svg) => writeFileSync(join(out, name), svg.replace(/\n\s*/g, '\n').trim() + '\n');

const travel = readJson('travel.json');
const stats = aggregate(readJson('commits.json'), repos);

// GitHub shows each SVG as an image, so there is one file per color theme.
const globeThemes = {
  dark: { glow: true, colors: { sat: '#bfeaff' } },
  light: {
    glow: false,
    colors: { bezel: 'rgba(31,58,105,.4)', orbit: 'rgba(31,88,140,.55)', sat: '#3fb7ff', rim: 'rgba(31,58,105,.5)' },
  },
};

for (const theme of ['dark', 'light']) {
  const SIZE = 300;
  const title = 'Rotating globe with pins for the places Saatvik has traveled';
  const g = globe({ cx: SIZE / 2, cy: SIZE / 2, R: 100, pins: travel.been, home: travel.home, ...globeThemes[theme] });
  save(
    `globe-${theme}.svg`,
    `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" role="img" aria-label="${title}">
<title>${title}</title>
<style>${g.css}</style>
<defs>${g.defs}</defs>
${g.body}
</svg>`,
  );

  for (const p of projects) save(`${p.file}-${theme}.svg`, projectCard(p, theme));
  for (const s of stackCards(stack, theme)) save(`${s.file}-${theme}.svg`, s.svg);

  // The two commit cards share a height so they line up side by side.
  const byRepo = repoCard(stats, theme);
  const height = Number(byRepo.match(/height="(\d+(?:\.\d+)?)"/)[1]);
  save(`commits-repos-${theme}.svg`, byRepo);
  save(`commits-history-${theme}.svg`, historyCard(stats, theme, height));
}

console.log(`Built ${4 + projects.length * 2 + stack.length * 2 + 2} graphics: ${stats.total} commits in ${stats.repoCount} repositories`);
