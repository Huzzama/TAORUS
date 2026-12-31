//! What a provider can do, and how sure we are about it.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Feature {
    Playback,
    Seek,
    Volume,
    Shuffle,
    Repeat,
    Queue,
    /// Adding, removing, reordering and clearing.
    QueueEdit,
    Radio,
    Home,
    Explore,
    Search,
    Library,
    /// Saving to and removing from the collection.
    Save,
    /// Creating, changing and deleting the listener's own playlists.
    Playlists,
    Lyrics,
    SyncedLyrics,
    Credits,
    AudioQuality,
    /// Watching music videos.
    Video,
    /// The service's own switches, such as autoplay, read and changed from here.
    Preferences,
    /// The parts of a long video, for music that is on no album.
    Chapters,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(tag = "status", rename_all = "camelCase")]
#[ts(export)]
pub enum Capability {
    Available,
    /// Works, with a limit the listener should know about.
    Limited { reason: String },
    /// Built, but never confirmed against the real service. The interface may
    /// offer it and must not promise it.
    Untested { reason: String },
    Unavailable { reason: String },
}

impl Capability {
    pub fn usable(&self) -> bool {
        !matches!(self, Capability::Unavailable { .. })
    }
}
