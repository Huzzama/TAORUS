//! Provider descriptions. Adding a provider starts here.

use crate::{Capability, Feature, LibrarySection, ProviderId};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use ts_rs::TS;

/// Presentation limits a visual profile has to respect.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PresentationPolicy {
    /// Whether audio data can drive a visualizer on this provider.
    pub audio_reactive: Capability,
    pub attribution: String,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ProviderInfo {
    pub id: ProviderId,
    pub name: String,
    /// The parts of a personal collection this provider has.
    pub library: Vec<LibrarySection>,
    pub capabilities: BTreeMap<Feature, Capability>,
    pub policy: PresentationPolicy,
    /// What can only be changed on the official page, in the order a listener would look for it.
    pub elsewhere: Vec<String>,
}

impl ProviderInfo {
    pub fn capability(&self, feature: Feature) -> Capability {
        self.capabilities.get(&feature).cloned().unwrap_or(Capability::Unavailable {
            reason: "Not built yet.".into(),
        })
    }

    pub fn of(id: ProviderId) -> Self {
        use Capability::*;
        use Feature::*;
        let limited = |r: &str| Limited { reason: r.into() };
        let untested = |r: &str| Untested { reason: r.into() };
        let list = |l: &[&str]| l.iter().map(|s| s.to_string()).collect();
        let account = "Works with an account. Not every detail has been checked with one.";
        match id {
            ProviderId::YoutubeMusic => ProviderInfo {
                id,
                name: "YouTube Music".into(),
                library: vec![LibrarySection::Playlists, LibrarySection::Tracks, LibrarySection::Albums, LibrarySection::Artists, LibrarySection::Recent],
                capabilities: BTreeMap::from([
                    (Playback, limited("Ads play unless your account has Premium.")),
                    (Seek, limited("While signed out, YouTube may refuse to jump far into a song.")),
                    (Volume, Available),
                    (Shuffle, Available),
                    (Repeat, Available),
                    (Queue, Available),
                    (QueueEdit, Available),
                    (Radio, Available),
                    (Home, Available),
                    (Explore, Available),
                    (Search, Available),
                    (Library, untested(account)),
                    (Save, untested(account)),
                    (Playlists, untested(account)),
                    (Lyrics, limited("Plain text from YouTube Music, for songs that have it.")),
                    (SyncedLyrics, limited("YouTube Music's web player gives no timing. Timed lyrics come from LRCLIB.")),
                    (Credits, limited("Only what YouTube Music lists for the song.")),
                    (Video, limited("Switching one song between Song and Video depends on your account. YouTube Music offers it to Premium members.")),
                    (AudioQuality, limited("A choice of quality needs Premium. TAORUS always shows what is really playing.")),
                    (Preferences, limited("The switches YouTube Music sends for your account.")),
                    (Chapters, limited("Read from YouTube's chapters or the times in a video's description, for videos that have them.")),
                ]),
                policy: PresentationPolicy { audio_reactive: Available, attribution: "Plays through YouTube Music".into() },
                elsewhere: list(&["Restricted Mode, language and location", "Clearing your listening and search history", "Importing playlists and uploading music", "Artists for better recommendations", "Your channel, membership and Google account"]),
            },
            ProviderId::Tidal => ProviderInfo {
                id,
                name: "TIDAL".into(),
                library: vec![LibrarySection::Playlists, LibrarySection::Tracks, LibrarySection::Albums, LibrarySection::Artists, LibrarySection::Mixes, LibrarySection::Videos],
                capabilities: BTreeMap::from([
                    (Playback, limited("Without an account TIDAL plays 30-second previews.")),
                    (Seek, untested(account)),
                    (Volume, untested(account)),
                    (Shuffle, untested(account)),
                    (Repeat, untested(account)),
                    (Queue, untested(account)),
                    (QueueEdit, untested(account)),
                    (Radio, untested(account)),
                    (Home, Available),
                    (Explore, untested(account)),
                    (Search, Available),
                    (Library, untested(account)),
                    (Save, untested(account)),
                    (Playlists, untested(account)),
                    (Lyrics, untested(account)),
                    (SyncedLyrics, untested(account)),
                    (Credits, untested(account)),
                    (Video, untested("Built, and waiting to be confirmed on the real TIDAL page.")),
                    (AudioQuality, untested(account)),
                    (Preferences, untested("Autoplay, volume leveling and explicit music. Waiting to be confirmed on the real TIDAL page.")),
                    (Chapters, Unavailable { reason: "TIDAL gives its videos no chapters.".into() }),
                ]),
                policy: PresentationPolicy { audio_reactive: untested(account), attribution: "Plays through TIDAL".into() },
                elsewhere: list(&["Crossfade and adaptive streaming", "AI-labelled music and blocked artists", "Connecting Last.fm", "Language and privacy preferences", "Your profile, password, notifications and subscription"]),
            },
            ProviderId::Deezer => {
                let account = "Works with an account. Not every detail has been checked with one.";
                let mine = "Deezer's server accepts the questions TAORUS asks. Not every kind of change has been checked with a real library.";
                let later = |r: &str| Unavailable { reason: r.into() };
                ProviderInfo {
                    id,
                    name: "Deezer".into(),
                    library: vec![LibrarySection::Tracks, LibrarySection::Playlists, LibrarySection::Albums, LibrarySection::Artists],
                    capabilities: BTreeMap::from([
                        (Playback, limited("Without an account Deezer plays 30-second samples.")),
                        (Seek, untested(account)),
                        (Volume, Available),
                        (Shuffle, untested(account)),
                        (Repeat, untested(account)),
                        (Queue, untested(account)),
                        (QueueEdit, untested(account)),
                        (Radio, untested(account)),
                        (Home, Available),
                        (Explore, Available),
                        (Search, Available),
                        (Library, untested(mine)),
                        (Save, untested(mine)),
                        (Playlists, untested(mine)),
                        (Lyrics, Available),
                        (SyncedLyrics, Available),
                        (Credits, Available),
                        (Video, later("Deezer's page showed no music videos.")),
                        (AudioQuality, untested("Built from Deezer's own sound panel. A choice needs a paid account, and what it changes has not been measured.")),
                        (Preferences, later("Not built for Deezer yet.")),
                        (Chapters, later("Deezer's music has no chapters.")),
                    ]),
                    policy: PresentationPolicy { audio_reactive: later("Not built for Deezer yet."), attribution: "Plays through Deezer".into() },
                    elsewhere: list(&["Theme and color of the official page", "Your profile, password and subscription"]),
                }
            }
            ProviderId::Spotify => {
                let account = "Works with an account. Spotify plays nothing without one. Not every detail has been checked.";
                let later = |r: &str| Unavailable { reason: r.into() };
                ProviderInfo {
                    id,
                    name: "Spotify".into(),
                    library: vec![LibrarySection::Playlists, LibrarySection::Tracks, LibrarySection::Albums, LibrarySection::Artists],
                    capabilities: BTreeMap::from([
                        (Playback, untested("Needs an account. With a free one Spotify plays ads and limits skipping. Waiting to be confirmed.")),
                        (Seek, untested(account)),
                        (Volume, untested(account)),
                        (Shuffle, untested(account)),
                        (Repeat, untested(account)),
                        (Queue, untested(account)),
                        (QueueEdit, untested(account)),
                        (Radio, later("Not built for Spotify yet.")),
                        (Home, Available),
                        (Explore, Available),
                        (Search, Available),
                        (Library, untested(account)),
                        (Save, untested(account)),
                        (Playlists, untested(account)),
                        (Lyrics, untested("Only for the song that plays. Spotify sends lyrics only to an account.")),
                        (SyncedLyrics, untested("Only for the song that plays. Spotify sends lyrics only to an account.")),
                        (Credits, later("Not built for Spotify yet.")),
                        (Video, later("Spotify keeps music videos for Premium. Not built yet.")),
                        (AudioQuality, limited("TAORUS shows the quality Spotify reports. It is chosen on Spotify's own page.")),
                        (Preferences, later("Not built for Spotify yet.")),
                        (Chapters, later("Spotify's music has no chapters.")),
                    ]),
                    policy: PresentationPolicy { audio_reactive: later("Not built for Spotify yet."), attribution: "Plays through Spotify".into() },
                    elsewhere: list(&["Streaming quality", "Playlist folders, pins and sorting", "Connecting to other devices", "Podcasts and audiobooks", "Your profile, password and plan"]),
                }
            }
            ProviderId::AppleMusic => {
                let account = "Works with an account. Not every detail has been checked with one.";
                let later = |r: &str| Unavailable { reason: r.into() };
                ProviderInfo {
                    id,
                    name: "Apple Music".into(),
                    library: vec![LibrarySection::Recent, LibrarySection::Artists, LibrarySection::Albums, LibrarySection::Tracks, LibrarySection::Videos, LibrarySection::Playlists],
                    capabilities: BTreeMap::from([
                        (Playback, untested("Samples of 90 seconds play without an account. Whole songs are copy-protected and wait to be confirmed on each system. The web view on Linux has no copy protection, so only samples play there.")),
                        (Seek, Available),
                        (Volume, Available),
                        (Shuffle, Available),
                        (Repeat, Available),
                        (Queue, Available),
                        (QueueEdit, Available),
                        (Radio, untested(account)),
                        (Home, Available),
                        (Explore, Available),
                        (Search, Available),
                        (Library, untested(account)),
                        (Save, untested(account)),
                        (Playlists, untested(account)),
                        (Lyrics, untested("Apple sends lyrics only to an account.")),
                        (SyncedLyrics, untested("Apple sends lyrics only to an account.")),
                        (Credits, Available),
                        (Video, limited("Samples of music videos play without an account. Whole videos wait to be confirmed.")),
                        (AudioQuality, untested("Apple's web player offers 64 and 256 kbps. Lossless and Dolby Atmos are kept for Apple's own apps.")),
                        (Preferences, untested(account)),
                        (Chapters, later("Apple Music's music has no chapters.")),
                    ]),
                    policy: PresentationPolicy { audio_reactive: later("Not built for Apple Music yet."), attribution: "Plays through Apple Music".into() },
                    elsewhere: list(&["Your account and subscription", "Playlist folders and collaboration", "Moving music from another service", "Lossless and Dolby Atmos, in Apple's own apps"]),
                }
            }
        }
    }
}
