//! Settings that survive a restart.

use crate::ProviderId;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::BTreeMap;
use ts_rs::TS;

/// Which object stands for the music.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum MediaFormat {
    #[default]
    Auto,
    Vinyl,
    Cd,
    Cassette,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum RecordFinish {
    #[default]
    Black,
    /// Coloured vinyl, made from the colours of the cover.
    Artwork,
}

/// The ways in which a record can be pressed.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum VinylFinish {
    Solid,
    Translucent,
    Smoke,
    Marble,
    Splatter,
    Split,
    Pinwheel,
    Picture,
    Glitter,
    Tricolor,
}

impl VinylFinish {
    pub const ALL: [Self; 10] = [Self::Solid, Self::Translucent, Self::Smoke, Self::Marble, Self::Splatter, Self::Split, Self::Pinwheel, Self::Picture, Self::Glitter, Self::Tricolor];
}

/// The records, discs and cassettes in the player. They are the same for every service.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct MediaSettings {
    pub enabled: bool,
    pub format: MediaFormat,
    /// Used when `custom` is off.
    pub finish: RecordFinish,
    /// Records in one plain colour. On for whoever starts new. Settings from before 0.14 do not
    /// have it and stay as they were chosen, so for them it is off.
    #[serde(default)]
    pub custom: bool,
    /// That colour, as "#rrggbb". None: taken from the cover.
    pub colour: Option<String>,
    /// What `Artwork` may choose from. An empty list means one plain colour.
    pub finishes: Vec<VinylFinish>,
    /// The one that `Artwork` takes for every album, whatever the list says.
    pub always: Option<VinylFinish>,
    /// Keeps an album's design for good, instead of only while it is recent.
    pub consistent: bool,
    /// Whether TAORUS may ask Wikimedia Commons for photographs. None until the listener decides.
    pub photos: Option<bool>,
    /// Whether TAORUS may search the web for photographs from the time of a release, with the listener's own
    /// keys. None until the listener decides. Their rights stay with whoever made them.
    pub web_photos: Option<bool>,
    /// Whether TAORUS may look up releases on MusicBrainz and Wikipedia. None until the listener decides.
    pub facts: Option<bool>,
    /// Whether a writer may turn what the sources say into short texts, with the listener's own keys.
    pub research: bool,
    /// Scans of the release's own booklet, from the Cover Art Archive. Their rights stay with the makers.
    pub scans: bool,
    /// How many photographs a poster shows, and how many are considered.
    pub photo_limit: u32,
    pub candidate_limit: u32,
    /// What a newer TAORUS wrote here. Kept and written back.
    #[serde(flatten)]
    #[ts(skip)]
    pub rest: Map<String, Value>,
}

impl Default for MediaSettings {
    fn default() -> Self {
        Self { enabled: true, format: MediaFormat::Auto, finish: RecordFinish::Artwork, custom: true, colour: None, finishes: VinylFinish::ALL.to_vec(), always: None, consistent: false, photos: None, web_photos: None, facts: None, research: false, scans: false, photo_limit: 5, candidate_limit: 100, rest: Map::new() }
    }
}

/// What lies behind the large player.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Backdrop {
    #[default]
    Blur,
    Color,
}

/// The colours of one interface. Those of the listener's own theme stay when another is chosen.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct ThemeChoice {
    /// A theme's id, "custom", or "own" for the colours the interface was drawn with.
    pub id: String,
    pub background: Option<String>,
    pub accent: Option<String>,
}

/// One value of a profile's own option.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(untagged)]
#[ts(export)]
pub enum OptionValue {
    Switch(bool),
    Number(f64),
    Text(String),
}
pub type OptionValues = BTreeMap<String, OptionValue>;

/// What the listener chose for one profile. Only the profile knows what the names mean,
/// so here only form and size are checked.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct ProfileOptions {
    /// The profile's list of options that these values were made for.
    pub version: u32,
    /// Only what differs from the profile's defaults.
    pub now: OptionValues,
    pub saved: Vec<SavedOptions>,
}
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct SavedOptions {
    pub name: String,
    pub values: OptionValues,
}

const MOST_PROFILES: usize = 40;
const MOST_VALUES: usize = 64;
const MOST_SAVED: usize = 20;

