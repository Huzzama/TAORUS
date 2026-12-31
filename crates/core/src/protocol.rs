//! Messages between the core and a provider's bridge, and the interface.

use crate::{Compilation, Credit, Feature, Item, LibrarySection, Lyrics, Page, PreferenceGroup, Suggestions};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Repeat {
    #[default]
    Off,
    All,
    One,
}

/// One song may exist as a recording and as a music video.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum MediaMode {
    Song,
    Video,
}

/// What someone did with the mouse or keyboard on the moving picture, which
/// belongs to the official page and not to our interface.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Gesture {
    Move,
    Toggle,
    Fullscreen,
    Exit,
    Back,
    Ahead,
    Mute,
}

/// Something the interface asks a provider to do.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(tag = "op", rename_all = "camelCase")]
#[ts(export)]
#[allow(clippy::large_enum_variant)] // one at a time, never stored in bulk
pub enum Request {
    Play,
    Pause,
    Next,
    Previous,
    Seek { seconds: f64 },
    SetVolume { volume: f64 },
    SetShuffle { on: bool },
    SetRepeat { mode: Repeat },
    PlayItem { item: Item, shuffle: bool },
    QueueJump { index: usize },
    QueueAdd { item: Item, next: bool },
    /// `id` guards against a queue that changed since the listener looked at it.
    QueueRemove { index: usize, id: String },
    QueueMove { from: usize, to: usize, id: String },
    /// Removes everything after the current track.
    QueueClear,
    Radio { item: Item },
    Home,
    Explore,
    Library { section: LibrarySection },
    Search { query: String, filter: Option<serde_json::Value> },
    /// What to offer while the listener types. An empty query asks for past searches.
    Suggest { query: String },
    ForgetSearch {
        #[ts(type = "unknown")]
        token: serde_json::Value,
    },
    Open { item: Item },
    More { token: String },
    Lyrics { item: Item },
    Credits { item: Item },
    /// What is in one long video: its parts, its description and its picture.
    Compilation { item: Item },
    Save { item: Item, on: bool },
    /// The playlists the listener may change.
    EditablePlaylists,
    CreatePlaylist { title: String, description: String, item: Option<Item> },
    EditPlaylist { playlist: Item, title: String, description: String },
    DeletePlaylist { playlist: Item },
    PlaylistAdd { playlist: Item, item: Item },
    PlaylistRemove { playlist: Item, item: Item, index: usize },
    /// Moves a row so that it comes before `before`, or last.
    PlaylistMove { playlist: Item, item: Item, from: usize, to: usize, before: Option<Item> },
    SetQuality { value: String },
    /// The service's own switches, as they stand now.
    Preferences,
    SetPreference { id: String, on: bool },
    /// Switches the current song between its recording and its music video.
    SetMode { mode: MediaMode },
    /// Covers to build a picture from, for a playlist that has none of its own.
    Covers { item: Item },
    /// Shows only the moving picture, `height` pixels tall, or the whole page again. Sent by the core.
    Stage { on: bool, height: f64 },
    /// Describes the adapter's view of the page, without personal data.
    Inspect,
}

impl Request {
    /// The feature this request depends on.
    pub fn feature(&self) -> Feature {
        match self {
            Request::Play
            | Request::Pause
            | Request::Next
            | Request::Previous
            | Request::PlayItem { .. } => Feature::Playback,
            Request::Seek { .. } => Feature::Seek,
            Request::SetVolume { .. } => Feature::Volume,
            Request::SetShuffle { .. } => Feature::Shuffle,
            Request::SetRepeat { .. } => Feature::Repeat,
            Request::QueueJump { .. } => Feature::Queue,
            Request::QueueAdd { .. }
            | Request::QueueRemove { .. }
            | Request::QueueMove { .. }
            | Request::QueueClear => Feature::QueueEdit,
            Request::Radio { .. } => Feature::Radio,
            Request::Save { .. } => Feature::Save,
            Request::EditablePlaylists
            | Request::CreatePlaylist { .. }
            | Request::EditPlaylist { .. }
            | Request::DeletePlaylist { .. }
            | Request::PlaylistAdd { .. }
            | Request::PlaylistRemove { .. }
            | Request::PlaylistMove { .. } => Feature::Playlists,
            Request::SetQuality { .. } => Feature::AudioQuality,
            Request::SetMode { .. } | Request::Stage { .. } => Feature::Video,
            Request::Preferences | Request::SetPreference { .. } => Feature::Preferences,
            Request::Inspect => Feature::Playback,
            Request::Home | Request::Covers { .. } | Request::More { .. } | Request::Open { .. } => Feature::Home,
            Request::Explore => Feature::Explore,
            Request::Library { .. } => Feature::Library,
            Request::Search { .. } | Request::Suggest { .. } | Request::ForgetSearch { .. } => Feature::Search,
            Request::Lyrics { .. } => Feature::Lyrics,
            Request::Credits { .. } => Feature::Credits,
            Request::Compilation { .. } => Feature::Chapters,
        }
    }

