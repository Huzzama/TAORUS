//! The few addresses that TAORUS itself asks, besides the services' own pages.
//!
//! Covers: TIDAL's image host does not send the header that lets a web page
//! read a picture's pixels, so the interface can show its covers but not draw
//! with them. Any other desktop program loads them directly, and so does this.
//! Facts: MusicBrainz asks programs to say who they are and to ask only once a
//! second, which a web page cannot do.
//!
//! Nothing of the person's account is ever sent, and no cookies are kept.

use std::{
    fs, io,
    path::PathBuf,
    sync::Mutex,
    thread::sleep,
    time::{Duration, Instant},
};
use tauri::Url;
use ureq::{Body, ResponseExt, http::Response};

const LARGEST_PICTURE: u64 = 8 * 1024 * 1024;
const LARGEST_ANSWER: u64 = 6 * 1024 * 1024;
const NAME: &str = concat!("TAORUS/", env!("CARGO_PKG_VERSION"), " (unofficial open-source music client)");

/// An https address without a login, a port or anything after `#`.
fn plain(address: &str) -> Option<Url> {
    let url = Url::parse(address).ok()?;
    let fits = url.scheme() == "https" && url.port().is_none() && url.username().is_empty() && url.password().is_none() && url.fragment().is_none();
    fits.then_some(url)
}

/// Only pictures of releases, and only from here. The interface cannot use
/// this to reach anything else.
fn picture_at(address: &str) -> Option<Url> {
    let url = plain(address)?;
    let path = url.path();
    let fits = url.query().is_none()
        && match url.host_str()? {
            "resources.tidal.com" => path.starts_with("/images/") && path.ends_with(".jpg"),
            "coverartarchive.org" => path.starts_with("/release/"),
            _ => false,
        };
    fits.then_some(url)
}

/// Only the open databases that the documentation names.
fn facts_at(address: &str) -> Option<Url> {
    let url = plain(address)?;
    let path = url.path();
    let fits = match url.host_str()? {
        "musicbrainz.org" => path.starts_with("/ws/2/"),
        "www.wikidata.org" | "commons.wikimedia.org" | "en.wikipedia.org" | "es.wikipedia.org" | "pt.wikipedia.org" | "fr.wikipedia.org" => path == "/w/api.php",
        "coverartarchive.org" => path.starts_with("/release/") && url.query().is_none(),
        // The public page of one artist, by its number. Asked only when the listener has switched it on.
        "music.apple.com" => url.query().is_none() && numbered(path, "/us/artist/"),
        // Apple's own open catalogue: which artists have a name, and which albums belong to an artist.
        "itunes.apple.com" => path == "/lookup" || path == "/search",
        _ => false,
    };
    fits.then_some(url)
}

fn refused(text: &str) -> bool {
    text.trim_start().starts_with("{\"error\"")
}

fn numbered(path: &str, before: &str) -> bool {
    path.strip_prefix(before).is_some_and(|n| (1..=20).contains(&n.len()) && n.bytes().all(|b| b.is_ascii_digit()))
}

/// Pages that a listener may open in their own browser from a printed source.
pub fn page_at(address: &str) -> Option<Url> {
    let url = plain(address)?;
    let host = url.host_str()?;
    // Where a listener gets a key of their own for research.
    if ["https://aistudio.google.com/apikey", "https://app.tavily.com/home"].contains(&url.as_str()) {
        return Some(url);
    }
    let known = ["musicbrainz.org", "coverartarchive.org", "commons.wikimedia.org", "en.wikipedia.org", "es.wikipedia.org", "pt.wikipedia.org", "fr.wikipedia.org"];
    let path = url.path();
    let apple = host == "music.apple.com" && url.query().is_none() && (numbered(path, "/us/artist/") || path.starts_with("/us/concerts/ce."));
    (known.contains(&host) || apple).then_some(url)
}

/// Trusts what the system trusts, on every system.
fn tls() -> ureq::tls::TlsConfig {
    use ureq::tls::{RootCerts, TlsConfig, TlsProvider};
    let provider = if cfg!(target_os = "linux") { TlsProvider::Rustls } else { TlsProvider::NativeTls };
    TlsConfig::builder().provider(provider).root_certs(RootCerts::PlatformVerifier).build()
}

