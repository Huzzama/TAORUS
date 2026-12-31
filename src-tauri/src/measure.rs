//! A measuring session: what TAORUS and its web views use while somebody works
//! with it. It runs only between a start and a stop that the listener chooses,
//! stays on this computer, and holds numbers and names of processes, services
//! and views. No titles, searches, addresses or account data are written.

use crate::stage;
use serde::Serialize;
use std::{
    collections::HashMap,
    fs::{self, File},
    io::{self, Write},
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, AtomicU64, Ordering},
        Arc, Mutex, MutexGuard,
    },
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use taorus_core::{ProviderId, Weight};
use tauri::{AppHandle, Manager};

const PAUSE: Duration = Duration::from_secs(2);
/// Someone who forgets to stop does not measure for days.
const LONGEST: Duration = Duration::from_secs(4 * 3600);

/// One process at one moment. What the system does not tell stays empty.
#[derive(Clone, Debug, Default, Serialize)]
pub struct Process {
    pub pid: u32,
    /// "TAORUS", "renderer", "graphics" and so on, and whose page it draws if that is known.
    pub kind: String,
    /// Memory that belongs to this process alone and is in use, in bytes.
    pub private: Option<u64>,
    pub working: Option<u64>,
    /// What this process has asked for, whether it lies in memory or was moved to disk.
    pub committed: Option<u64>,
    /// Percent of one processor core.
    pub cpu: Option<f64>,
    /// Everything read and written, disk and network and pipes, in bytes a second.
    pub io: Option<f64>,
    pub gpu: Option<f64>,
    pub gpu_dedicated: Option<u64>,
    pub gpu_shared: Option<u64>,
}

/// What one official page has loaded since the session began.
#[derive(Default)]
pub struct Traffic {
    pub bytes: AtomicU64,
    pub requests: AtomicU64,
    pub cached: AtomicU64,
    pub failed: AtomicU64,
}

#[derive(Serialize)]
struct Sample<'a> {
    /// Milliseconds since the session began.
    t: u64,
    processes: &'a [Process],
    /// Per page: bytes, requests, answers from its cache, failures.
    traffic: HashMap<&'a str, [u64; 4]>,
}

struct Session {
    dir: PathBuf,
    events: File,
    running: Arc<AtomicBool>,
    started: Instant,
}

#[derive(Default)]
pub struct Meter(Mutex<Option<Session>>);

fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// What the interface needs to write the report.
#[derive(Serialize)]
pub struct Raw {
    dir: String,
    seconds: u64,
    samples: String,
    events: String,
    system: System,
}

#[derive(Serialize)]
pub struct System {
    os: String,
    arch: &'static str,
    version: &'static str,
    build: &'static str,
    cores: usize,
    web_view: String,
}

fn system() -> System {
    System {
        os: os(),
        arch: std::env::consts::ARCH,
        version: env!("CARGO_PKG_VERSION"),
        build: if cfg!(debug_assertions) { "debug" } else { "release" },
        cores: std::thread::available_parallelism().map_or(0, |n| n.get()),
        web_view: tauri::webview_version().unwrap_or_else(|_| "unknown".into()),
    }
}

fn os() -> String {
    #[cfg(target_os = "linux")]
    if let Ok(text) = fs::read_to_string("/etc/os-release") {
        if let Some(name) = text.lines().find_map(|l| l.strip_prefix("PRETTY_NAME=")) {
            return name.trim_matches('"').into();
        }
    }
    std::env::consts::OS.into()
}