    /// Rejects values that would make no sense to a player.
    pub fn validate(&self) -> Result<(), ProviderError> {
        let bad = |m: &str| Err(ProviderError::new(ErrorKind::Failed, m));
        match self {
            Request::Seek { seconds } if !seconds.is_finite() || *seconds < 0.0 => {
                bad("That position is not valid.")
            }
            Request::SetVolume { volume } if !(0.0..=1.0).contains(volume) => {
                bad("Volume must be between 0 and 1.")
            }
            Request::Search { query, .. } if query.trim().is_empty() => bad("Type something to search for."),
            Request::Search { query, .. } | Request::Suggest { query } if query.len() > 500 => bad("That search is too long."),
            Request::CreatePlaylist { title, .. } | Request::EditPlaylist { title, .. } if title.trim().is_empty() => {
                bad("Give the playlist a name.")
            }
            Request::CreatePlaylist { title, description, .. } | Request::EditPlaylist { title, description, .. }
                if title.chars().count() > 150 || description.chars().count() > 500 =>
            {
                bad("That name or description is too long.")
            }
            Request::EditPlaylist { playlist, .. }
            | Request::DeletePlaylist { playlist }
            | Request::PlaylistAdd { playlist, .. }
            | Request::PlaylistRemove { playlist, .. }
            | Request::PlaylistMove { playlist, .. }
                if !playlist.editable =>
            {
                bad("Only your own playlists can be changed.")
            }
            _ => Ok(()),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(tag = "type", rename_all = "camelCase")]
#[ts(export)]
#[allow(clippy::large_enum_variant)] // one at a time, never stored in bulk
pub enum Reply {
    Done,
    Page { page: Box<Page> },
    Lyrics { lyrics: Lyrics },
    Credits { credits: Vec<Credit> },
    Compilation { compilation: Compilation },
    Created { item: Item },
    Suggestions { suggestions: Suggestions },
    Covers { images: Vec<String> },
    Preferences { groups: Vec<PreferenceGroup> },
    Report { lines: Vec<String> },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum ErrorKind {
    Timeout,
    NotReady,
    SignInRequired,
    /// The official page needs the person, for example a robot check.
    Attention,
    Unsupported,
    NotFound,
    Failed,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ProviderError {
    pub kind: ErrorKind,
    pub message: String,
}

impl ProviderError {
    pub fn new(kind: ErrorKind, message: impl Into<String>) -> Self {
        Self { kind, message: message.into() }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Account {
    #[default]
    Unknown,
    SignedOut,
    SignedIn,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum PlayStatus {
    #[default]
    Idle,
    Playing,
    Paused,
    /// Asked to play, but no sound is coming out yet.
    Buffering,
    Ended,
}

/// One quality the listener can ask for.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct QualityOption {
    pub value: String,
    pub label: String,
}

/// The player as the official page reports it.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Playback {
    pub status: PlayStatus,
    pub item: Option<Item>,
    pub position: f64,
    pub duration: f64,
    pub volume: f64,
    pub shuffle: Option<bool>,
    pub repeat: Option<Repeat>,
    pub advert: bool,
    /// The service plays only a short sample of this track.
    pub preview: bool,
    /// A moving picture is available right now.
    pub picture: bool,
    /// The forms this song can be switched between. Empty when there is no choice.
    pub modes: Vec<MediaMode>,
    pub mode: Option<MediaMode>,
    /// What is playing now, as measured, not as asked for.
    pub quality: Option<String>,
    /// What the listener may ask for. Empty when there is no choice.
    pub qualities: Vec<QualityOption>,
    pub quality_choice: Option<String>,
    pub error: Option<String>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Queue {
    pub items: Vec<Item>,
    pub index: Option<usize>,
}

/// What an official page holds, as numbers only. Pictures, films and canvases in megabytes unpacked.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Weight {
    pub nodes: u32,
    pub pictures: u32,
    pub picture_mb: f64,
    pub films: u32,
    pub film_mb: f64,
    pub playing: u32,
    pub canvases: u32,
    pub canvas_mb: f64,
    pub frames: u32,
    /// Animations that run.
    pub moving: u32,
}

/// Everything a bridge may send. Unknown messages are rejected by serde.
#[allow(clippy::large_enum_variant)] // Short-lived and handled at once.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(tag = "type", rename_all = "camelCase")]
#[ts(export)]
pub enum BridgeMessage {
    /// Sent once by every page load. The page has forgotten everything we told it.
    Hello,
    #[serde(rename_all = "camelCase")]
    Status { account: Account, attention: Option<String> },
    Playback { playback: Playback },
    Queue { queue: Queue },
    Gesture { gesture: Gesture },
    Reply { id: u32, reply: Reply },
    Failure { id: u32, error: ProviderError },
    /// Only while a measuring session runs.
    Weight { weight: Weight },
}
