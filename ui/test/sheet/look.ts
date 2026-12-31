// Asks the real open databases about real music and prints what a booklet and a photobook would get.
//   npx esbuild ui/test/sheet/look.ts --bundle --platform=node --format=esm --packages=external --outfile=look.mjs
//   node look.mjs "Artist|Album|2026" "Other artist|Album|2019"
import { candidates, nearest, ofEra, sift } from '../../src/media/photos';
import { wider } from '../../src/media/story';
import { who } from '../../src/media/who';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ask = async (u: string) => {
  await wait(2500);
  const r = await fetch(u, { headers: { 'user-agent': 'TAORUS/0.14.1 (unofficial open-source music client)' } });
  console.log('   ', r.status, new URL(u).host, new URL(u).searchParams.get('srsearch') ?? new URL(u).searchParams.get('gsrsearch') ?? new URL(u).searchParams.get('action'));
  if (!r.ok) throw new Error(`busy ${r.status}`);
  const j = await r.json();
  if (j.error) throw new Error(`busy ${j.error.code}`);
  return j;
};
const { JSDOM } = await import('jsdom');
globalThis.DOMParser = new JSDOM('').window.DOMParser;
for (const line of process.argv.slice(2)) {
  const [name, title, y] = line.split('|'), year = Number(y);
  console.log(`\n${line}`);
  try {
    const a = await who('tidal', null, name, ask);
    console.log('  artist', JSON.stringify(a));
    const then = ofEra(sift(await candidates(a, 100, year, ask)), year), any = then.length ? [] : nearest(sift(await candidates(a, 100, null, ask)), year);
    console.log('  photographs of the time', then.length, 'of other years', any.length, [...then, ...any].slice(0, 6).map((p) => `${p.year} ${p.title}`));
    for (const p of (await wider({ title, song: null, who: async () => a, life: true }, ask)).pages) console.log(`  page: ${p.heading}\n    ${p.text}\n    ${p.from}`);
  } catch (e) { console.log('  FAILED', String(e)); }
}
