// Invented answers of MusicBrainz and Wikipedia, for the invented albums of `mock.ts`.
const names = ['Harbour Lights', 'Slow Meridian', 'Paper Weather', 'North Window', 'Copper Season', 'Everything Nearby', 'Low Tide Radio', 'Glass Orchard', 'Second Shadow', 'The Long Room'];
const person = (type: string, name: string, attributes: string[] = []) => ({ type, attributes, artist: { name } });
const cite = (n: number) => `<sup class="reference"><a href="#cite_note-${n}">[${n}]</a></sup>`;
const html = `<div class="mw-parser-output"><p><b>Copper Season</b> is an invented album by Oda Lindqvist.</p>
<div class="mw-heading mw-heading2"><h2>Background</h2></div><p>After two years of touring, Lindqvist moved to a boathouse on the coast and wrote most of the songs on a borrowed harmonium.${cite(1)} A neighbour's generator can be heard on three of them.${cite(2)} This last sentence names no source.</p>
<div class="mw-heading mw-heading2"><h2>Recording</h2></div><p>The band recorded at night to avoid the ferry horns, using a single eight-track machine that ran slightly slow.${cite(2)} The tapes were later corrected by a quarter tone, which gives the piano its unusual colour.${cite(3)}</p><p>This paragraph is doubted.<sup class="noprint Inline-Template">[citation needed]</sup></p>
<div class="mw-heading mw-heading2"><h2>Reception</h2></div><p>Critics liked it very much indeed, and this section must not be printed in any booklet.${cite(1)}</p>
<ol><li id="cite_note-1"><span class="reference-text">Invented Press, "A winter by the water", 4 March 1997</span></li><li id="cite_note-2"><span class="reference-text">Nobody, A. (2004). The Boathouse Sessions, p. 41</span></li><li id="cite_note-3"><span class="reference-text">Liner notes, Copper Season, Invented Records</span></li></ol></div>`;
/** `?facts=busy`: MusicBrainz turns everybody away, and only the artist has an article. */
export function stories(address: string, busy = false): unknown {
  const u = new URL(address), p = u.searchParams;
  if (busy) {
    if (u.host === 'musicbrainz.org') throw 'The source is busy.';
    if (p.get('list') === 'search') return { query: { search: p.get('srsearch')!.includes('P175') ? [] : [{ title: 'Q2' }] } };
    if (p.get('action') === 'wbgetentities') return { entities: { Q2: { labels: { en: { value: 'Oda Lindqvist' } }, sitelinks: { eswiki: { title: 'Oda Lindqvist' } } } } };
    if (p.get('prop') === 'extracts') return { query: { pages: [{ extract: 'Oda Lindqvist (Visby, 1971) is an invented singer who grew up beside a harbour and sang in a choir of ferry workers. The first record came out in 1997, and the four that followed were all made in the same boathouse.' }] } };
    return { query: { pages: [] } };
  }
  if (u.pathname.endsWith('/url')) return { relations: [{ artist: { id: 'one' } }] };
  if (p.get('action') === 'wbgetentities') return { entities: { Q1: { sitelinks: { enwiki: { title: 'Copper Season' } } } } };
  if (p.get('action') === 'parse') return { parse: { title: 'Copper Season', text: html } };
  if (u.pathname.endsWith('/release-group')) return { 'release-groups': names.map((title, n) => ({ id: `g${n}`, title, 'primary-type': 'Album', 'first-release-date': '1997-03-04', 'artist-credit': [{ artist: { id: 'one', name: 'Any' } }] })) };
  if (u.pathname.endsWith('/release')) return { releases: [{ id: 'r1', date: '1997', media: [{ 'track-count': 10 }] }] };
  if (u.pathname.includes('/release/')) return { id: 'r1', date: '1997', 'label-info': [{ label: { name: 'Invented Records' }, 'catalog-number': 'INV 12' }], relations: [person('producer', 'Marble Kin'), person('photography', 'Ines Calloway')], media: [{ tracks: names.map((title, n) => ({ title, recording: { id: `c${n}`, relations: [{ type: 'recorded at', begin: '1996-11', end: '1997-01', place: { name: 'The Boathouse', area: { name: 'Nowhere' } } }, person('producer', 'Marble Kin'), person('instrument', 'Oda Lindqvist', ['piano', 'harmonium']), person('instrument', 'Tomas Reyes', ['drums (drum set)']), person('vocal', 'Oda Lindqvist'), { type: 'performance', work: { id: `w${n}`, relations: [person('writer', 'Oda Lindqvist')] } }] } })) }] };
  return { relations: u.pathname.includes('/work/') ? [] : [{ type: 'wikidata', url: { resource: 'https://www.wikidata.org/wiki/Q1' } }] };
}