/// One for each number of redirects. Kept, so that a second question to a host uses the open connection.
fn agent(redirects: u32) -> ureq::Agent {
    static AGENTS: Mutex<Vec<(u32, ureq::Agent)>> = Mutex::new(Vec::new());
    let mut all = AGENTS.lock().unwrap_or_else(|e| e.into_inner());
    if let Some((_, agent)) = all.iter().find(|(n, _)| *n == redirects) {
        return agent.clone();
    }
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(20)))
        .max_redirects(redirects)
        .https_only(true)
        .http_status_as_error(false)
        .user_agent(NAME)
        .tls_config(tls())
        .build()
        .into();
    all.push((redirects, agent.clone()));
    agent
}

fn get(url: &Url) -> Result<Response<Body>, String> {
    // The Cover Art Archive keeps its pictures at the Internet Archive and
    // sends everyone there. Nobody else may send us elsewhere. Apple only adds the artist's name to its own address.
    let archive = url.host_str() == Some("coverartarchive.org");
    let agent = agent(if archive { 4 } else if url.host_str() == Some("music.apple.com") { 2 } else { 0 });
    let reply = agent.get(url.as_str()).call().map_err(|e| e.to_string())?;
    let end = reply.get_uri().host().unwrap_or_default();
    let home = Some(end) == url.host_str() || (archive && (end == "archive.org" || end.ends_with(".archive.org")));
    if home { Ok(reply) } else { Err("The answer came from somewhere else.".into()) }
}

pub fn picture(address: &str) -> Result<Vec<u8>, String> {
    let url = picture_at(address).ok_or("This address is not a cover.")?;
    let mut reply = get(&url)?;
    if reply.status() != 200 || !reply.headers().get("content-type").is_some_and(|t| t.as_bytes().starts_with(b"image/")) {
        return Err("The cover did not load.".into());
    }
    reply.body_mut().with_config().limit(LARGEST_PICTURE).read_to_vec().map_err(|e| e.to_string())
}

/// Any address that a search may name: https, a real host name, nothing hidden in it.
pub fn open_address(address: &str) -> Option<Url> {
    let url = Url::parse(address).ok()?;
    let host = url.host_str()?;
    let fits = url.scheme() == "https" && url.port().is_none() && url.username().is_empty() && url.password().is_none();
    // Names only. A number, or a name without a dot, could be something in the listener's own network.
    let named = url.domain().is_some() && host.contains('.') && !host.ends_with('.') && ![".local", ".localhost", ".internal", ".lan", ".home", ".arpa", ".test"].iter().any(|e| host.ends_with(e));
    (fits && named).then_some(url)
}
/// Whether an address lies on the open internet, and not on this computer or in its own network.
fn outside(ip: std::net::IpAddr) -> bool {
    match ip {
        std::net::IpAddr::V4(a) => {
            let [x, y, ..] = a.octets();
            !(a.is_private() || a.is_loopback() || a.is_link_local() || a.is_unspecified() || a.is_multicast() || a.is_broadcast() || x == 0 || x >= 240 || (x == 100 && (64..128).contains(&y)))
        }
        std::net::IpAddr::V6(a) => a.to_ipv4_mapped().map_or(!(a.is_loopback() || a.is_unspecified() || a.is_multicast() || a.segments()[0] & 0xfe00 == 0xfc00 || a.segments()[0] & 0xffc0 == 0xfe80), |v| outside(v.into())),
    }
}
/// A photograph that a search has found. The caller makes sure that it really was found. Nobody is
/// followed anywhere else, and what comes back must be a picture, whatever its host calls it.
pub fn photograph(address: &str) -> Result<Vec<u8>, String> {
    use std::net::ToSocketAddrs;
    const GONE: &str = "The photograph did not load.";
    let url = open_address(address).ok_or(GONE)?;
    let mut places = (url.host_str().ok_or(GONE)?, 443).to_socket_addrs().map_err(|_| GONE)?;
    if !places.all(|p| outside(p.ip())) {
        return Err(GONE.into());
    }
    let mut reply = agent(0).get(url.as_str()).call().map_err(|_| GONE)?;
    if reply.status() != 200 {
        return Err(GONE.into());
    }
    let bytes = reply.body_mut().with_config().limit(LARGEST_PICTURE).read_to_vec().map_err(|_| GONE)?;
    if is_picture(&bytes) { Ok(bytes) } else { Err(GONE.into()) }
}
/// JPEG, PNG or WebP, by its first bytes.
fn is_picture(b: &[u8]) -> bool {
    b.starts_with(&[0xff, 0xd8, 0xff]) || b.starts_with(b"\x89PNG\r\n\x1a\n") || (b.starts_with(b"RIFF") && b.get(8..12) == Some(b"WEBP"))
}