fn tidy(values: &mut OptionValues) {
    values.retain(|k, v| {
        let fits = match v {
            OptionValue::Switch(_) => true,
            OptionValue::Number(n) => n.is_finite(),
            OptionValue::Text(t) => t.chars().count() <= 200,
        };
        !k.is_empty() && k.len() <= 64 && fits
    });
    while values.len() > MOST_VALUES {
        values.pop_last();
    }
}

fn is_colour(s: &str) -> bool {
    s.len() == 7 && s.starts_with('#') && s[1..].bytes().all(|b| b.is_ascii_hexdigit())
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", default)]
#[ts(export)]
pub struct Settings {
    pub provider: ProviderId,
    /// A profile id, or "auto" to follow the provider.
    pub profile: String,
    pub volume: f64,
    /// The person has read that TAORUS is unofficial.
    pub accepted_notice: bool,
    pub reduce_motion: bool,
    /// Whether TAORUS asks LRCLIB for timed lyrics. On, unless the listener switched it off.
    #[serde(deserialize_with = "on_unless_told")]
    pub timed_lyrics: bool,
    /// The audio quality asked for, for services that forget it on every load.
    pub quality: BTreeMap<ProviderId, String>,
    pub backdrop: Backdrop,
    pub media: MediaSettings,
    /// Whether services that are still being tested can be chosen.
    pub trial_services: bool,
    /// The colour theme of each interface, by its profile id.
    pub themes: BTreeMap<String, ThemeChoice>,
    /// Whether TAORUS may read an artist's public page on Apple Music for pictures and concerts.
    pub artist_pages: bool,
    /// Whether a cover that moves is shown in place of the record, in the interface that has such covers.
    pub moving_covers: bool,
    /// The options of each profile, by its id.
    pub profiles: BTreeMap<String, ProfileOptions>,
    /// What a newer TAORUS wrote. Kept and written back.
    #[serde(flatten)]
    #[ts(skip)]
    pub rest: Map<String, Value>,
}

/// Up to 0.5.0 `null` meant that the listener had not been asked yet.
fn on_unless_told<'de, D: serde::Deserializer<'de>>(d: D) -> Result<bool, D::Error> {
    Ok(Option::<bool>::deserialize(d)?.unwrap_or(true))
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            provider: ProviderId::YoutubeMusic,
            profile: "auto".into(),
            volume: 0.8,
            accepted_notice: false,
            reduce_motion: false,
            timed_lyrics: true,
            quality: BTreeMap::new(),
            backdrop: Backdrop::Blur,
            media: MediaSettings::default(),
            trial_services: false,
            themes: BTreeMap::new(),
            artist_pages: false,
            moving_covers: true,
            profiles: BTreeMap::new(),
            rest: Map::new(),
        }
    }
}

impl Settings {
    /// Reads saved settings. What cannot be read gets its default, and the rest stays.
    pub fn from_json(text: &str) -> Self {
        Self::read(text).0
    }

    /// The same, and whether all of it could be read.
    pub fn read(text: &str) -> (Self, bool) {
        let Ok(found) = serde_json::from_str::<Value>(text) else { return (Self::default(), false) };
        if let Ok(all) = serde_json::from_value::<Self>(found.clone()) {
            return (all.cleaned(), true);
        }
        let reads = |v: &Value| serde_json::from_value::<Self>(v.clone()).is_ok();
        let kept = if found.is_object() { fitting(found, &reads) } else { None };
        (kept.and_then(|v| serde_json::from_value::<Self>(v).ok()).unwrap_or_default().cleaned(), false)
    }

    /// These settings with some of them changed. A part that is not named stays, so two changes
    /// at the same time do not undo each other. `null` gives a setting its default again.
    pub fn changed(&self, by: Value) -> Result<Self, String> {
        if !by.is_object() {
            return Err("A change of settings needs names.".into());
        }
        let mut all = serde_json::to_value(self).map_err(|e| e.to_string())?;
        merge(&mut all, by);
        serde_json::from_value::<Self>(all).map(Self::cleaned).map_err(|e| e.to_string())
    }

