//! Connects the core session to windows: sends requests to the hidden pages,
//! matches their answers, and tells the interface what changed.

use crate::{
    players,
    stage::{self, Spot},
    storage,
};
use std::{
    collections::HashMap,
    sync::{
        atomic::{AtomicU32, Ordering},
        Mutex, MutexGuard,
    },
    time::{Duration, Instant},
};
use taorus_core::*;
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::oneshot;

/// Longer than any wait inside a bridge, so its own message arrives first.
const REPLY_LIMIT: Duration = Duration::from_secs(35);
const MAIN: &str = "main";
/// How long the service in use must be silent and unasked before its page saves memory.
const CALM_MS: u64 = 60_000;

type Answer = Result<Reply, ProviderError>;

pub struct Hub {
    session: Mutex<Session>,
    waiting: Mutex<HashMap<u32, (ProviderId, oneshot::Sender<Answer>)>>,
    next_id: AtomicU32,
    started: Instant,
    saved: Mutex<Settings>,
    /// Whose picture is in our window, and how tall it was asked to be.
    staged: Mutex<Option<(ProviderId, f64)>>,
    /// When the service in use was last asked for something or played, and whether its page saves memory since.
    calm: Mutex<(u64, Option<ProviderId>)>,
}

fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

impl Hub {
    pub fn new(settings: Settings) -> Self {
        Self {
            saved: Mutex::new(settings.clone()),
            session: Mutex::new(Session::new(settings, std::env::var("TAORUS_TRY").ok().and_then(|n| ProviderId::parse(&n)))),
            waiting: Mutex::default(),
            staged: Mutex::default(),
            calm: Mutex::default(),
            next_id: AtomicU32::new(1),
            started: Instant::now(),
        }
    }

    fn now(&self) -> u64 {
        self.started.elapsed().as_millis() as u64
    }

    pub fn view(&self) -> AppState {
        lock(&self.session).view()
    }

    fn announce(&self, app: &AppHandle) {
        let _ = app.emit_to(MAIN, "state", self.view());
    }

    /// Opens the hidden page of a provider if it is not open yet.
    pub fn open(&self, app: &AppHandle, id: ProviderId) -> tauri::Result<()> {
        if !lock(&self.session).offers(id) {
            return Err(tauri::Error::WindowNotFound);
        }
        if players::window(app, id).is_none() {
            lock(&self.session).opening(id, self.now());
            players::create(app, id)?;
        } else if lock(&self.session).connection(id) == Connection::Asleep {
            lock(&self.session).opening(id, self.now());
            stage::wake(app, id);
            // It only reports now and then, and somebody is waiting.
            if let Some(w) = players::window(app, id) {
                players::greet(&w);
            }
        }
        Ok(())
    }

    /// A page was closed. Chosen again in that very moment, it is opened anew.
    pub fn gone(&self, app: &AppHandle, id: ProviderId) {
        let wanted = { let s = lock(&self.session); s.active() == id && s.connection(id) == Connection::Closed };
        if wanted && self.open(app, id).is_ok() {
            self.announce(app);
        }
    }

    pub fn reload(&self, app: &AppHandle, id: ProviderId) -> tauri::Result<()> {
        self.put_away(app);
        if let Some(w) = players::window(app, id) {
            lock(&self.session).opening(id, self.now());
            w.navigate(players::home(id))?;
        } else {
            self.open(app, id)?;
        }
        self.announce(app);
        Ok(())
    }

    pub fn select(&self, app: &AppHandle, id: ProviderId) -> tauri::Result<()> {
        if !lock(&self.session).offers(id) {
            return Err(tauri::Error::WindowNotFound);
        }
        self.stir(app);
        self.put_away(app);
        let before = lock(&self.session).active();
        let pause = lock(&self.session).activate(id, self.now());
        // For a moment two services are loaded at once. The one that is left gives back what it can right away.
        if before != id {
            stage::ease(app, before, true);
            stage::ease(app, id, false);
        }
        if let Some(old) = pause {
            self.post(app, old, 0, &Request::Pause);
        }
        self.prune(app);
        self.open(app, id)?;
        self.persist(app);
        self.announce(app);
        Ok(())
    }