/// The two services that the booklet's research uses, and no others. Neither the key nor
/// the address may appear in a message, because messages reach the interface.
pub fn post(address: &str, (name, secret): (&str, &str), body: &serde_json::Value) -> Result<serde_json::Value, String> {
    let known = ["https://api.tavily.com/search", "https://generativelanguage.googleapis.com/v1beta/models/"];
    if !known.iter().any(|k| address.starts_with(k)) {
        return Err("This address is not one of our sources.".into());
    }
    let mut reply = agent(0)
        .post(address)
        .config()
        .timeout_global(Some(Duration::from_secs(45)))
        .build()
        .header(name, secret)
        .header("content-type", "application/json")
        .send(body.to_string())
        .map_err(|_| "The research service did not answer.".to_owned())?;
    match reply.status().as_u16() {
        200 => {
            let text = reply.body_mut().with_config().limit(LARGEST_ANSWER).read_to_string().map_err(|_| "The answer broke off.".to_owned())?;
            serde_json::from_str(&text).map_err(|_| "The answer could not be read.".into())
        }
        400 | 401 | 403 => Err("The research service refused the key or the question.".into()),
        432 | 433 => Err("The key has no questions left this month.".into()),
        429 | 503 => Err("The source is busy.".into()),
        other => Err(format!("The research service answered {other}.")),
    }
}

/// MusicBrainz allows one question a second. Questions wait for each other here.
static TURN: Mutex<Option<Instant>> = Mutex::new(None);
const PAUSE: Duration = Duration::from_millis(1100);

/// The interface decides when to ask a busy source again, so that a more important question can go first.
pub fn facts(address: &str) -> Result<String, String> {
    let url = facts_at(address).ok_or("This address is not one of our sources.")?;
    let mut reply = if url.host_str() == Some("musicbrainz.org") {
        let mut last = TURN.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(since) = last.map(|t| t.elapsed()) {
            sleep(PAUSE.saturating_sub(since));
        }
        let reply = get(&url);
        *last = Some(Instant::now());
        reply?
    } else {
        get(&url)?
    };
    match reply.status().as_u16() {
        200 => reply.body_mut().with_config().limit(LARGEST_ANSWER).read_to_string().map_err(|e| e.to_string()),
        404 => Err("Not found.".into()),
        429 | 503 => Err("The source is busy.".into()),
        other => Err(format!("The source answered {other}.")),
    }
}

/// Answers of the open databases, kept on this computer so that the same artist or album is not looked up again and again.
pub struct Shelf(pub PathBuf);
const DAY: Duration = Duration::from_secs(24 * 3600);
const MOST: usize = 400;

