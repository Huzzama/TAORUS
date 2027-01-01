//! The single source of truth for what is connected and what is playing.

use crate::{
    Account, BridgeMessage, ErrorKind, PlayStatus, Playback, ProviderError, ProviderId, ProviderInfo, Queue,
    Request, Settings,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use ts_rs::TS;

/// Longer silence than this means the hidden page is gone or stuck.
pub const SILENCE_LIMIT_MS: u64 = 15_000;
/// How long a service stays awake after another one was chosen, so that going back and forth is quick.
const IDLE_MS: u64 = 10_000;
/// How long to leave a page alone that could not be put to sleep.
const AGAIN_MS: u64 = 20_000;
/// How many pages stay open besides the one in use. Beyond that the one left longest ago is closed.
const KEPT: usize = 1;
/// How long a page stays open that is not worth keeping, for whoever turns back at once.
/// Where pages cannot sleep it is closed before the next one opens, so that never more than needed are in memory.
const TURN_MS: u64 = if cfg!(windows) { IDLE_MS } else { 0 };
/// The same for a page that holds no song. Only closing it gives its memory back for good.
const CLOSE_MS: u64 = TURN_MS;
/// How long a page stays open that still holds a paused song, whose place in the queue would be lost.
const CLOSE_PAUSED_MS: u64 = 30 * 60_000;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Connection {
    /// Its page is not open: not chosen yet in this run, or closed because nobody used it for long.
    #[default]
    Closed,
    Loading,
    Ready,
    /// The page stopped answering, or never loaded.
    Unreachable,
    /// Not in use, so its page sleeps. It goes on where it was when it is chosen again.
    Asleep,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ProviderState {
    pub info: ProviderInfo,
    pub connection: Connection,
    pub account: Account,
    pub attention: Option<String>,
}

/// Everything the interface needs to draw itself, sent when something other
/// than playback changes.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AppState {
    pub active: ProviderId,
    pub providers: Vec<ProviderState>,
    pub settings: Settings,
    pub playback: Playback,
    pub queue: Queue,
}

// Short-lived and handled at once, so its size does not matter.
#[allow(clippy::large_enum_variant)]
#[derive(Clone, Debug, PartialEq)]
pub enum Change {
    None,
    State,
    Playback,
    Queue,
    Gesture(crate::Gesture),
    Weight(crate::Weight),
    Reply(u32, Result<crate::Reply, ProviderError>),
}

#[derive(Debug)]
struct Slot {
    info: ProviderInfo,
    connection: Connection,
    account: Account,
    attention: Option<String>,
    playback: Playback,
    queue: Queue,
    last_heard: u64,
    /// When another service was chosen instead, or when putting it to sleep was last tried.
    left: u64,
    /// When another service was chosen instead.
    away: u64,
}

#[derive(Debug)]
pub struct Session {
    slots: HashMap<ProviderId, Slot>,
    settings: Settings,
    /// Named when the program starts, for testing a service that is still being built.
    trial: Option<ProviderId>,
}

fn offered(settings: &Settings, trial: Option<ProviderId>, id: ProviderId) -> bool {
    settings.trial_services || trial == Some(id) || ProviderId::OFFERED.contains(&id)
}

impl Session {
    pub fn new(settings: Settings, trial: Option<ProviderId>) -> Self {
        let mut settings = settings.cleaned();
        if !offered(&settings, trial, settings.provider) {
            settings.provider = ProviderId::OFFERED[0];
        }
        let slots = ProviderId::ALL
            .into_iter()
            .map(|id| {
                let slot = Slot {
                    info: ProviderInfo::of(id),
                    connection: Connection::Closed,
                    account: Account::Unknown,
                    attention: None,
                    playback: Playback::default(),
                    queue: Queue::default(),
                    last_heard: 0,
                    left: 0,
                    away: 0,
                };
                (id, slot)
            })
            .collect();
        Self { slots, settings, trial }
    }

    fn slot(&mut self, id: ProviderId) -> &mut Slot {
        self.slots.get_mut(&id).expect("every provider has a slot")
    }

    pub fn active(&self) -> ProviderId {
        self.settings.provider
    }

    pub fn offers(&self, id: ProviderId) -> bool {
        id == self.active() || offered(&self.settings, self.trial, id)
    }

    pub fn settings(&self) -> &Settings {
        &self.settings
    }

    pub fn set_settings(&mut self, settings: Settings) {
        self.settings = settings.cleaned();
    }

    /// Makes a provider active and returns the one that should be paused.
    pub fn activate(&mut self, id: ProviderId, now: u64) -> Option<ProviderId> {
        let before = self.settings.provider;
        self.slot(before).left = now;
        self.slot(before).away = now;
        self.settings.provider = id;
        (before != id && self.slots[&before].connection == Connection::Ready).then_some(before)
    }

    pub fn opening(&mut self, id: ProviderId, now: u64) {
        let slot = self.slot(id);
        slot.connection = Connection::Loading;
        slot.last_heard = now;
    }

    /// Services that nobody has used for a while and that have fallen silent.
    pub fn idle(&self, now: u64) -> Vec<ProviderId> {
        let resting = |s: &Slot| s.connection == Connection::Ready && s.attention.is_none() && !matches!(s.playback.status, PlayStatus::Playing | PlayStatus::Buffering);
        ProviderId::ALL.into_iter().filter(|id| *id != self.active() && resting(&self.slots[id]) && now.saturating_sub(self.slots[id].left) > IDLE_MS).collect()
    }

    /// Services whose page need not stay open: left long ago, or more of them than are worth keeping.
    pub fn forgotten(&self, now: u64) -> Vec<ProviderId> {
        self.over(now, KEPT, TURN_MS, CLOSE_MS)
    }

    fn over(&self, now: u64, kept: usize, turn: u64, empty: u64) -> Vec<ProviderId> {
        // One that is loading either answers soon or counts as unreachable.
        let resting = |s: &Slot| {
            matches!(s.connection, Connection::Ready | Connection::Asleep | Connection::Unreachable)
                && !matches!(s.playback.status, PlayStatus::Playing | PlayStatus::Buffering)
        };
        let mut left: Vec<_> = ProviderId::ALL.into_iter().filter(|id| *id != self.active() && resting(&self.slots[id])).collect();
        left.sort_by_key(|id| std::cmp::Reverse(self.slots[id].away));
        left.into_iter()
            .enumerate()
            .filter(|(n, id)| {
                let s = &self.slots[id];
                let limit = match () {
                    _ if *n >= kept => turn,
                    _ if s.playback.item.is_some() => CLOSE_PAUSED_MS,
                    _ => empty,
                };
                now.saturating_sub(s.away) >= limit
            })
            .map(|(_, id)| id)
            .collect()
    }

    /// Its page is being closed. What is known about the account stays, because the sign-in does.
    pub fn close(&mut self, id: ProviderId) -> bool {
        if id == self.active() {
            return false;
        }
        let slot = self.slot(id);
        slot.connection = Connection::Closed;
        slot.playback = Playback::default();
        slot.queue = Queue::default();
        slot.attention = None;
        true
    }

    /// The service in use is there and plays nothing.
    pub fn silent(&self) -> bool {
        let s = &self.slots[&self.active()];
        s.connection == Connection::Ready && !matches!(s.playback.status, PlayStatus::Playing | PlayStatus::Buffering)
    }

    /// Starts the wait again.
    pub fn idled(&mut self, id: ProviderId, now: u64) {
        self.slot(id).left = now + AGAIN_MS;
    }

    /// Its page sleeps now. False when it has been chosen again meanwhile.
    pub fn asleep(&mut self, id: ProviderId) -> bool {
        if id == self.active() {
            return false;
        }
        self.slot(id).connection = Connection::Asleep;
        true
    }

    pub fn connection(&self, id: ProviderId) -> Connection {
        self.slots[&id].connection
    }

    /// Decides whether a request may go to a provider now.
    pub fn check(&self, id: ProviderId, request: &Request) -> Result<(), ProviderError> {
        request.validate()?;
        let slot = &self.slots[&id];
        if let crate::Capability::Unavailable { reason } = slot.info.capability(request.feature()) {
            return Err(ProviderError::new(ErrorKind::Unsupported, reason));
        }
        if let Some(reason) = &slot.attention {
            return Err(ProviderError::new(ErrorKind::Attention, reason.clone()));
        }
        if matches!(request, Request::Seek { .. }) && slot.playback.advert {
            return Err(ProviderError::new(ErrorKind::Unsupported, "Ads cannot be skipped through."));
        }
        match slot.connection {
            Connection::Ready => Ok(()),
            Connection::Unreachable => Err(ProviderError::new(
                ErrorKind::NotReady,
                format!("{} is not answering.", slot.info.name),
            )),
            _ => Err(ProviderError::new(ErrorKind::NotReady, format!("{} is still loading.", slot.info.name))),
        }
    }

    /// Applies one message from a hidden page. Returns what changed, and
    /// whether the page is new and needs its volume again.
    pub fn apply(&mut self, id: ProviderId, message: BridgeMessage, now: u64) -> (Change, bool) {
        let slot = self.slot(id);
        slot.last_heard = now;
        // The last words of a page that is falling asleep or being closed.
        if matches!(slot.connection, Connection::Asleep | Connection::Closed) {
            return (Change::None, false);
        }
        let woke = slot.connection != Connection::Ready || message == BridgeMessage::Hello;
        slot.connection = Connection::Ready;
        let change = match message {
            BridgeMessage::Hello => Change::None,
            BridgeMessage::Status { account, attention } => {
                let changed = slot.account != account || slot.attention != attention;
                slot.account = account;
                slot.attention = attention;
                if changed { Change::State } else { Change::None }
            }
            BridgeMessage::Playback { mut playback } => {
                playback.position = finite(playback.position);
                playback.duration = finite(playback.duration);
                playback.volume = finite(playback.volume).min(1.0);
                let changed = slot.playback != playback;
                slot.playback = playback;
                if changed { Change::Playback } else { Change::None }
            }
            BridgeMessage::Queue { mut queue } => {
                queue.index = queue.index.filter(|i| *i < queue.items.len());
                let changed = slot.queue != queue;
                slot.queue = queue;
                if changed { Change::Queue } else { Change::None }
            }
            BridgeMessage::Gesture { gesture } => Change::Gesture(gesture),
            BridgeMessage::Weight { weight } => Change::Weight(weight),
            BridgeMessage::Reply { id, reply } => Change::Reply(id, Ok(reply)),
            BridgeMessage::Failure { id, error } => Change::Reply(id, Err(error)),
        };
        (change, woke)
    }

    /// Marks silent players. Returns true if anything changed.
    pub fn tick(&mut self, now: u64) -> bool {
        let mut changed = false;
        for slot in self.slots.values_mut() {
            let live = matches!(slot.connection, Connection::Ready | Connection::Loading);
            if live && now.saturating_sub(slot.last_heard) > SILENCE_LIMIT_MS {
                slot.connection = Connection::Unreachable;
                changed = true;
            }
        }
        changed
    }

    pub fn playback(&self) -> &Playback {
        &self.slots[&self.active()].playback
    }

    pub fn queue(&self) -> &Queue {
        &self.slots[&self.active()].queue
    }

    pub fn view(&self) -> AppState {
        AppState {
            active: self.active(),
            providers: ProviderId::ALL
                .into_iter()
                .filter(|id| self.offers(*id))
                .map(|id| {
                    let s = &self.slots[&id];
                    ProviderState {
                        info: s.info.clone(),
                        connection: s.connection,
                        account: s.account,
                        attention: s.attention.clone(),
                    }
                })
                .collect(),
            settings: self.settings.clone(),
            playback: self.playback().clone(),
            queue: self.queue().clone(),
        }
    }
}

fn finite(v: f64) -> f64 {
    if v.is_finite() { v.max(0.0) } else { 0.0 }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{Item, PlayStatus, Reply};

    const YT: ProviderId = ProviderId::YoutubeMusic;

    fn ready() -> Session {
        let mut s = Session::new(Settings::default(), None);
        s.opening(YT, 0);
        s.apply(YT, BridgeMessage::Status { account: Account::SignedOut, attention: None }, 1);
        s
    }

    #[test]
    fn requests_wait_until_the_page_answers() {
        let mut s = Session::new(Settings::default(), None);
        s.opening(YT, 0);
        assert_eq!(s.check(YT, &Request::Play).unwrap_err().kind, ErrorKind::NotReady);
        let (_, woke) = s.apply(YT, BridgeMessage::Queue { queue: Queue::default() }, 5);
        assert!(woke);
        assert!(s.check(YT, &Request::Play).is_ok());
    }

    #[test]
    fn missing_features_are_refused_with_a_reason() {
        let mut s = ready();
        s.slot(YT).info.capabilities.remove(&crate::Feature::Lyrics);
        let e = s.check(YT, &Request::Lyrics { item: Item::default() }).unwrap_err();
        assert_eq!(e.kind, ErrorKind::Unsupported);
        assert!(!e.message.is_empty());
    }

    #[test]
    fn only_own_playlists_can_be_changed() {
        let s = ready();
        let mut playlist = Item { id: "x".into(), ..Default::default() };
        assert!(s.check(YT, &Request::DeletePlaylist { playlist: playlist.clone() }).is_err());
        playlist.editable = true;
        assert!(s.check(YT, &Request::DeletePlaylist { playlist: playlist.clone() }).is_ok());
        let unnamed = Request::EditPlaylist { playlist, title: "  ".into(), description: String::new() };
        assert!(s.check(YT, &unnamed).is_err());
    }

    #[test]
    fn a_page_that_needs_the_person_blocks_requests() {
        let mut s = ready();
        s.apply(YT, BridgeMessage::Status { account: Account::Unknown, attention: Some("Check".into()) }, 2);
        assert_eq!(s.check(YT, &Request::Home).unwrap_err().kind, ErrorKind::Attention);
    }

    #[test]
    fn adverts_cannot_be_seeked() {
        let mut s = ready();
        let playback = Playback { advert: true, status: PlayStatus::Playing, ..Default::default() };
        s.apply(YT, BridgeMessage::Playback { playback }, 2);
        assert!(s.check(YT, &Request::Seek { seconds: 3.0 }).is_err());
        assert!(s.check(YT, &Request::Pause).is_ok());
    }

    #[test]
    fn silence_becomes_unreachable_and_recovers() {
        let mut s = ready();
        assert!(!s.tick(SILENCE_LIMIT_MS));
        assert!(s.tick(SILENCE_LIMIT_MS + 2));
        assert_eq!(s.connection(YT), Connection::Unreachable);
        let (_, woke) = s.apply(YT, BridgeMessage::Queue { queue: Queue::default() }, 99_999);
        assert!(woke);
        assert_eq!(s.connection(YT), Connection::Ready);
    }

    #[test]
    fn a_reloaded_page_counts_as_new() {
        let mut s = ready();
        assert!(!s.apply(YT, BridgeMessage::Queue { queue: Queue::default() }, 2).1);
        assert!(s.apply(YT, BridgeMessage::Hello, 3).1);
    }

    #[test]
    fn switching_provider_pauses_only_a_live_one() {
        let mut s = ready();
        assert_eq!(s.activate(ProviderId::Tidal, 0), Some(YT));
        assert_eq!(s.activate(YT, 0), None);
        assert_eq!(s.activate(YT, 0), None);
    }

    #[test]
    fn a_service_that_is_still_being_built_is_not_offered() {
        let saved = Settings { provider: ProviderId::Deezer, ..Settings::default() };
        let s = Session::new(saved.clone(), None);
        assert_eq!((s.active(), s.offers(ProviderId::Deezer), s.view().providers.len()), (YT, false, 2));
        let s = Session::new(saved, Some(ProviderId::Deezer));
        assert_eq!((s.active(), s.view().providers.len()), (ProviderId::Deezer, 3));
        assert_eq!(Session::new(Settings::default(), Some(YT)).view().providers.len(), 2);
        let mut s = Session::new(Settings { trial_services: true, ..Settings::default() }, None);
        assert_eq!(s.view().providers.len(), ProviderId::ALL.len());
        // Switching it off never takes away the service that is in use.
        s.activate(ProviderId::Spotify, 0);
        s.set_settings(Settings { provider: ProviderId::Spotify, ..Settings::default() });
        assert_eq!((s.active(), s.view().providers.len()), (ProviderId::Spotify, 3));
    }

    #[test]
    fn hostile_numbers_and_indexes_are_cleaned() {
        let mut s = ready();
        let playback = Playback { position: f64::NAN, duration: -4.0, volume: 9.0, ..Default::default() };
        s.apply(YT, BridgeMessage::Playback { playback }, 2);
        assert_eq!((s.playback().position, s.playback().duration, s.playback().volume), (0.0, 0.0, 1.0));
        s.apply(YT, BridgeMessage::Queue { queue: Queue { items: vec![Item::default()], index: Some(7) } }, 3);
        assert_eq!(s.queue().index, None);
    }

    #[test]
    fn replies_are_routed_by_id() {
        let mut s = ready();
        let (c, _) = s.apply(YT, BridgeMessage::Reply { id: 7, reply: Reply::Done }, 2);
        assert_eq!(c, Change::Reply(7, Ok(Reply::Done)));
    }

    #[test]
    fn damaged_settings_fall_back_to_defaults() {
        assert_eq!(Settings::from_json("{oops"), Settings::default());
        assert_eq!(Settings::from_json(r#"{"volume": 40}"#).volume, 1.0);
        // Lyrics are on, also for those who were never asked, but a "no" stays a "no".
        assert!(Settings::from_json("{}").timed_lyrics);
        assert!(Settings::from_json(r#"{"timedLyrics":null}"#).timed_lyrics);
        assert!(!Settings::from_json(r#"{"timedLyrics":false}"#).timed_lyrics);
        let s = Settings::from_json(r#"{"provider":"tidal","unknown":1}"#);
        assert_eq!(s.provider, ProviderId::Tidal);
    }

    #[test]
    fn bridge_messages_use_the_documented_json() {
        let m: BridgeMessage = serde_json::from_str(
            r#"{"type":"playback","playback":{"status":"playing","position":1.5,"repeat":"one"}}"#,
        )
        .unwrap();
        assert!(matches!(m, BridgeMessage::Playback { .. }));
        assert!(serde_json::from_str::<BridgeMessage>(r#"{"type":"openShell"}"#).is_err());
        let r = serde_json::to_string(&Request::Seek { seconds: 2.0 }).unwrap();
        assert_eq!(r, r#"{"op":"seek","seconds":2.0}"#);
    }

    #[test]
    fn a_service_left_alone_falls_asleep_and_comes_back() {
        const TIDAL: ProviderId = ProviderId::Tidal;
        let mut s = ready();
        let playing = |status| BridgeMessage::Playback { playback: Playback { status, ..Playback::default() } };
        s.apply(YT, playing(PlayStatus::Playing), 10);
        assert_eq!(s.activate(TIDAL, 1_000), Some(YT));
        // Not at once, not while it still plays, and never the one in use.
        assert!(s.idle(500_000).is_empty());
        s.apply(YT, playing(PlayStatus::Paused), 2_000);
        assert!(s.idle(11_000).is_empty());
        assert_eq!(s.idle(70_000), [YT]);
        assert!(!s.asleep(TIDAL) && s.asleep(YT));
        // Its last words change nothing, and its silence is not a fault.
        assert_eq!(s.apply(YT, BridgeMessage::Hello, 70_001), (Change::None, false));
        assert!(!s.tick(900_000));
        assert_eq!(s.connection(YT), Connection::Asleep);
        s.activate(YT, 900_000);
        s.opening(YT, 900_000);
        assert!(s.apply(YT, BridgeMessage::Hello, 900_100).1);
        assert_eq!(s.connection(YT), Connection::Ready);
    }

    #[test]
    fn a_service_nobody_returns_to_is_closed() {
        const TIDAL: ProviderId = ProviderId::Tidal;
        let old = |s: &Session, now| s.over(now, 2, 10_000, 300_000);
        let mut s = ready();
        s.activate(TIDAL, 1_000);
        assert!(old(&s, 200_000).is_empty());
        // Trying to put it to sleep does not start the wait again.
        s.idled(YT, 290_000);
        assert_eq!(old(&s, 310_000), [YT]);
        s.asleep(YT);
        assert_eq!(old(&s, 310_000), [YT]);
        assert!(!s.close(TIDAL) && s.close(YT));
        // Its last words do not bring it back.
        assert_eq!(s.apply(YT, BridgeMessage::Hello, 310_001), (Change::None, false));
        assert_eq!(s.connection(YT), Connection::Closed);
        assert!(old(&s, 9_000_000).is_empty());
    }

    #[test]
    fn a_paused_song_keeps_its_page_for_longer() {
        let mut s = ready();
        let item: crate::Item = serde_json::from_value(serde_json::json!({ "id": "1", "kind": "track", "title": "A" })).unwrap();
        let playback = Playback { item: Some(item), status: PlayStatus::Paused, ..Playback::default() };
        s.apply(YT, BridgeMessage::Playback { playback }, 10);
        s.activate(ProviderId::Tidal, 1_000);
        assert!(s.forgotten(1_000_000).is_empty());
        assert_eq!(s.forgotten(1_802_000), [YT]);
    }

    #[test]
    fn only_the_last_services_keep_their_page() {
        use ProviderId::*;
        let mut s = ready();
        let mut t = 1_000;
        for id in [Tidal, Spotify, AppleMusic, Deezer] {
            s.activate(id, t);
            s.opening(id, t);
            s.apply(id, BridgeMessage::Hello, t + 1);
            t += 5_000;
        }
        // Left at 1, 6, 11 and 16 s. Nothing closes at once, for whoever turns back.
        assert!(s.over(9_000, 2, 10_000, 300_000).is_empty());
        assert_eq!(s.over(17_000, 2, 10_000, 300_000), [Tidal, YT]);
        assert_eq!(s.over(27_000, 1, 10_000, 300_000), [Spotify, Tidal, YT]);
        // A song that still plays is never cut off, and does not take a place.
        let playback = Playback { status: PlayStatus::Playing, ..Playback::default() };
        s.apply(Tidal, BridgeMessage::Playback { playback }, 17_000);
        assert_eq!(s.over(17_000, 2, 10_000, 300_000), [YT]);
        s.activate(YT, 18_000);
        assert!(s.over(18_000, 2, 10_000, 300_000).is_empty());
    }

    #[test]
    fn without_sleep_an_empty_page_closes_before_the_next_opens() {
        let mut s = ready();
        s.activate(ProviderId::Tidal, 1_000);
        assert_eq!(s.over(1_000, 1, 0, 0), [YT]);
    }

    #[test]
    fn a_page_that_never_answered_is_closed_too() {
        let mut s = ready();
        s.activate(ProviderId::Tidal, 1_000);
        s.tick(20_000);
        assert_eq!(s.connection(YT), Connection::Unreachable);
        assert_eq!(s.forgotten(400_000), [YT]);
    }
}