    pub fn cleaned(mut self) -> Self {
        self.volume = if self.volume.is_finite() { self.volume.clamp(0.0, 1.0) } else { 0.8 };
        if self.profile.is_empty() || self.profile.len() > 64 {
            self.profile = "auto".into();
        }
        self.media.photo_limit = self.media.photo_limit.clamp(1, 10);
        self.media.candidate_limit = self.media.candidate_limit.clamp(10, 100);
        self.media.colour = self.media.colour.take().filter(|c| is_colour(c));
        self.media.finishes = VinylFinish::ALL.into_iter().filter(|f| self.media.finishes.contains(f)).collect();
        self.themes.retain(|k, t| k.len() <= 64 && t.id.len() <= 32);
        for t in self.themes.values_mut() {
            t.background = t.background.take().filter(|c| is_colour(c));
            t.accent = t.accent.take().filter(|c| is_colour(c));
        }
        self.profiles.retain(|k, _| !k.is_empty() && k.len() <= 64);
        while self.profiles.len() > MOST_PROFILES {
            self.profiles.pop_last();
        }
        for p in self.profiles.values_mut() {
            tidy(&mut p.now);
            p.saved.retain(|s| !s.name.trim().is_empty() && s.name.chars().count() <= 60);
            p.saved.truncate(MOST_SAVED);
            for s in &mut p.saved {
                tidy(&mut s.values);
            }
        }
        self
    }
}

/// As much of a value as can be read, found by leaving out the smallest pieces that cannot.
fn fitting(v: Value, reads: &dyn Fn(&Value) -> bool) -> Option<Value> {
    if reads(&v) {
        return Some(v);
    }
    match v {
        Value::Object(all) => {
            let mut kept = Map::new();
            for (k, x) in all {
                let with = |x: &Value| {
                    let mut next = kept.clone();
                    next.insert(k.clone(), x.clone());
                    reads(&Value::Object(next))
                };
                if let Some(x) = fitting(x, &with) {
                    kept.insert(k, x);
                }
            }
            Some(Value::Object(kept)).filter(|v| reads(v))
        }
        Value::Array(all) => {
            let mut kept: Vec<Value> = Vec::new();
            for x in all {
                kept.push(x);
                if !reads(&Value::Array(kept.clone())) {
                    kept.pop();
                }
            }
            Some(Value::Array(kept)).filter(|v| reads(v))
        }
        _ => None,
    }
}