    /// Changes some settings. The interface names only those, so a volume it has not heard of yet is safe.
    pub fn change_settings(&self, app: &AppHandle, by: serde_json::Value) -> Result<(), String> {
        let mut session = lock(&self.session);
        let mut settings = session.settings().changed(by)?;
        // Changing provider has side effects, so it only happens through `select`.
        settings.provider = session.active();
        session.set_settings(settings);
        drop(session);
        self.persist(app);
        self.announce(app);
        Ok(())
    }

    fn post(&self, app: &AppHandle, id: ProviderId, call: u32, request: &Request) -> bool {
        let Ok(json) = serde_json::to_string(request) else { return false };
        players::window(app, id)
            .is_some_and(|w| w.eval(format!("window.__taorus && window.__taorus({call}, {json})")).is_ok())
    }

    pub async fn request(&self, app: &AppHandle, id: ProviderId, request: Request) -> Answer {
        lock(&self.session).check(id, &request)?;
        if let Request::SetVolume { volume } = request {
            let mut session = lock(&self.session);
            let settings = Settings { volume, ..session.settings().clone() };
            session.set_settings(settings);
        }
        // TIDAL remembers its own quality. YouTube Music and Deezer forget what was chosen here on every load.
        if let (Request::SetQuality { value }, ProviderId::YoutubeMusic | ProviderId::Deezer) = (&request, id) {
            let mut session = lock(&self.session);
            let mut settings = session.settings().clone();
            settings.quality.insert(id, value.clone());
            session.set_settings(settings);
        }
        self.ask(app, id, request).await
    }

    async fn ask(&self, app: &AppHandle, id: ProviderId, request: Request) -> Answer {
        self.stir(app);
        let call = self.next_id.fetch_add(1, Ordering::Relaxed).max(1);
        let (tx, rx) = oneshot::channel();
        lock(&self.waiting).insert(call, (id, tx));
        let failed = || ProviderError::new(ErrorKind::NotReady, "The official page is not open.");
        if !self.post(app, id, call, &request) {
            lock(&self.waiting).remove(&call);
            return Err(failed());
        }
        let answer = tokio::time::timeout(REPLY_LIMIT, rx).await;
        lock(&self.waiting).remove(&call);
        match answer {
            Ok(Ok(answer)) => answer,
            Ok(Err(_)) => Err(failed()),
            Err(_) => Err(ProviderError::new(ErrorKind::Timeout, "The official page did not answer in time.")),
        }
    }

    /// The page first hides everything but its picture. Only then is it moved,
    /// so nobody sees the page itself flash by.
    pub async fn place_video(&self, app: &AppHandle, spot: Option<Spot>) -> Result<(), ProviderError> {
        let Some(spot) = spot else {
            self.put_away(app);
            return Ok(());
        };
        let id = lock(&self.session).active();
        let stage = Request::Stage { on: true, height: spot.full_height };
        lock(&self.session).check(id, &stage)?;
        let before = *lock(&self.staged);
        if before.map(|(who, _)| who) != Some(id) {
            self.ask(app, id, stage).await?;
        } else if before != Some((id, spot.full_height)) {
            self.post(app, id, 0, &stage);
        }
        // The listener may have changed service while the page was getting ready.
        if lock(&self.session).active() != id {
            return Ok(());
        }
        *lock(&self.staged) = Some((id, spot.full_height));
        stage::show(app, id, spot);
        Ok(())
    }

    pub fn put_away(&self, app: &AppHandle) {
        if let Some((id, _)) = lock(&self.staged).take() {
            stage::hide(app, id);
            self.post(app, id, 0, &Request::Stage { on: false, height: 0.0 });
        }
    }