impl Shelf {
    /// Concerts change, records do not.
    fn keeps(address: &str) -> Duration {
        if address.starts_with("https://music.apple.com/") {
            DAY
        } else if address.starts_with("research:") {
            // These cost the listener a question of their own, and records do not change.
            DAY * 90
        } else if address.starts_with("photos:") {
            // Pictures on the web move and go.
            DAY * 14
        } else {
            DAY * 7
        }
    }
    fn file(&self, address: &str) -> PathBuf {
        // FNV-1a, which stays the same from one version to the next. The address inside the file decides.
        let hash = address.bytes().fold(0xcbf2_9ce4_8422_2325_u64, |h, b| (h ^ u64::from(b)).wrapping_mul(0x0100_0000_01b3));
        self.0.join(format!("{hash:016x}.txt"))
    }
    pub fn find(&self, address: &str) -> Option<String> {
        let file = self.file(address);
        let age = fs::metadata(&file).ok()?.modified().ok()?.elapsed().ok()?;
        let text = fs::read_to_string(file).ok()?;
        let (first, rest) = text.split_once('\n')?;
        // "Nothing" is only true for now: someone may write about it tomorrow.
        let keeps = if (first.starts_with("research:") || first.starts_with("photos:")) && rest == "[]" { DAY } else { Self::keeps(address) };
        (first == address && age < keeps).then(|| rest.to_owned())
    }
    pub fn keep(&self, address: &str, text: &str) -> io::Result<()> {
        fs::create_dir_all(&self.0)?;
        let (file, temp) = (self.file(address), self.file(address).with_extension("tmp"));
        fs::write(&temp, format!("{address}\n{text}"))?;
        fs::rename(temp, file)?;
        let mut all: Vec<_> = fs::read_dir(&self.0)?.flatten().filter_map(|e| Some((e.metadata().ok()?.modified().ok()?, e.path()))).collect();
        if all.len() > MOST {
            all.sort();
            for (_, old) in &all[..all.len() - MOST] {
                let _ = fs::remove_file(old);
            }
        }
        Ok(())
    }
    /// From here when it is known and not too old, or else from the source. Only good answers are kept.
    pub fn facts(&self, address: &str) -> Result<String, String> {
        facts_at(address).ok_or("This address is not one of our sources.")?;
        if let Some(text) = self.find(address) {
            return Ok(text);
        }
        let text = facts(address)?;
        // The encyclopedias say "too much at once" in an answer that looks like a good one. It must not be kept.
        if refused(&text) {
            return Err("The source is busy.".into());
        }
        if let Err(e) = self.keep(address, &text) {
            eprintln!("TAORUS could not keep an answer: {e}");
        }
        Ok(text)
    }
    pub fn clear(&self) -> io::Result<()> {
        if self.0.exists() { fs::remove_dir_all(&self.0) } else { Ok(()) }
    }
}

#[cfg(test)]
mod tests {
    use super::{facts_at, page_at, picture_at, refused};