fn merge(into: &mut Value, by: Value) {
    match (into, by) {
        (Value::Object(into), Value::Object(by)) => {
            for (k, v) in by {
                if v.is_null() {
                    into.remove(&k);
                } else {
                    merge(into.entry(k).or_insert(Value::Null), v);
                }
            }
        }
        (into, by) => *into = by,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_odd_value_costs_only_itself() {
        let (s, whole) = Settings::read(r##"{"acceptedNotice":true,"provider":"tidal","profile":"spotify-default","volume":"loud","quality":{"tidal":"HIGH","gramophone":"x"},
            "media":{"format":"cd","finishes":["solid","velvet","glitter"],"photoLimit":7,"consistent":"yes"},"themes":{"tidal-default":"noir","deezer-default":{"id":"noir"}}}"##);
        assert!(!whole && s.accepted_notice && s.provider == ProviderId::Tidal && s.profile == "spotify-default");
        assert_eq!((s.volume, s.media.format, s.media.photo_limit, s.media.consistent), (0.8, MediaFormat::Cd, 7, false));
        assert_eq!(s.media.finishes, [VinylFinish::Solid, VinylFinish::Glitter]);
        assert_eq!(s.quality.len(), 1);
        assert_eq!(s.themes.keys().collect::<Vec<_>>(), ["deezer-default"]);
        for broken in ["", "null", "[1]", "[[", r#"{"acceptedNotice":tr"#] {
            assert_eq!(Settings::read(broken), (Settings::default(), false), "{broken}");
        }
    }

    #[test]
    fn keeps_what_a_newer_version_wrote() {
        let s = Settings::from_json(r#"{"volume":0.5,"hologram":{"on":true},"media":{"scent":"rain"}}"#);
        let again: Value = serde_json::to_value(s.changed(serde_json::json!({"reduceMotion": true})).unwrap()).unwrap();
        assert_eq!((&again["hologram"]["on"], &again["media"]["scent"], &again["volume"]), (&Value::Bool(true), &Value::from("rain"), &Value::from(0.5)));
    }

    #[test]
    fn a_change_touches_only_what_it_names() {
        let s = Settings { volume: 0.3, ..Settings::default() };
        let s = s.changed(serde_json::json!({"media": {"facts": true, "colour": "#102030"}})).unwrap();
        let s = s.changed(serde_json::json!({"media": {"photos": false, "colour": null}, "themes": {"a": {"id": "noir"}}})).unwrap();
        let s = s.changed(serde_json::json!({"themes": {"b": {"id": "clair"}}})).unwrap();
        assert_eq!((s.volume, s.media.facts, s.media.photos, s.media.colour.as_deref(), s.media.custom), (0.3, Some(true), Some(false), None, true));
        assert_eq!(s.themes.len(), 2);
        assert!(s.changed(serde_json::json!({"reduceMotion": "very"})).is_err());
        assert!(s.changed(serde_json::json!([])).is_err());
    }

    #[test]
    fn options_belong_to_one_profile_and_stay_small() {
        let s = Settings::default();
        let s = s.changed(serde_json::json!({"profiles": {"one": {"version": 1, "now": {"paper": "#fff", "wide": true, "speed": 0.5}}, "two": {"now": {"paper": "#000"}}}})).unwrap();
        let s = s.changed(serde_json::json!({"profiles": {"one": {"now": {"paper": null, "long": "x".repeat(300)}}}})).unwrap();
        assert_eq!(s.profiles["one"].now, BTreeMap::from([("speed".to_string(), OptionValue::Number(0.5)), ("wide".to_string(), OptionValue::Switch(true))]));
        assert_eq!(s.profiles["two"].now["paper"], OptionValue::Text("#000".into()));
        let many: Map<String, Value> = (0..100).map(|n| (format!("k{n:03}"), Value::from(n))).collect();
        assert_eq!(s.changed(serde_json::json!({"profiles": {"one": {"now": many}}})).unwrap().profiles["one"].now.len(), MOST_VALUES);
        assert_eq!(Settings::from_json(&serde_json::to_string(&s).unwrap()), s);
    }

    #[test]
    fn keeps_a_theme_for_each_interface_and_drops_odd_colours() {
        let s = Settings::from_json(r##"{"themes":{"tidal-default":{"id":"custom","background":"#102030","accent":"red; x"},"deezer-default":{"id":"noir"}}}"##);
        assert_eq!(s.themes["tidal-default"], ThemeChoice { id: "custom".into(), background: Some("#102030".into()), accent: None });
        assert_eq!(s.themes["deezer-default"].id, "noir");
        assert!(Settings::from_json("{}").themes.is_empty());
    }

    #[test]
    fn a_new_listener_gets_one_colour_and_an_old_one_keeps_what_they_chose() {
        let new = Settings::from_json("{}").media;
        assert!(new.custom && new.colour.is_none() && new.always.is_none());
        assert_eq!(new.finishes, VinylFinish::ALL);
        // Saved by 0.13.
        for (saved, finish) in [("black", RecordFinish::Black), ("artwork", RecordFinish::Artwork)] {
            let m = Settings::from_json(&format!(r#"{{"media":{{"enabled":true,"finish":"{saved}","consistent":true}}}}"#)).media;
            assert!(!m.custom && m.consistent && m.finish == finish);
            assert_eq!(m.finishes, VinylFinish::ALL);
        }
    }

    #[test]
    fn keeps_a_list_of_finishes_even_when_it_is_empty_and_drops_odd_colours() {
        let of = |t: &str| Settings::from_json(&format!(r#"{{"media":{t}}}"#)).media;
        assert!(of(r#"{"finishes":[]}"#).finishes.is_empty());
        assert_eq!(of(r#"{"finishes":["glitter","solid","glitter"]}"#).finishes, [VinylFinish::Solid, VinylFinish::Glitter]);
        assert_eq!(of(r#"{"colour":"red"}"#).colour, None);
        assert_eq!(of(r##"{"colour":"#A01020"}"##).colour.as_deref(), Some("#A01020"));
    }
}
