// Turns YouTube Music's own page data into TAORUS types. No DOM access here,
// so every rule can be tested with saved samples.
import { partsOf, type Mark } from '../chapters';
import type { AlbumInfo, Compilation, Credit, Filter, Item, ItemKind, Link, Page, PreferenceGroup, Section, Suggestions } from '../../../shared';
import { album, item, seconds } from '../runtime';

// The page's data has no published schema.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

export const text = (v: Node): string =>
  typeof v === 'string' ? v : (v?.simpleText ?? (v?.runs ?? []).map((r: Node) => r.text ?? '').join(''));

/** The credit under a text from Wikipedia, in any language and with its shortened addresses, as one short line that names the page and the licence. */
export function credited(v: Node): string {
  const whole = runsOf(v).map((r: Node) => { const to = r.navigationEndpoint?.urlEndpoint?.url; return typeof to === 'string' && /…|\.\.\.$/.test(r.text ?? '') && !to.includes('youtube.com/redirect') ? to : (r.text ?? ''); }).join('') || text(v);
  return whole.replace(/[\u200b\u200c\ufeff]/g, '').replace(/\s*\S+ Wikipedia \((https:\/\/[a-z-]+\.wikipedia\.org\/\S+?)\)\s[^\n(]*?CC[- ](BY[-A-Z]*) ([\d.]+)[^\n]*$/, (_, page, by, no) => `\n\nFrom Wikipedia, CC ${by} ${no}: ${page}`).trim();
}

const runsOf = (v: Node): Node[] => v?.runs ?? [];
const browseOf = (run: Node) => run?.navigationEndpoint?.browseEndpoint;
const pageType = (browse: Node): string =>
  browse?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType ?? '';

/** First value found under `key`, searching depth first with a size limit. */
export function find(node: Node, key: string, budget = { left: 50_000 }): Node {
  if (!node || typeof node !== 'object' || budget.left-- < 0) return undefined;
  if (!Array.isArray(node) && key in node) return node[key];
  for (const child of Object.values(node)) {
    const hit = find(child, key, budget);
    if (hit !== undefined) return hit;
  }
  return undefined;
}

export function artwork(node: Node): string | null {
  const list = find(node, 'thumbnails');
  let url: string = Array.isArray(list) ? (list.at(-1)?.url ?? '') : '';
  if (url.startsWith('//')) url = 'https:' + url;
  if (!url.startsWith('https://')) return null;
  // Google's image host takes the size in the address.
  return /googleusercontent\.com|ggpht\.com/.test(url) ? url.replace(/=w\d+-h\d+/, '=w544-h544') : url;
}

function kindOf(browse: Node): ItemKind {
  const type = pageType(browse), id: string = browse?.browseId ?? '';
  if (/ALBUM|AUDIOBOOK/.test(type) || id.startsWith('MPRE')) return 'album';
  if (/ARTIST|USER_CHANNEL/.test(type) || id.startsWith('UC')) return 'artist';
  if (/PLAYLIST/.test(type) || id.startsWith('VL')) return 'playlist';
  return 'other';
}

/** Keeps only what is needed to start playback later. */
export function playToken(endpoint: Node) {
  const w = endpoint?.watchEndpoint, p = endpoint?.watchPlaylistEndpoint;
  if (w?.videoId) return { videoId: w.videoId, playlistId: w.playlistId ?? null, params: w.params ?? null };
  if (p?.playlistId) return { videoId: null, playlistId: p.playlistId, params: p.params ?? null };
  return null;
}

const openToken = (browse: Node) =>
  browse?.browseId ? { browseId: browse.browseId as string, params: (browse.params as string) ?? null } : null;

function links(runs: Node[]) {
  const artists: Link[] = [];
  let album: Link | null = null, duration: number | null = null;
  for (const run of runs) {
    const kind = kindOf(browseOf(run));
    if (kind === 'artist') artists.push({ name: run.text, id: browseOf(run).browseId });
    else if (kind === 'album') album = { name: run.text, id: browseOf(run).browseId };
    else duration ??= seconds(run.text ?? '');
  }
  return { artists, album, duration };
}

const isExplicit = (r: Node) =>
  (r.badges ?? r.subtitleBadges ?? []).some((b: Node) => b.musicInlineBadgeRenderer?.icon?.iconType === 'MUSIC_EXPLICIT_BADGE');

/** What a row's own menu says about saving it and changing it. */
function menuOf(r: Node): { saved: boolean | null; save: { videoId: string } | { playlistId: string } | null; editable: boolean } {
  const menu = r.menu?.menuRenderer;
  const entries: Node[] = menu?.items ?? [];
  const like = (menu?.topLevelButtons ?? []).map((b: Node) => b.likeButtonRenderer).find(Boolean);
  const editable = entries.some((e) => find(e, 'playlistEditorEndpoint') || find(e, 'deletePlaylistEndpoint'));
  if (like?.target?.videoId) return { saved: like.likeStatus === 'LIKE', save: { videoId: like.target.videoId }, editable };
  for (const e of entries) {
    const t = e.toggleMenuServiceItemRenderer;
    const now = t?.defaultServiceEndpoint?.likeEndpoint, then = t?.toggledServiceEndpoint?.likeEndpoint;
    const playlistId = now?.target?.playlistId ?? then?.target?.playlistId;
    // The entry offers the opposite of the current state.
    if (playlistId) return { saved: now?.status === 'INDIFFERENT', save: { playlistId }, editable };
  }
  return { saved: null, save: null, editable };
}

const trackKind = (watch: Node): ItemKind => {
  const type = watch?.watchEndpointMusicSupportedConfigs?.watchEndpointMusicConfig?.musicVideoType;
  return !type || type === 'MUSIC_VIDEO_TYPE_ATV' ? 'track' : 'video';
};

export function parseRow(r: Node): Item | null {
  const cols = (r.flexColumns ?? []).map((c: Node) => c.musicResponsiveListItemFlexColumnRenderer?.text);
  const title = text(cols[0]).trim();
  if (!title) return null;
  const overlay = r.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint;
  const titleWatch = runsOf(cols[0])[0]?.navigationEndpoint;
  const details = cols.slice(1).flatMap(runsOf);
  const found = links(details);
  const fixed = seconds(text(r.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text));
  const videoId: string | undefined =
    r.playlistItemData?.videoId ?? titleWatch?.watchEndpoint?.videoId ?? overlay?.watchEndpoint?.videoId;
  const browse = r.navigationEndpoint?.browseEndpoint ?? titleWatch?.browseEndpoint;
  // The second column reads "Song • Artist • 3:47". The type is shown by the row itself.
  const subtitle = cols.slice(1).map(text).filter(Boolean).join(' \u2022 ');
  const base = {
    title, subtitle, artists: found.artists, album: found.album, artwork: artwork(r.thumbnail),
    duration: fixed ?? found.duration, explicit: isExplicit(r), ...menuOf(r),
  };
  if (videoId) {
    const watch = titleWatch?.watchEndpoint ? titleWatch : overlay;
    return item({
      ...base, id: videoId, kind: trackKind(watch?.watchEndpoint), play: playToken(watch) ?? { videoId, playlistId: null, params: null },
      save: base.save ?? { videoId }, entry: r.playlistItemData?.playlistSetVideoId ?? null,
    });
  }
  const open = openToken(browse);
  return open && item({ ...base, ...followable(open.browseId, base), id: open.browseId, kind: kindOf(browse), play: playToken(overlay), open });
}

/** Artists are followed by channel. Their cards do not say whether they already are. */
const followable = (id: string, base: { save: unknown }) => (!base.save && id.startsWith('UC') ? { save: { channelId: id }, saved: null } : {});

export function parseCard(r: Node): Item | null {
  const title = text(r.title).trim();
  if (!title) return null;
  const overlay = r.thumbnailOverlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint;
  const target = r.navigationEndpoint ?? runsOf(r.title)[0]?.navigationEndpoint;
  const found = links(runsOf(r.subtitle));
  const base = {
    title, subtitle: text(r.subtitle), artists: found.artists, album: found.album,
    artwork: artwork(r.thumbnailRenderer ?? r.thumbnail), explicit: isExplicit(r), ...menuOf(r),
  };
  if (target?.watchEndpoint?.videoId) {
    return item({ ...base, id: target.watchEndpoint.videoId, kind: trackKind(target.watchEndpoint), play: playToken(target), save: base.save ?? { videoId: target.watchEndpoint.videoId } });
  }
  const mix = playToken(target);
  if (mix?.playlistId) return item({ ...base, id: mix.playlistId, kind: 'mix', play: mix });
  const open = openToken(target?.browseEndpoint);
  return open && item({ ...base, ...followable(open.browseId, base), id: open.browseId, kind: kindOf(target.browseEndpoint), play: playToken(overlay), open });
}

export function parseQueueRow(entry: Node): { item: Item; selected: boolean } | null {
  const r = entry?.playlistPanelVideoRenderer ?? entry?.playlistPanelVideoWrapperRenderer?.primaryRenderer?.playlistPanelVideoRenderer;
  if (!r?.videoId) return null;
  const by = links(runsOf(r.longBylineText));
  return {
    selected: !!r.selected,
    item: item({
      id: r.videoId, kind: trackKind(r.navigationEndpoint?.watchEndpoint), title: text(r.title),
      subtitle: by.artists.map((a) => a.name).join(', ') || text(r.shortBylineText), artists: by.artists, album: by.album,
      artwork: artwork(r.thumbnail), duration: seconds(text(r.lengthText)), explicit: isExplicit(r),
      play: playToken(r.navigationEndpoint), ...menuOf(r), save: { videoId: r.videoId }, editable: false,
    }),
  };
}

function parseLink(r: Node): Item | null {
  const open = openToken(r.clickCommand?.browseEndpoint ?? r.navigationEndpoint?.browseEndpoint);
  const title = text(r.buttonText);
  return open && title ? item({ id: open.browseId + (open.params ?? ''), kind: 'other', title, open }) : null;
}

function parseEntry(entry: Node): Item | null {
  if (entry.musicResponsiveListItemRenderer) return parseRow(entry.musicResponsiveListItemRenderer);
  if (entry.musicTwoRowItemRenderer) return parseCard(entry.musicTwoRowItemRenderer);
  if (entry.musicNavigationButtonRenderer) return parseLink(entry.musicNavigationButtonRenderer);
  return null;
}

function layoutOf(entries: Node[]): Section['layout'] {
  if (entries.some((e) => e.musicTwoRowItemRenderer)) return 'shelf';
  return entries.some((e) => e.musicNavigationButtonRenderer) ? 'links' : 'list';
}

/** The "More" button of a shelf, as something that can be opened. */
function allOf(title: string, header: Node): Item | null {
  const browse = find(header, 'moreContentButton')?.buttonRenderer?.navigationEndpoint?.browseEndpoint;
  const open = openToken(browse);
  return open && item({ id: open.browseId + (open.params ?? ''), kind: 'other', title, open });
}

function section(title: string, entries: Node[], all: Item | null = null): Section | null {
  const items = entries.map(parseEntry).filter((i): i is Item => !!i);
  return items.length ? { title, layout: layoutOf(entries), items, all } : null;
}

function parseSection(node: Node): Section | null {
  const carousel = node.musicCarouselShelfRenderer;
  if (carousel) {
    const title = text(find(carousel.header, 'title'));
    return section(title, carousel.contents ?? [], allOf(title, carousel.header));
  }
  const shelf = node.musicShelfRenderer ?? node.musicPlaylistShelfRenderer;
  if (shelf) {
    const title = text(shelf.title), open = openToken(shelf.bottomEndpoint?.browseEndpoint);
    return section(title, shelf.contents ?? [], open && item({ id: open.browseId, kind: 'playlist', title, open }));
  }
  const grid = node.gridRenderer;
  if (grid) return section(text(grid.header?.gridHeaderRenderer?.title), grid.items ?? []);
  const card = node.musicCardShelfRenderer;
  if (card) {
    const top = parseCard({ ...card, thumbnailOverlay: card.thumbnailOverlay });
    const rest = (card.contents ?? []).map(parseEntry).filter(Boolean) as Item[];
    return top || rest.length ? { title: 'Top result', layout: 'list', items: top ? [top, ...rest] : rest, all: null } : null;
  }
  const group = node.itemSectionRenderer;
  if (group) return section('', group.contents ?? []);
  return null;
}

/** "Album • 2013" and "13 songs • 1 hour, 14 minutes". Nothing else is said, such as a label. */
export function albumIn(first: string, second: string): AlbumInfo | null {
  const [form, ...rest] = first.split(' \u2022 '), year = rest.find((t) => /^(19|20)\d\d$/.test(t));
  if (!/^(Album|Single|EP)$/.test(form)) return null;
  const count = /(\d+) (?:song|track)s?\b/.exec(second)?.[1], h = /(\d+) hours?/.exec(second)?.[1], m = /(\d+) minutes?/.exec(second)?.[1];
  return album({ form, released: year ?? null, count: count ? Number(count) : null, duration: h || m ? Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 : null });
}

/** All there is about one long video, from the answer that YouTube's own page gets. */
export function parseCompilation(raw: Node, i: Item, artwork: string | null): Compilation {
  const info = find(raw, 'videoPrimaryInfoRenderer'), more = find(raw, 'videoSecondaryInfoRenderer'), owner = runsOf(more?.owner?.videoOwnerRenderer?.title)[0];
  const description = String(more?.attributedDescription?.content ?? text(more?.description)).trim();
  // Only chapters that somebody wrote. YouTube's guesses have another key.
  const written: Node[] = (find(raw, 'multiMarkersPlayerBarRenderer')?.markersMap ?? []).filter((x: Node) => x.key === 'DESCRIPTION_CHAPTERS').flatMap((x: Node) => x.value?.chapters ?? []);
  const marks = written.map((c: Node): Mark => ({ title: text(c.chapterRenderer?.title).trim(), start: Number(c.chapterRenderer?.timeRangeStartMillis) / 1000 }));
  const id = owner?.navigationEndpoint?.browseEndpoint?.browseId;
  return {
    video: i.id, title: text(info?.title).trim() || i.title, artwork: artwork ?? i.artwork,
    channel: owner?.text ? { name: owner.text, id: typeof id === 'string' ? id : null } : (i.artists[0] ?? { name: i.subtitle, id: null }),
    description, published: text(info?.dateText).replace(/^(Premiered|Streamed live on|Streamed live|Published on)\s+/i, '') || null,
    duration: i.duration, ...partsOf(marks, description, i.duration),
  };
}

function parseHeader(raw: Node): { header: Item | null; description: string; facts: string[]; album: AlbumInfo | null } {
  const r = find(raw, 'musicResponsiveHeaderRenderer') ?? raw.header?.musicImmersiveHeaderRenderer ??
    raw.header?.musicVisualHeaderRenderer ?? raw.header?.musicDetailHeaderRenderer;
  if (!r) return { header: null, description: '', facts: [], album: null };
  const by = links([...runsOf(r.straplineTextOne), ...runsOf(r.subtitle)]);
  const subtitle = text(r.straplineTextOne) || text(find(r.facepile, 'text')?.content ?? '');
  const immersive = !!raw.header?.musicImmersiveHeaderRenderer || !!raw.header?.musicVisualHeaderRenderer;
  const play = playToken(find(r.buttons ?? r.playButton, 'playNavigationEndpoint') ?? r.playButton?.buttonRenderer?.navigationEndpoint);
  const facts = [text(r.subtitle), text(r.secondSubtitle), immersive ? text(r.monthlyListenerCount) : ''].filter(Boolean);
  const description = credited(r.description?.musicDescriptionShelfRenderer?.description ?? (immersive ? r.description : undefined));
  const channel = r.subscriptionButton?.subscribeButtonRenderer;
  const mark = (r.buttons ?? []).map((b: Node) => b.toggleButtonRenderer).find((b: Node) => /BOOKMARK|LIBRARY/.test(b?.defaultIcon?.iconType ?? ''));
  const list = play?.playlistId ?? find(mark, 'likeEndpoint')?.target?.playlistId;
  const save: Record<string, string> | null = channel?.channelId ? { channelId: channel.channelId } : mark && list ? { playlistId: list } : null;
  return {
    header: item({
      id: '', kind: immersive ? 'artist' : 'playlist', title: text(r.title), subtitle, artists: by.artists,
      artwork: artwork(r.thumbnail), play, save, saved: channel ? !!channel.subscribed : mark ? !!mark.isToggled : null,
      editable: !!find(raw, 'musicEditablePlaylistDetailHeaderRenderer'),
    }),
    description, facts, album: albumIn(text(r.subtitle), text(r.secondSubtitle)),
  };
}

function parseFilters(raw: Node): Filter[] {
  const cloud = find(raw, 'chipCloudRenderer');
  return (cloud?.chips ?? []).flatMap((c: Node) => {
    const chip = c.chipCloudChipRenderer, label = text(chip?.text);
    const e = chip?.navigationEndpoint ?? chip?.onDeselectedCommand;
    const token = e?.searchEndpoint?.params ?? e?.browseEndpoint?.params;
    return label && token ? [{ label, selected: !!chip.isSelected, token: { browseId: e.browseEndpoint?.browseId ?? null, params: token } }] : [];
  });
}

/** The token for the rest of the main list, never for a carousel inside it. */
export function continuation(raw: Node): string | null {
  const list = find(raw, 'sectionListContinuation') ?? find(raw, 'musicPlaylistShelfRenderer') ??
    find(raw, 'secondaryContents')?.sectionListRenderer ?? find(raw, 'sectionListRenderer');
  const next = list?.continuations?.[0]?.nextContinuationData?.continuation;
  if (next) return next;
  const items = find(raw, 'continuationItems') ?? list?.contents;
  const tail = Array.isArray(items) ? items.at(-1)?.continuationItemRenderer : null;
  return find(tail, 'token') ?? null;
}

export function parsePage(raw: Node): Page {
  const nodes: Node[] = find(raw, 'secondaryContents')?.sectionListRenderer?.contents ??
    find(raw, 'sectionListContinuation')?.contents ?? find(raw, 'sectionListRenderer')?.contents ?? [];
  const sections: Section[] = [];
  let loose: Node[] = [];
  const flush = () => {
    const s = section('', loose);
    if (s) sections.push(s);
    loose = [];
  };
  for (const node of nodes) {
    // Search puts every result in a group of its own. Join neighbours into one list.
    if (node.itemSectionRenderer) loose.push(...(node.itemSectionRenderer.contents ?? []));
    else {
      flush();
      const s = parseSection(node);
      if (s) sections.push(s);
    }
  }
  flush();
  const more = find(raw, 'continuationItems');
  if (Array.isArray(more)) {
    const s = section('', more);
    if (s) sections.push(s);
  }
  const message = find(raw, 'messageRenderer');
  return {
    ...parseHeader(raw), banner: null, filters: parseFilters(raw), sections, more: continuation(raw),
    message: sections.length || !message ? null : [text(message.text), text(message.subtext?.messageSubtextRenderer?.text)].filter(Boolean).join('. '),
  };
}

/**
 * YouTube Music sends its settings as a list, in the listener's language, with
 * the command that changes each one. Only switches whose state it tells are used.
 */
export interface Switch { id: string; on: boolean; enable: Node; disable: Node }
export function parsePreferences(raw: Node): { groups: PreferenceGroup[]; switches: Switch[] } {
  const groups: PreferenceGroup[] = [], switches: Switch[] = [];
  for (const c of (raw.items ?? []).map((i: Node) => i.settingCategoryCollectionRenderer).filter(Boolean)) {
    const items = (c.items ?? []).map((i: Node) => i.settingBooleanRenderer).filter((b: Node) => b && typeof b.enabled === 'boolean' && b.enableServiceEndpoint && b.disableServiceEndpoint);
    if (!items.length) continue;
    items.forEach((b: Node, n: number) => switches.push({ id: b.itemId ?? `${c.categoryId}:${n}`, on: b.enabled, enable: b.enableServiceEndpoint, disable: b.disableServiceEndpoint }));
    groups.push({ title: text(c.title), items: items.map((b: Node, n: number) => ({ id: b.itemId ?? `${c.categoryId}:${n}`, label: text(b.title), detail: text(b.summary) || text((b.enabled ? b.confirmDisableDialog : b.confirmEnableDialog)?.confirmDialogRenderer?.dialogMessages?.[0]).split('\n')[0], on: b.enabled })) });
  }
  return { groups, switches };
}

export function parseLyrics(raw: Node) {
  const shelf = find(raw, 'musicDescriptionShelfRenderer');
  const body = text(shelf?.description);
  if (!body) return null;
  return { lines: body.split(/\r?\n/).map((t) => ({ at: null, text: t })), source: text(shelf.footer) || null };
}

export function parseCredits(raw: Node): Credit[] {
  const dialog = find(raw, 'dismissableDialogRenderer');
  return (dialog?.sections ?? []).flatMap((s: Node) => {
    const r = s.dismissableDialogContentSectionRenderer;
    const role = text(r?.title), names = text(r?.subtitle).split(/\n|, /).map((n: string) => n.trim()).filter(Boolean);
    return role && names.length ? [{ role, names }] : [];
  });
}

/** The listener's own playlists, from the page's "Save to playlist" dialog. */
export function parseTargets(raw: Node): Item[] {
  const list: Node[] = find(raw, 'addToPlaylistRenderer')?.playlists ?? [];
  return list.flatMap((p) => {
    const r = p.playlistAddToOptionRenderer, id: string | undefined = r?.playlistId;
    if (!id) return [];
    return [item({
      id: 'VL' + id, kind: 'playlist', title: text(r.title), subtitle: text(r.shortBylineText), artwork: artwork(r.thumbnail), editable: true,
      open: { browseId: 'VL' + id, params: null }, play: { videoId: null, playlistId: id, params: null },
    })];
  });
}

/** The measured audio stream, such as "Opus 139 kbps". */
export function streamLabel(codecs: string, formats: Node[]): string | null {
  const itag = Number([...codecs.matchAll(/\((\d+)\)/g)].at(-1)?.[1]);
  const f = formats.find((x) => x.itag === itag && String(x.mimeType).startsWith('audio/'));
  const rate = Math.round((f?.averageBitrate ?? f?.bitrate ?? 0) / 1000);
  const name = /opus/.test(f?.mimeType ?? codecs) ? 'Opus' : /mp4a/.test(f?.mimeType ?? codecs) ? 'AAC' : null;
  return name && (rate > 0 ? `${name} ${rate} kbps` : name);
}

/** What YouTube Music proposes while typing: searches first, then direct matches. */
export function parseSuggestions(raw: Node): Suggestions {
  const out: Suggestions = { searches: [], items: [] };
  // YouTube Music wraps these rows in at least three different ways, so look for the rows themselves.
  const visit = (node: Node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    const past = node.historySuggestionRenderer, search = past ?? node.searchSuggestionRenderer;
    if (search) {
      const words = search.navigationEndpoint?.searchEndpoint?.query ?? text(search.suggestion);
      if (words) out.searches.push({ text: words, past: !!past, forget: find(past?.serviceEndpoint, 'feedbackToken') ?? null });
    } else if (node.musicResponsiveListItemRenderer) {
      const row = parseRow(node.musicResponsiveListItemRenderer);
      if (row) out.items.push(row);
    } else Object.values(node).forEach(visit);
  };
  visit(raw?.contents);
  return out;
}