    #[test]
    fn does_not_keep_a_refusal() {
        assert!(refused(r#"{"error":{"code":"maxlag"}}"#) && !refused(r#"{"entities":{}}"#));
    }

    #[test]
    fn a_found_photograph_lies_on_the_open_internet() {
        assert!(super::open_address("https://press.example/a.jpg?w=1200#x").is_some());
        for bad in ["http://press.example/a.jpg", "https://localhost/a.jpg", "https://router.local/a.jpg", "https://192.168.1.1/a.jpg", "https://[::1]/a.jpg", "https://press.example:8080/a.jpg", "https://me@press.example/a.jpg", "https://2130706433/a.jpg", "file:///a.jpg", "data:image/png;base64,AA"] {
            assert!(super::open_address(bad).is_none(), "{bad}");
        }
        for (ip, open) in [("8.8.8.8", true), ("10.1.2.3", false), ("127.0.0.1", false), ("169.254.169.254", false), ("100.100.1.1", false), ("0.0.0.0", false), ("2606:4700::1", true), ("::1", false), ("fd00::1", false), ("fe80::1", false), ("::ffff:192.168.0.1", false)] {
            assert_eq!(super::outside(ip.parse().unwrap()), open, "{ip}");
        }
        assert!(super::is_picture(&[0xff, 0xd8, 0xff, 0xe0]) && super::is_picture(b"RIFF\0\0\0\0WEBPVP8 ") && !super::is_picture(b"<!doctype html>") && !super::is_picture(b"<svg xmlns") && !super::is_picture(b"RIFF"));
        // Not found: never followed, never explained with an address.
        assert_eq!(super::photograph("https://127.0.0.1/secret").unwrap_err(), "The photograph did not load.");
    }

    #[test]
    fn only_covers_are_fetched() {
        for good in ["https://resources.tidal.com/images/aaaaaaaa/bbbb/cccc/dddd/eeeeeeeeeeee/1280x1280.jpg", "https://coverartarchive.org/release/3c8cbdc8/6803443889-500.jpg"] {
            assert!(picture_at(good).is_some(), "{good}");
        }
        for bad in [
            "http://resources.tidal.com/images/a/1280x1280.jpg",
            "https://resources.tidal.com.example.org/images/a/1280x1280.jpg",
            "https://resources.tidal.com@example.org/images/a.jpg",
            "https://someone@resources.tidal.com/images/a.jpg",
            "https://resources.tidal.com:8443/images/a.jpg",
            "https://resources.tidal.com/images/../private/a.jpg",
            "https://resources.tidal.com/images/a.jpg?token=1",
            "https://listen.tidal.com/images/a.jpg",
            "file:///images/a.jpg",
        ] {
            assert!(picture_at(bad).is_none(), "{bad}");
        }
    }

    #[test]
    fn only_the_named_sources_are_asked() {
        for good in ["https://musicbrainz.org/ws/2/release/x?inc=recordings&fmt=json", "https://en.wikipedia.org/w/api.php?action=parse", "https://es.wikipedia.org/w/api.php?action=query", "https://coverartarchive.org/release/x", "https://itunes.apple.com/lookup?id=1&entity=album", "https://itunes.apple.com/search?term=x"] {
            assert!(facts_at(good).is_some(), "{good}");
        }
        for bad in ["https://musicbrainz.org/login", "https://en.wikipedia.org/wiki/X", "https://evil.wikipedia.org/w/api.php", "http://musicbrainz.org/ws/2/x", "https://tidal.com/ws/2/x", "https://itunes.apple.com/genre/x"] {
            assert!(facts_at(bad).is_none(), "{bad}");
        }
        assert!(page_at("https://en.wikipedia.org/wiki/OK_Computer").is_some());
        assert!(facts_at("https://music.apple.com/us/artist/966309175").is_some() && page_at("https://music.apple.com/us/concerts/ce.ed13505e-f7d5").is_some());
        for bad in ["https://music.apple.com/us/search?term=x", "https://music.apple.com/v1/catalog/us", "https://music.apple.com/us/artist/x/1", "https://music.apple.com/us/artist/1?l=en", "https://amp-api.music.apple.com/us/artist/1"] {
            assert!(facts_at(bad).is_none(), "{bad}");
        }
        assert!(page_at("https://example.org/").is_none() && page_at("javascript:alert(1)").is_none());
    }

    /// Asks the real hosts. Run it by hand: `cargo test -p taorus -- --ignored`.
    #[test]
    #[ignore = "needs the network"]
    fn the_real_hosts_answer() {
        let cover = super::picture("https://resources.tidal.com/images/0dfd3368/3aa1/49a3/935f/10ffb39803c0/1280x1280.jpg").unwrap();
        assert_eq!(&cover[..3], &[0xff, 0xd8, 0xff], "a JPEG file");
        let release = "https://coverartarchive.org/release/3c8cbdc8-555f-3987-8f03-6baf9488d1b0";
        assert!(super::facts(release).unwrap().contains("\"images\""));
        assert!(super::picture(&format!("{release}/6803443889-500.jpg")).unwrap().len() > 10_000);
    }

    #[test]
    fn answers_are_kept_for_a_while_and_can_be_forgotten() {
        let s = super::Shelf(std::env::temp_dir().join(format!("taorus-test-{}", std::process::id())));
        let (a, b) = ("https://musicbrainz.org/ws/2/artist/a", "https://musicbrainz.org/ws/2/artist/b");
        assert!(s.find(a).is_none());
        s.keep(a, "one\ntwo").unwrap();
        assert_eq!(s.find(a).as_deref(), Some("one\ntwo"));
        assert!(s.find(b).is_none());
        // Another address in the same file is not an answer.
        std::fs::rename(s.file(a), s.file(b)).unwrap();
        assert!(s.find(b).is_none());
        assert!(s.facts("https://example.org/").is_err());
        s.clear().unwrap();
        assert!(!s.0.exists() && s.clear().is_ok());
    }
}
