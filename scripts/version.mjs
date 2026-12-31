// VERSION is the one place where the version is written: MAJOR.MINOR.PATCH.BUILD.
//   node scripts/version.mjs              fails when any file disagrees
//   node scripts/version.mjs set 0.3.2.0  changes it everywhere, never to a used or older one
// Cargo and npm know three numbers only, so they get the build number as 0.3.2+0.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => readFileSync(at(p), 'utf8').replace(/\r\n/g, '\n');
const SHAPE = /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){3}$/;
const semver = (v) => v.replace(/\.(\d+)$/, '+$1');

/** Each place, how to find the version there, and how it is written. */
const PLACES = [
  ['Cargo.toml', /(\[workspace\.package\]\nversion = ")([^"]+)/, semver],
  ['Cargo.lock', /(name = "taorus"\nversion = ")([^"]+)/, semver],
  ['Cargo.lock', /(name = "taorus-core"\nversion = ")([^"]+)/, semver],
  ['package.json', /("version": ")([^"]+)/, semver],
  ['package-lock.json', /("version": ")([^"]+)/, semver],
  ['package-lock.json', /("": \{\n\s+"name": "taorus",\n\s+"version": ")([^"]+)/, semver],
  ['README.md', /(\nVersion )(\d[\d.]*\d)/, String],
  ['docs/IMPLEMENTATION_STATUS.md', /(\nVersion )(\d[\d.]*\d)/, String],
];
const released = () => [...read('CHANGELOG.md').matchAll(/^## (\S+)/gm)].map((m) => m[1]);
const parts = (v) => { const n = v.split('.').map(Number); while (n.length < 4) n.push(0); return n; };
const newer = (a, b) => { const x = parts(a), y = parts(b), i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };

function problems() {
  const v = read('VERSION').trim(), out = [];
  if (!SHAPE.test(v)) return [`VERSION holds "${v}", which is not MAJOR.MINOR.PATCH.BUILD`];
  for (const [file, find, write] of PLACES) {
    if (!existsSync(at(file))) { out.push(`${file} is missing`); continue; }
    const found = read(file).match(find)?.[2];
    if (found !== write(v)) out.push(`${file} says ${found ?? 'nothing'}, expected ${write(v)}`);
  }
  if (JSON.parse(read('src-tauri/tauri.conf.json')).version) out.push('tauri.conf.json has a version of its own. Leave it out, so installers use Cargo.toml');
  const list = released();
  if (list[0] !== v) out.push(`the newest entry in CHANGELOG.md is ${list[0]}, expected ${v}`);
  list.forEach((x, i) => { if (i && !newer(list[i - 1], x)) out.push(`CHANGELOG.md: ${list[i - 1]} must be newer than ${x}`); });
  return out;
}

const [command, wanted] = process.argv.slice(2);
if (command === 'set') {
  const now = read('VERSION').trim();
  if (!SHAPE.test(wanted ?? '')) throw new Error('Use four numbers, such as 0.3.2.0');
  if (!newer(wanted, now) || released().some((r) => !newer(wanted, r))) throw new Error(`${wanted} is not newer than ${now} and everything in CHANGELOG.md`);
  writeFileSync(at('VERSION'), `${wanted}\n`);
  for (const [file, find, write] of PLACES) writeFileSync(at(file), read(file).replace(find, (_, before) => before + write(wanted)));
  console.log(`Now ${wanted}. Add "## ${wanted}" with the reason to the top of CHANGELOG.md.`);
} else {
  const wrong = problems();
  wrong.forEach((w) => console.error(w));
  if (wrong.length) process.exit(1);
  console.log(`Version ${read('VERSION').trim()} everywhere.`);
}
