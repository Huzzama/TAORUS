//! What TAORUS shows: items, pages, lyrics and credits.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize, TS)]
#[serde(rename_all = "kebab-case")]
#[ts(export)]
pub enum ProviderId {
    YoutubeMusic,
    Tidal,
    Deezer,
    Spotify,
    AppleMusic,
}

impl ProviderId {
    /// Every service TAORUS knows.
    pub const ALL: [ProviderId; 5] = [ProviderId::YoutubeMusic, ProviderId::Tidal, ProviderId::Deezer, ProviderId::Spotify, ProviderId::AppleMusic];
    /// The services a listener can choose. The others are still being built.
    pub const OFFERED: [ProviderId; 2] = [ProviderId::YoutubeMusic, ProviderId::Tidal];

    pub fn as_str(self) -> &'static str {
        match self {
            ProviderId::YoutubeMusic => "youtube-music",
            ProviderId::Tidal => "tidal",
            ProviderId::Deezer => "deezer",
            ProviderId::Spotify => "spotify",
            ProviderId::AppleMusic => "apple-music",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|p| p.as_str() == s)
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum ItemKind {
    Track,
    Video,
    Album,
    Artist,
    Playlist,
    Mix,
    #[default]
    Other,
}

/// A name that may lead somewhere, such as an artist on a track.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Link {
    pub name: String,
    pub id: Option<String>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Item {
    pub id: String,
    pub kind: ItemKind,
    pub title: String,
    pub subtitle: String,
    pub artists: Vec<Link>,
    pub album: Option<Link>,
    pub artwork: Option<String>,
    /// The provider's own moving cover: the address of its list of sizes.
    pub motion: Option<String>,
    /// Seconds.
    pub duration: Option<f64>,
    pub explicit: bool,
    /// The provider's own quality label, never a guess.
    pub quality: Option<String>,
    /// How often it was played, where the provider says so.
    pub plays: Option<f64>,
    /// The provider's own colour for this tile, as #rrggbb.
    pub tint: Option<String>,
    /// Opaque to everything except the adapter that produced it.
    pub play: Option<serde_json::Value>,
    /// Opaque to everything except the adapter that produced it.
    pub open: Option<serde_json::Value>,
    /// Whether it is in the listener's collection. None when the provider has not said.
    pub saved: Option<bool>,
    /// Opaque: what the adapter needs to save or unsave it. None means it cannot be saved.
    pub save: Option<serde_json::Value>,
    /// This row's own id inside a playlist, where the same track may appear twice.
    pub entry: Option<String>,
    /// The listener may change this playlist.
    pub editable: bool,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum SectionLayout {
    /// Covers side by side.
    #[default]
    Shelf,
    /// Rows of tracks or mixed results.
    List,
    /// Text links without artwork, such as moods.
    Links,
    /// Small tiles in columns: cover, title and one line.
    Grid,
    /// Like `Grid`, for the few places a listener returns to most.
    Shortcuts,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Section {
    pub title: String,
    pub layout: SectionLayout,
    pub items: Vec<Item>,
    /// Leads to the whole list when only part of it is here.
    pub all: Option<Item>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Filter {
    pub label: String,
    pub selected: bool,
    pub token: Option<serde_json::Value>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Page {
    /// The album, artist or playlist this page is about, if any.
    pub header: Option<Item>,
    /// The provider's own wide picture for the top of this page.
    pub banner: Option<String>,
    pub description: String,
    /// For example "14 tracks, 1 hour 1 minute", as the provider words it.
    pub facts: Vec<String>,
    pub filters: Vec<Filter>,
    pub sections: Vec<Section>,
    pub more: Option<String>,
    /// Shown when the page is empty for a reason the provider gave.
    pub message: Option<String>,
    /// What the provider says about an album, each thing in its own place. Every service fills in the
    /// same fields, so that one album view fits them all. None on other pages.
    pub album: Option<AlbumInfo>,
}

/// A field that the provider did not fill in is None. Nothing is taken from another service.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct AlbumInfo {
    /// "Album", "Single", "EP" or "Compilation", when the provider says which.
    pub form: Option<String>,
    /// 2013-05-17, or only 2013.
    pub released: Option<String>,
    pub genre: Option<String>,
    pub label: Option<String>,
    pub copyright: Option<String>,
    /// How many songs the whole album has, also when not all of them are here.
    pub count: Option<u32>,
    /// Seconds, for the whole album.
    pub duration: Option<f64>,
    /// Set for a virtual album: the id of the one video that it is made from. It is no official release.
    pub video: Option<String>,
}

/// Where the parts of a long video were found.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum ChapterSource {
    /// There are none that can be trusted.
    #[default]
    None,
    /// The provider's own chapters.
    Chapters,
    /// Times written in the description.
    Description,
}

/// One part of a long video.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Chapter {
    pub title: String,
    /// Only when the text names an artist and a title.
    pub artist: Option<String>,
    /// Seconds from the start of the video.
    pub start: f64,
    pub end: f64,
}

/// A long video, for a virtual album. Everything in it was said by the provider.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Compilation {
    /// The original video's id.
    pub video: String,
    pub title: String,
    pub channel: Link,
    pub description: String,
    pub published: Option<String>,
    /// The video's own picture, in its own shape.
    pub artwork: Option<String>,
    pub duration: Option<f64>,
    pub source: ChapterSource,
    pub chapters: Vec<Chapter>,
}

/// A search the provider proposes while the listener types.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct SuggestedSearch {
    pub text: String,
    /// The listener searched for this before.
    pub past: bool,
    /// Lets the provider forget this search. None when it cannot.
    #[ts(type = "unknown")]
    pub forget: Option<serde_json::Value>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Suggestions {
    pub searches: Vec<SuggestedSearch>,
    pub items: Vec<Item>,
}

/// A switch that belongs to the service and is kept in the listener's account
/// there. Adapters list only the ones they can both read and change.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Preference {
    pub id: String,
    pub label: String,
    pub detail: String,
    pub on: bool,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct PreferenceGroup {
    pub title: String,
    pub items: Vec<Preference>,
}

/// A part of the listener's own collection.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum LibrarySection {
    #[default]
    Playlists,
    Tracks,
    Albums,
    Artists,
    Mixes,
    Recent,
    Videos,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct LyricLine {
    /// Seconds from the start. None when the provider gives plain text only.
    pub at: Option<f64>,
    pub text: String,
    /// Only when the service itself times single words. They add up to `text`.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub words: Option<Vec<LyricWord>>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct LyricWord {
    /// Seconds from the start of the song.
    pub at: f64,
    pub end: f64,
    /// With the space after it, if there is one.
    pub text: String,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Lyrics {
    pub lines: Vec<LyricLine>,
    pub source: Option<String>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Credit {
    pub role: String,
    pub names: Vec<String>,
}
