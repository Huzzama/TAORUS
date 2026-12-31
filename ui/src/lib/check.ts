// Tries every feature against the real service and writes down what happened.
// The listener starts it. The part that changes an account works only on a
// playlist it made itself, and puts everything else back as it was.
import type { Item, Page, Playback, Queue, Reply, Request } from '../../../shared';
import { completed, releaseOf } from '../media/release';
import { readable } from '../media/shelf.svelte';
import { asError } from './backend';
import { isTrack, sized } from './format';

export interface Step { name: string; result: 'works' | 'failed' | 'skipped'; detail: string }
export interface World { ask(r: Request): Promise<Reply>; playback(): Playback; queue(): Queue; signedIn(): boolean }

export const TEST_PLAYLIST = 'TAORUS test';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function check(world: World, changes: boolean, report: (steps: Step[]) => void): Promise<Step[]> {
  const steps: Step[] = [];
  /** `rare`: many songs have none, so an honest "there is none" is not a fault. */
  const step = async <T>(name: string, run: () => Promise<[T, string]>, rare = false): Promise<T | null> => {
    const from = performance.now();
    let value: T | null = null;
    try {
      const [v, detail] = await run();
      value = v;
      steps.push({ name, result: 'works', detail: `${detail} (${Math.round(performance.now() - from)} ms)` });
    } catch (e) {
      const { kind, message } = asError(e);
      steps.push({ name, result: rare && kind === 'notFound' ? 'skipped' : 'failed', detail: message });
    }
    report([...steps]);
    return value;
  };
  const skip = (name: string, detail: string) => { steps.push({ name, result: 'skipped', detail }); report([...steps]); };
  const need = (ok: unknown, message: string) => { if (!ok) throw message; };
  const until = async (test: () => boolean, message: string, ms = 8000) => {
    for (const end = Date.now() + ms; !test(); await wait(150)) if (Date.now() > end) throw message;
  };
  const page = async (r: Request): Promise<Page> => {
    const a = await world.ask(r);
    if (a.type !== 'page') throw 'No page came back.';
    return a.page;
  };
  const items = (p: Page) => p.sections.flatMap((s) => s.items);
  const sum = (p: Page) => `${p.sections.length} sections, ${items(p).length} items${p.more ? ', more to load' : ''}`;
  const browse = (name: string, r: Request) => step(name, async () => { const p = await page(r); need(items(p).length, p.message ?? 'The page was empty.'); return [p, sum(p)]; });

  // Browsing
  const home = await browse('Home', { op: 'home' });
  await step('Suggestions while typing', async () => {
    const r = await world.ask({ op: 'suggest', query: 'daft pu' });
    if (r.type !== 'suggestions') throw 'No suggestions came back.';
    const { searches, items: hits } = r.suggestions;
    need(searches.length + hits.length, 'The list was empty.');
    return [null, `${searches.length} searches, ${hits.length} direct matches`];
  });
  await browse('Explore', { op: 'explore' });
  const found = await browse('Search', { op: 'search', query: 'Daft Punk Discovery', filter: null });
  const results = found ? items(found) : [];
  const album = results.find((i) => i.kind === 'album'), artist = results.find((i) => i.kind === 'artist' && i.title === 'Daft Punk') ?? results.find((i) => i.kind === 'artist');
  const songs = results.filter((i) => i.kind === 'track' && i.play);
  const albumPage = album ? await browse('Album page', { op: 'open', item: album }) : (skip('Album page', 'The search showed no album.'), null);
  const artistPage = artist ? await browse('Artist page', { op: 'open', item: artist }) : (skip('Artist page', 'The search showed no artist.'), null);
  // What records, booklets and posters need.
  if (albumPage) {
    await step('Album facts for records', async () => {
      const song = items(albumPage).find(isTrack);
      need(song, 'The album lists no songs.');
      const r = completed(releaseOf('tidal', { ...song!, album: { name: album!.title, id: album!.id } }), albumPage);
      const said = [r.year && 'year', r.label && 'label', r.copyright && 'copyright', r.about && 'description'].filter(Boolean);
      return [null, `${r.tracks.length} songs. The service gave ${said.length ? said.join(', ') : 'no year, label or description'}`];
    });
  }
  const cover = album?.artwork ?? songs[0]?.artwork;
  if (cover) {
    await step('Cover on a record', async () => {
      const img = await readable(sized(cover, 640)!).catch((e) => { throw `It did not load, so sleeves carry the name instead. ${asError(e).message}`; });
      const c = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d')!;
      c.drawImage(img, 0, 0, 8, 8);
      return [null, `${img.width} pixels wide, readable, ${new Set(c.getImageData(0, 0, 8, 8).data).size} different values`];
    });
  }
  await step('3D drawing', async () => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) throw 'WebGL 2 is not there, so covers stay flat.';
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return [null, name];
  });
  const all = [...(artistPage?.sections ?? []), ...(home?.sections ?? [])].find((s) => s.all)?.all;
  if (all) await browse('Show all', { op: 'open', item: all });
  else skip('Show all', 'No section offered a longer list.');

  const tracks = [...(albumPage ? items(albumPage).filter((i) => i.kind === 'track') : []), ...songs];
  const [a, b, c] = tracks;

  // Playing
  if (a && b && c) {
    await step('Play from an album', async () => {
      await world.ask({ op: 'playItem', item: a, shuffle: false });
      await until(() => world.playback().item?.id === a.id && world.playback().status === 'playing' && !world.playback().advert && world.playback().position > 0.5, 'The song did not start.', 45_000);
      return [null, `${world.playback().preview ? '30-second sample only, ' : ''}${world.playback().quality ?? 'no quality shown'}, ${Math.round(world.playback().duration)} s long`];
    });
    if (world.playback().qualities?.length > 1 && !world.playback().preview) {
      await step('Audio quality', async () => {
        const was = world.playback().qualityChoice!, to = world.playback().qualities.find((o) => o.value !== was)!, at = world.playback().position;
        await world.ask({ op: 'setQuality', value: to.value });
        try {
          await until(() => world.playback().qualityChoice === to.value, 'The choice did not change.');
          await until(() => world.playback().item?.id === a.id && world.playback().status === 'playing' && world.playback().position > at + 1, 'The song did not carry on.');
          await world.ask({ op: 'playItem', item: b, shuffle: false });
          await until(() => world.playback().item?.id === b.id && world.playback().status === 'playing' && !world.playback().advert && world.playback().position > 0.5, 'The next song did not start.', 45_000);
          return [null, `asked for ${to.label}, the next song played in ${world.playback().quality ?? 'a quality that is not shown'}`];
        } finally {
          await world.ask({ op: 'setQuality', value: was });
          await world.ask({ op: 'playItem', item: a, shuffle: false });
          await until(() => world.playback().item?.id === a.id && world.playback().status === 'playing' && !world.playback().advert, 'The first song did not come back.', 45_000);
        }
      });
    } else skip('Audio quality', 'This account offers no choice.');
    await step('Seek', async () => {
      const to = Math.min(70, world.playback().duration * 0.5);
      await world.ask({ op: 'seek', seconds: to });
      await until(() => Math.abs(world.playback().position - to) < 6 && world.playback().status === 'playing', 'The position did not follow.');
      const at = world.playback().position;
      await until(() => world.playback().position > at + 1, 'The music did not carry on after the jump.');
      return [null, `reached ${Math.round(to)} s and carried on`];
    });
    await step('Pause and play', async () => {
      await world.ask({ op: 'pause' });
      await until(() => world.playback().status === 'paused', 'It did not pause.');
      await world.ask({ op: 'play' });
      await until(() => world.playback().status === 'playing', 'It did not play again.');
      return [null, 'both followed'];
    });
    await step('Queue: list', async () => { await until(() => world.queue().items.length > 0 && world.queue().index !== null, 'The queue stayed empty.'); return [null, `${world.queue().items.length} songs, at ${world.queue().index! + 1}`]; });
    const count = () => world.queue().items.length;
    await step('Queue: play next', async () => {
      const n = count(), at = world.queue().index!;
      await world.ask({ op: 'queueAdd', item: c, next: true });
      await until(() => count() === n + 1 && world.queue().items[at + 1]?.id === c.id, 'It did not appear after the current song.');
      return [null, 'in place'];
    });
    await step('Queue: add to the end', async () => {
      const n = count();
      await world.ask({ op: 'queueAdd', item: b, next: false });
      await until(() => count() === n + 1, 'The queue did not grow.');
      return [null, `${n} to ${n + 1} songs`];
    });
    await step('Queue: move', async () => {
      const from = world.queue().index! + 1, moved = world.queue().items[from];
      await world.ask({ op: 'queueMove', from, to: from + 1, id: moved.id });
      await until(() => world.queue().items[from + 1]?.id === moved.id, 'The song did not move.');
      return [null, 'one place down'];
    });
    await step('Queue: remove', async () => {
      const n = count(), at = world.queue().index! + 1;
      await world.ask({ op: 'queueRemove', index: at, id: world.queue().items[at].id });
      await until(() => count() === n - 1, 'The queue did not shrink.');
      return [null, `${n} to ${n - 1} songs`];
    });
    await step('Next and previous', async () => {
      const at = world.queue().index!, first = world.playback().item?.id;
      await world.ask({ op: 'next' });
      await until(() => world.playback().item?.id !== first, 'Next did nothing.');
      await world.ask({ op: 'previous' });
      await until(() => world.playback().item?.id === first || world.queue().index === at, 'Previous did nothing.');
      return [null, 'there and back'];
    });
    await step('Shuffle and repeat', async () => {
      const { shuffle, repeat } = world.playback();
      await world.ask({ op: 'setRepeat', mode: 'one' });
      await until(() => world.playback().repeat === 'one', 'Repeat did not change.');
      await world.ask({ op: 'setRepeat', mode: repeat ?? 'off' });
      await world.ask({ op: 'setShuffle', on: !shuffle });
      await until(() => world.playback().shuffle === !shuffle, 'Shuffle did not change.');
      await world.ask({ op: 'setShuffle', on: !!shuffle });
      return [null, 'changed and put back'];
    });
    await step('Queue: clear upcoming', async () => {
      await world.ask({ op: 'queueClear' });
      await until(() => count() === (world.queue().index ?? -1) + 1, 'Songs were left after the current one.');
      return [null, 'only the current song is left'];
    });
    await step('Radio', async () => { await world.ask({ op: 'radio', item: a }); await until(() => count() > 1, 'No list of similar songs came.', 12_000); return [null, `${count()} songs`]; });
    await step('Lyrics', async () => {
      const r = await world.ask({ op: 'lyrics', item: a });
      if (r.type !== 'lyrics') throw 'No lyrics came back.';
      return [null, `${r.lyrics.lines.length} lines, ${r.lyrics.lines.some((l) => l.at !== null) ? 'timed' : 'not timed'}`];
    }, true);
    await step('Credits', async () => { const r = await world.ask({ op: 'credits', item: a }); if (r.type !== 'credits') throw 'No credits came back.'; return [null, `${r.credits.length} roles`]; }, true);
    const clips = [...results, ...(await page({ op: 'search', query: 'Daft Punk Around the World', filter: null }).then(items, () => []))].filter((i) => i.kind === 'video');
    const clip = clips.find((i) => i.play && i.artwork) ?? clips[0];
    if (clip) {
      const plays = (id: string | null) => world.playback().status === 'playing' && !world.playback().advert && world.playback().position > 0.5 && (id === null || world.playback().item?.id === id);
      await step('Music video', async () => {
        need(clip.artwork, 'It has no thumbnail.');
        await world.ask({ op: 'playItem', item: clip, shuffle: false });
        await until(() => plays(null) && world.playback().picture, 'No moving picture came.', 45_000);
        return [null, `${world.playback().quality ?? 'no quality shown'}, ${Math.round(world.playback().duration)} s long${world.playback().preview ? ', sample only' : ''}`];
      });
      await step('From a video back to a song', async () => {
        await world.ask({ op: 'playItem', item: a, shuffle: false });
        await until(() => plays(a.id) && !world.playback().picture, 'The song did not take over.', 45_000);
        return [null, `sound only, ${world.playback().quality ?? ''}`];
      });
      if (world.playback().modes.length > 1) {
        await step('Switch between Song and Video', async () => {
          await world.ask({ op: 'setMode', mode: 'video' });
          await until(() => world.playback().mode === 'video' && world.playback().picture, 'The video did not appear.', 20_000);
          await world.ask({ op: 'setMode', mode: 'song' });
          await until(() => world.playback().mode === 'song' && !world.playback().picture, 'It did not go back to the song.', 20_000);
          return [null, 'there and back'];
        });
      } else skip('Switch between Song and Video', 'Not offered for this song and account.');
    } else skip('Music video', 'The search showed no video.');
    await world.ask({ op: 'pause' }).catch(() => {});
  } else skip('Playing', 'No songs were found to play.');

  await step("The service's own switches", async () => {
    const r = await world.ask({ op: 'preferences' });
    if (r.type !== 'preferences') throw 'None came back.';
    const list = r.groups.flatMap((g) => g.items);
    return [null, list.length ? `${list.length} found, nothing changed` : 'none for this account'];
  }, true);

  // The account
  if (world.signedIn()) {
    await step('Playlist covers', async () => {
      const lists = items(await page({ op: 'library', section: 'playlists' })), bare = lists.filter((i) => i.kind === 'playlist' && !i.artwork);
      const built: string[] = [];
      for (const i of bare.slice(0, 3)) { const r = await world.ask({ op: 'covers', item: i }); built.push(r.type === 'covers' ? String(r.images.length) : '?'); }
      return [null, `${lists.length - bare.length} have their own, ${bare.length} do not${built.length ? `. Covers found for the first of those: ${built.join(', ')}` : ''}`];
    });
    for (const section of ['playlists', 'tracks', 'albums', 'artists'] as const) {
      await step(`Library: ${section}`, async () => { const p = await page({ op: 'library', section }); return [p, items(p).length ? sum(p) : 'nothing there, or nothing shown']; });
    }
    if (changes && a && b) await account(a, b);
    else skip('Saving and playlists', 'You left out the changes to your account.');
  } else skip('Library, saving and playlists', 'You are not signed in.');

  await step('What the page looks like', async () => { const r = await world.ask({ op: 'inspect' }); return [null, r.type === 'report' ? '\n  ' + r.lines.join('\n  ') : 'nothing']; });
  return steps;

  async function account(one: Item, two: Item) {
    const free = tracks.find((t) => t.saved === false && t.save);
    if (free) {
      await step('Save a song, then remove it', async () => {
        await world.ask({ op: 'save', item: free, on: true });
        await wait(1500);
        const listed = items(await page({ op: 'library', section: 'tracks' })).some((i) => i.id === free.id);
        await world.ask({ op: 'save', item: { ...free, saved: true }, on: false });
        return [null, listed ? 'it showed up in your songs, and is removed again' : 'accepted, but your list did not show it yet. Removed again'];
      });
    } else skip('Save a song', 'Every song tried was already saved, or it could not be told.');

    const made = await step('Create a playlist', async () => {
      const r = await world.ask({ op: 'createPlaylist', title: TEST_PLAYLIST, description: 'Made by a TAORUS check. Safe to delete.', item: one });
      if (r.type !== 'created') throw 'It was not confirmed.';
      return [r.item, 'private, with one song'];
    });
    if (!made) return;
    const read = async () => { await wait(1500); const p = await page({ op: 'open', item: made }); return { list: p.header ?? made, rows: p.sections[0]?.items ?? [] }; };
    await step('Add to the playlist', async () => {
      await world.ask({ op: 'playlistAdd', playlist: made, item: two });
      const { rows } = await read();
      need(rows.some((i) => i.id === two.id), `The song was accepted but is not listed. ${rows.length} rows.`);
      return [null, `${rows.length} songs`];
    });
    await step('Move inside the playlist', async () => {
      const { rows } = await read();
      need(rows.length >= 2, 'Fewer than two songs.');
      await world.ask({ op: 'playlistMove', playlist: made, item: rows[1], from: 1, to: 0, before: rows[0] });
      const after = (await read()).rows;
      need(after[0]?.id === rows[1].id, 'The order did not change.');
      return [null, 'the second song is now first'];
    });
    await step('Remove from the playlist', async () => {
      const { rows } = await read();
      await world.ask({ op: 'playlistRemove', playlist: made, item: rows[0], index: 0 });
      const after = (await read()).rows;
      need(after.length === rows.length - 1, `Still ${after.length} songs.`);
      return [null, `${rows.length} to ${after.length} songs`];
    });
    await step('List your own playlists', async () => {
      const own = items(await page({ op: 'editablePlaylists' }));
      need(own.some((i) => i.id === made.id), `The new playlist is not among the ${own.length} found.`);
      return [null, `${own.length} found`];
    });
    await step('Rename the playlist', async () => { await world.ask({ op: 'editPlaylist', playlist: made, title: `${TEST_PLAYLIST} 2`, description: 'Safe to delete.' }); return [null, 'accepted']; });
    // Only ever the playlist this check created a moment ago.
    await step('Delete the test playlist', async () => { await world.ask({ op: 'deletePlaylist', playlist: made }); return [null, 'gone']; });
  }
}

export const asText = (name: string, steps: Step[]) =>
  [`TAORUS ${__VERSION__} check of ${name}, ${new Date().toISOString().slice(0, 16)}`, ...steps.map((s) => `${s.result.toUpperCase().padEnd(8)}${s.name}: ${s.detail}`)].join('\n');