    pub fn receive(&self, app: &AppHandle, id: ProviderId, message: BridgeMessage) {
        let (change, woke, active, volume, quality) = {
            let mut session = lock(&self.session);
            let (change, woke) = session.apply(id, message, self.now());
            (change, woke, session.active() == id, session.settings().volume, session.settings().quality.get(&id).cloned())
        };
        if woke {
            self.post(app, id, 0, &Request::SetVolume { volume });
            if let Some(value) = quality {
                self.post(app, id, 0, &Request::SetQuality { value });
            }
            if let Some(w) = players::window(app, id) {
                players::seen(&w, w.is_visible().unwrap_or(true));
            }
            self.announce(app);
        }
        match change {
            Change::None => {}
            Change::State => self.announce(app),
            Change::Playback if active => {
                let _ = app.emit_to(MAIN, "playback", lock(&self.session).playback().clone());
            }
            Change::Queue if active => {
                let _ = app.emit_to(MAIN, "queue", lock(&self.session).queue().clone());
            }
            Change::Gesture(gesture) if active => {
                let _ = app.emit_to(MAIN, "gesture", gesture);
            }
            Change::Playback | Change::Queue | Change::Gesture(_) => {}
            Change::Weight(weight) => app.state::<crate::measure::Meter>().weight(id, &weight),
            Change::Reply(call, answer) => {
                let mut waiting = lock(&self.waiting);
                // A page may only answer questions that were put to it.
                if waiting.get(&call).is_some_and(|(asked, _)| *asked == id) {
                    if let Some((_, tx)) = waiting.remove(&call) {
                        let _ = tx.send(answer);
                    }
                }
            }
        }
    }

    pub fn tick(&self, app: &AppHandle) {
        if lock(&self.session).tick(self.now()) {
            self.announce(app);
        }
        self.settle(app);
        // Dragging the volume changes settings many times a second, so those
        // changes reach the disk here instead of one by one.
        self.persist(app);
    }

    /// Asks every page that is awake how much it holds. The answers go to the measuring session.
    pub fn weigh(&self, app: &AppHandle) {
        for id in ProviderId::ALL {
            if lock(&self.session).connection(id) == Connection::Ready {
                if let Some(w) = players::window(app, id) {
                    let _ = w.eval("window.__taorusWeigh && window.__taorusWeigh()");
                }
            }
        }
    }

    /// Somebody uses it, so its page may take what it needs again.
    fn stir(&self, app: &AppHandle) {
        let eased = std::mem::replace(&mut *lock(&self.calm), (self.now(), None)).1;
        if let Some(id) = eased {
            stage::ease(app, id, false);
        }
    }

    /// Somebody waits for its answer, or looks at it.
    fn busy(&self, app: &AppHandle, id: ProviderId) -> bool {
        lock(&self.waiting).values().any(|(who, _)| *who == id) || players::window(app, id).is_none_or(|w| w.is_visible().unwrap_or(true))
    }

    /// Closes pages that nobody needs any more.
    fn prune(&self, app: &AppHandle) {
        let forgotten = lock(&self.session).forgotten(self.now());
        for id in forgotten {
            if !self.busy(app, id) && lock(&self.session).close(id) {
                stage::close(app, id);
                self.announce(app);
            }
        }
    }

    /// Services that are not in use go to sleep, where the system can do that.
    fn settle(&self, app: &AppHandle) {
        let (active, silent) = { let s = lock(&self.session); (s.active(), s.silent()) };
        if !silent {
            self.stir(app);
        } else {
            let mut calm = lock(&self.calm);
            if calm.1.is_none() && self.now().saturating_sub(calm.0) > CALM_MS {
                calm.1 = Some(active);
                stage::ease(app, active, true);
            }
        }
        self.prune(app);
        let idle = lock(&self.session).idle(self.now());
        for id in idle {
            if self.busy(app, id) {
                continue;
            }
            // Asked again only after a while, whether it works or not.
            lock(&self.session).idled(id, self.now());
            let app = app.clone();
            stage::sleep(&app.clone(), id, move |worked| {
                let hub = hub(&app);
                // Chosen again while it was falling asleep.
                let stay = !worked || !lock(&hub.session).asleep(id);
                if stay { stage::wake(&app, id) } else { hub.announce(&app) }
            });
        }
    }

    /// Writes settings to disk if they changed since the last write.
    pub fn persist(&self, app: &AppHandle) {
        let now = lock(&self.session).settings().clone();
        let mut saved = lock(&self.saved);
        if *saved != now {
            storage::save_settings(app, &now);
            *saved = now;
        }
    }
}

pub fn hub(app: &AppHandle) -> tauri::State<'_, Hub> {
    app.state::<Hub>()
}