impl Meter {
    /// Starts, and says where the numbers go.
    pub fn start(&self, app: &AppHandle) -> io::Result<String> {
        let mut now = lock(&self.0);
        if let Some(s) = now.as_ref().filter(|s| s.running.load(Ordering::Relaxed)) {
            return Ok(s.dir.display().to_string());
        }
        let stamp = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs());
        let dir = app.path().app_config_dir().map_err(io::Error::other)?.join("performance").join(stamp.to_string());
        fs::create_dir_all(&dir)?;
        let (events, samples) = (File::create(dir.join("events.jsonl"))?, File::create(dir.join("samples.jsonl"))?);
        let running = Arc::new(AtomicBool::new(true));
        let started = Instant::now();
        *now = Some(Session { dir: dir.clone(), events, running: running.clone(), started });
        let app = app.clone();
        std::thread::spawn(move || run(&app, &running, started, samples));
        Ok(dir.display().to_string())
    }

    /// Lines from the interface: which view, how long something took.
    pub fn note(&self, lines: &[String]) {
        if let Some(s) = lock(&self.0).as_mut() {
            let t = s.started.elapsed().as_millis();
            for l in lines.iter().filter(|l| l.len() < 2000 && !l.contains('\n')) {
                let _ = writeln!(s.events, "{{\"t\":{t},\"e\":{l}}}");
            }
        }
    }

    /// What an official page holds.
    pub fn weight(&self, id: ProviderId, weight: &Weight) {
        if let Ok(serde_json::Value::Object(mut line)) = serde_json::to_value(weight) {
            line.insert("k".into(), "weight".into());
            line.insert("of".into(), id.as_str().into());
            self.note(&[serde_json::Value::Object(line).to_string()]);
        }
    }

    /// Stops and hands over what was measured.
    pub fn stop(&self) -> Result<Raw, String> {
        let s = lock(&self.0).take().ok_or("Nothing is being measured.")?;
        s.running.store(false, Ordering::Relaxed);
        let read = |name: &str| fs::read_to_string(s.dir.join(name)).map_err(|e| e.to_string());
        let raw = Raw { dir: s.dir.display().to_string(), seconds: s.started.elapsed().as_secs(), samples: read("samples.jsonl")?, events: read("events.jsonl")?, system: system() };
        let _ = fs::write(s.dir.join("system.json"), serde_json::to_vec_pretty(&raw.system).unwrap_or_default());
        Ok(raw)
    }
}

/// The report lies beside its numbers.
pub fn save(app: &AppHandle, dir: &str, text: &str) -> io::Result<String> {
    let home = app.path().app_config_dir().map_err(io::Error::other)?.join("performance");
    let path = PathBuf::from(dir);
    if path.parent() != Some(home.as_path()) || !path.is_dir() {
        return Err(io::Error::other("This is not a measuring session."));
    }
    let file = path.join("REAL_WORLD_SESSION_REPORT.md");
    fs::write(&file, text)?;
    Ok(file.display().to_string())
}

fn run(app: &AppHandle, running: &AtomicBool, started: Instant, mut out: File) {
    let kinds: Arc<Mutex<HashMap<u32, String>>> = Arc::default();
    let traffic: HashMap<ProviderId, Arc<Traffic>> = ProviderId::ALL.into_iter().map(|id| (id, Arc::default())).collect();
    let mut probe = probe::Probe::new();
    let mut round = 0u32;
    while running.load(Ordering::Relaxed) && started.elapsed() < LONGEST {
        let begin = Instant::now();
        // Which process is whose changes rarely, and new pages have to be found.
        if round % 5 == 0 {
            let into = kinds.clone();
            stage::processes(app, move |found| *lock(&into) = found);
            for (id, t) in &traffic {
                stage::listen(app, *id, t.clone());
            }
        }
        if round % 10 == 0 {
            crate::hub::hub(app).weigh(app);
        }
        round += 1;
        let mut processes = probe.sample();
        for p in &mut processes {
            if let Some(kind) = lock(&kinds).get(&p.pid) {
                p.kind = kind.clone();
            }
        }
        let load = |n: &AtomicU64| n.load(Ordering::Relaxed);
        let traffic = traffic.iter().map(|(id, t)| (id.as_str(), [load(&t.bytes), load(&t.requests), load(&t.cached), load(&t.failed)])).filter(|(_, t)| t[1] + t[3] > 0).collect();
        let sample = Sample { t: started.elapsed().as_millis() as u64, processes: &processes, traffic };
        if serde_json::to_writer(&mut out, &sample).is_err() || out.write_all(b"\n").is_err() {
            break;
        }
        std::thread::sleep(PAUSE.saturating_sub(begin.elapsed()));
    }
    running.store(false, Ordering::Relaxed);
    for id in ProviderId::ALL {
        stage::deafen(app, id);
    }
}

/// Every process that this one started, directly or not, and itself first.
#[cfg_attr(not(any(windows, target_os = "linux")), allow(dead_code))]
fn family(root: u32, all: &[(u32, u32)]) -> Vec<u32> {
    let mut found = vec![root];
    let mut at = 0;
    while at < found.len() {
        let parent = found[at];
        found.extend(all.iter().filter(|(pid, p)| *p == parent && *pid != parent).map(|(pid, _)| *pid).filter(|p| !found.contains(p)).collect::<Vec<_>>());
        at += 1;
    }
    found
}

#[cfg(target_os = "linux")]
mod probe {
    use super::{family, Process};
    use std::{collections::HashMap, fs, time::Instant};

    #[derive(Default)]
    pub struct Probe {
        before: HashMap<u32, (Instant, u64, u64)>,
    }

    fn field(text: &str, name: &str) -> Option<u64> {
        text.lines().find_map(|l| l.strip_prefix(name)).and_then(|l| l.split_whitespace().next()).and_then(|n| n.parse().ok())
    }

    impl Probe {
        pub fn new() -> Self {
            Self::default()
        }

        pub fn sample(&mut self) -> Vec<Process> {
            let stat = |pid: u32| fs::read_to_string(format!("/proc/{pid}/stat")).ok().and_then(|t| t.rsplit_once(')').map(|(a, b)| (a.split_once('(').map_or("", |x| x.1).to_owned(), b.split_whitespace().map(str::to_owned).collect::<Vec<_>>())));
            let all: Vec<(u32, u32)> = fs::read_dir("/proc").into_iter().flatten().flatten().filter_map(|e| e.file_name().to_str()?.parse().ok()).filter_map(|pid| Some((pid, stat(pid)?.1.get(1)?.parse().ok()?))).collect();
            let now = Instant::now();
            let mut seen = HashMap::new();
            let list = family(std::process::id(), &all)
                .into_iter()
                .filter_map(|pid| {
                    let (name, s) = stat(pid)?;
                    let ticks = s.get(11)?.parse::<u64>().ok()? + s.get(12)?.parse::<u64>().ok()?;
                    let rollup = fs::read_to_string(format!("/proc/{pid}/smaps_rollup")).unwrap_or_default();
                    let io = fs::read_to_string(format!("/proc/{pid}/io")).ok().and_then(|t| Some(field(&t, "rchar:")? + field(&t, "wchar:")?)).unwrap_or(0);
                    let since = self.before.get(&pid).map(|(t, c, i)| (now.duration_since(*t).as_secs_f64(), ticks.saturating_sub(*c), io.saturating_sub(*i)));
                    seen.insert(pid, (now, ticks, io));
                    let kb = |n: &str| field(&rollup, n).map(|v| v * 1024);
                    Some(Process {
                        pid,
                        kind: if pid == std::process::id() { "TAORUS".into() } else { name },
                        private: kb("Private_Clean:").zip(kb("Private_Dirty:")).map(|(a, b)| a + b),
                        working: kb("Rss:"),
                        committed: kb("Private_Clean:").zip(kb("Private_Dirty:")).zip(kb("SwapPss:")).map(|((a, b), c)| a + b + c),
                        // The kernel counts in hundredths of a second.
                        cpu: since.map(|(s, c, _)| c as f64 / s),
                        io: since.map(|(s, _, i)| i as f64 / s),
                        ..Process::default()
                    })
                })
                .collect();
            self.before = seen;
            list
        }
    }
}

/// Windows' own performance counters, by their English names, which exist in every language.
#[cfg(windows)]
mod probe {
    use super::{family, Process};
    use std::collections::HashMap;
    use windows::{
        core::{HSTRING, PCWSTR},
        Win32::System::Performance::{
            PdhAddEnglishCounterW, PdhCloseQuery, PdhCollectQueryData, PdhGetFormattedCounterArrayW, PdhOpenQueryW, PDH_FMT, PDH_FMT_COUNTERVALUE_ITEM_W, PDH_FMT_DOUBLE, PDH_HCOUNTER, PDH_HQUERY, PDH_MORE_DATA,
        },
    };

    const COUNTERS: [&str; 9] = [
        r"\Process V2(*)\Creating Process ID",
        r"\Process V2(*)\Working Set - Private",
        r"\Process V2(*)\Working Set",
        r"\Process V2(*)\% Processor Time",
        r"\Process V2(*)\IO Data Bytes/sec",
        r"\GPU Engine(*)\Utilization Percentage",
        r"\GPU Process Memory(*)\Dedicated Usage",
        r"\GPU Process Memory(*)\Shared Usage",
        r"\Process V2(*)\Private Bytes",
    ];
    /// Without this flag nothing above 100 percent is told.
    const BEYOND: u32 = 0x8000;

    pub struct Probe {
        query: PDH_HQUERY,
        counters: [Option<PDH_HCOUNTER>; 9],
    }

    impl Probe {
        pub fn new() -> Self {
            let mut query = PDH_HQUERY::default();
            unsafe {
                if PdhOpenQueryW(PCWSTR::null(), 0, &mut query) != 0 {
                    return Self { query: PDH_HQUERY::default(), counters: [None; 9] };
                }
                let counters = COUNTERS.map(|path| {
                    let mut c = PDH_HCOUNTER::default();
                    (PdhAddEnglishCounterW(query, &HSTRING::from(path), 0, &mut c) == 0).then_some(c)
                });
                let _ = PdhCollectQueryData(query);
                Self { query, counters }
            }
        }

        /// One counter, added up per process. The process number is part of every name.
        fn read(&self, at: usize) -> Option<HashMap<u32, (String, f64)>> {
            let counter = self.counters[at]?;
            let format = PDH_FMT(PDH_FMT_DOUBLE.0 | BEYOND);
            let (mut size, mut count) = (0u32, 0u32);
            unsafe {
                if PdhGetFormattedCounterArrayW(counter, format, &mut size, &mut count, None) != PDH_MORE_DATA {
                    return None;
                }
                // Room in units of the item itself, so that it is aligned. New processes may need a little more.
                size += 4096;
                let mut room = vec![PDH_FMT_COUNTERVALUE_ITEM_W::default(); size as usize / size_of::<PDH_FMT_COUNTERVALUE_ITEM_W>() + 1];
                if PdhGetFormattedCounterArrayW(counter, format, &mut size, &mut count, Some(room.as_mut_ptr())) != 0 {
                    return None;
                }
                let mut all: HashMap<u32, (String, f64)> = HashMap::new();
                for i in &room[..count as usize] {
                    // 0 and 1 are the two ways of saying that the value is good.
                    if i.FmtValue.CStatus > 1 {
                        continue;
                    }
                    let name = i.szName.to_string().unwrap_or_default();
                    if let Some((title, pid)) = super::named(&name) {
                        all.entry(pid).or_insert((title, 0.0)).1 += i.FmtValue.Anonymous.doubleValue;
                    }
                }
                Some(all)
            }
        }

        pub fn sample(&mut self) -> Vec<Process> {
            if unsafe { PdhCollectQueryData(self.query) } != 0 {
                return vec![];
            }
            let all: [_; 9] = std::array::from_fn(|n| self.read(n));
            let Some(parents) = &all[0] else { return vec![] };
            let links: Vec<(u32, u32)> = parents.iter().map(|(pid, (_, parent))| (*pid, *parent as u32)).collect();
            let get = |n: usize, pid: u32| all[n].as_ref().and_then(|m| m.get(&pid)).map(|v| v.1);
            let me = std::process::id();
            family(me, &links)
                .into_iter()
                .filter(|pid| *pid == me || parents.get(pid).is_some_and(|(name, _)| name.eq_ignore_ascii_case("msedgewebview2")))
                .map(|pid| Process {
                    pid,
                    kind: if pid == me { "TAORUS".into() } else { "web view".into() },
                    private: get(1, pid).map(|v| v as u64),
                    working: get(2, pid).map(|v| v as u64),
                    committed: get(8, pid).map(|v| v as u64),
                    cpu: get(3, pid),
                    io: get(4, pid),
                    gpu: get(5, pid),
                    gpu_dedicated: get(6, pid).map(|v| v as u64),
                    gpu_shared: get(7, pid).map(|v| v as u64),
                })
                .collect()
        }
    }

    impl Drop for Probe {
        fn drop(&mut self) {
            unsafe { PdhCloseQuery(self.query) };
        }
    }
}

#[cfg(not(any(windows, target_os = "linux")))]
mod probe {
    /// macOS has no counters that a program may read for its web views.
    pub struct Probe;
    impl Probe {
        pub fn new() -> Self {
            Self
        }
        pub fn sample(&mut self) -> Vec<super::Process> {
            vec![]
        }
    }
}

/// "msedgewebview2:1234" and "pid_1234_luid_0x…" both name process 1234.
#[cfg_attr(not(windows), allow(dead_code))]
fn named(name: &str) -> Option<(String, u32)> {
    if let Some(rest) = name.strip_prefix("pid_") {
        return Some((String::new(), rest.split('_').next()?.parse().ok()?));
    }
    let (title, pid) = name.rsplit_once(':')?;
    Some((title.into(), pid.parse().ok()?))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_every_process_that_belongs_to_us() {
        let all = [(1, 0), (10, 1), (11, 10), (12, 11), (20, 1), (21, 20), (10, 10)];
        assert_eq!(family(10, &all), [10, 11, 12]);
        assert_eq!(family(99, &all), [99]);
    }

    #[test]
    fn reads_process_numbers_from_counter_names() {
        assert_eq!(named("msedgewebview2:4711"), Some(("msedgewebview2".into(), 4711)));
        assert_eq!(named("pid_4711_luid_0x00000000_0x0000F2B6_phys_0_eng_0_engtype_3D"), Some((String::new(), 4711)));
        assert_eq!(named("_Total"), None);
        assert_eq!(named("Idle:x"), None);
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn measures_itself() {
        let mut probe = probe::Probe::new();
        probe.sample();
        std::thread::sleep(Duration::from_millis(50));
        let all = probe.sample();
        assert_eq!(all[0].kind, "TAORUS");
        assert!(all[0].private.unwrap() > 100_000 && all[0].cpu.is_some());
    }
}
