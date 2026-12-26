/* ============================================================
   The Knife Codex — Daily Dojo reminder
   1. A small note inside the app when today's Daily Dojo isn't done.
   2. An optional phone notification, sent by the service worker (sw.js).
      The browser decides when the worker wakes up, about once a day at
      most, and only for an installed app that is used regularly.
   Uses $, state, todayKey, currentStreak and friends from app.js.
   ============================================================ */
(function () {
  'use strict';

  const SKIP_KEY = 'knife-codex-nudge-skip';    // date the note was closed
  const ON_KEY = 'knife-codex-remind';          // '1' when notifications are on
  const STORE = 'kc-reminder';                  // small cache shared with sw.js
  const TAG = 'daily-dojo';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage may be unavailable */ } };

  const signedIn = () => !!state.user || state.deviceOnly;
  const doneToday = () => state.daily.done && state.daily.date === todayKey();
  const supported = 'serviceWorker' in navigator && 'Notification' in window
    && 'ServiceWorkerRegistration' in window && 'periodicSync' in ServiceWorkerRegistration.prototype;
  const isOn = () => supported && get(ON_KEY) === '1' && Notification.permission === 'granted';

  /* ---------- The note inside the app ---------- */
  // Wait until the cloud copy is in: the Dojo may be done on another device.
  const settled = () => state.deviceOnly || (state.user && (state.sync !== 'saving' || !navigator.onLine));
  function showNote() {
    const want = signedIn() && !doneToday() && !state.quizActive && state.view !== 'dojo'
      && state.quiz && state.quiz.length > 0 && get(SKIP_KEY) !== todayKey();
    const box = $('#nudge');
    if (!want) { box.hidden = true; return; }
    if (!box.hidden || !settled()) return;
    const streak = currentStreak();
    $('#nudge-text').textContent = streak
      ? `Five quick questions keep your ${streak}-day streak.` : 'Five quick questions.';
    box.hidden = false;
  }
  function openDaily() {
    $('#nudge').hidden = true;
    openTab('daily-section');
  }

  /* ---------- Phone notification ---------- */
  async function share() {
    if (!supported) return;
    const url = new URL('__reminder', location.href).href;
    try {
      const cache = await caches.open(STORE);
      const old = await cache.match(url);
      const prev = old ? await old.json() : {};
      const next = { ...prev, on: isOn() && signedIn(), done: state.daily.done ? state.daily.date : '', streak: currentStreak() };
      if (JSON.stringify(prev) !== JSON.stringify(next)) await cache.put(url, new Response(JSON.stringify(next)));
      if (doneToday()) {
        const reg = await navigator.serviceWorker.getRegistration();
        for (const n of reg ? await reg.getNotifications({ tag: TAG }) : []) n.close();
      }
    } catch (e) { /* the in-app note still works */ }
  }

  function renderReminder() {
    const box = $('#remind');
    if (!box) return;
    box.hidden = !supported;
    if (!supported) return;
    $('#remind-switch').setAttribute('aria-checked', String(isOn()));
    $('#remind-note').textContent = Notification.permission === 'denied'
      ? 'Notifications are blocked. Allow them for this app in your phone or browser settings.'
      : 'A notification if you haven’t played yet. Your phone picks the time, between 9 and 22.';
  }
  window.renderReminder = renderReminder;

  async function register() {
    const reg = await navigator.serviceWorker.ready;
    await reg.periodicSync.register(TAG, { minInterval: 12 * 60 * 60 * 1000 });
  }

  async function toggle() {
    if (isOn()) {
      set(ON_KEY, '0');
      try { await (await navigator.serviceWorker.ready).periodicSync.unregister(TAG); } catch (e) { /* already gone */ }
      toast('Daily reminder off');
    } else if (await Notification.requestPermission() === 'granted') {
      try {
        await register();
        set(ON_KEY, '1');
        toast('✓ Daily reminder on');
      } catch (e) {
        toast('Install the app and open it from your home screen first, then turn this on.');
      }
    }
    renderReminder();
    share();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#nudge-start').addEventListener('click', openDaily);
    $('#nudge-x').addEventListener('click', () => { set(SKIP_KEY, todayKey()); showNote(); });
    $('#remind-switch').addEventListener('click', toggle);
    renderReminder();
    if (isOn()) register().catch(() => {});

    // Opened from the notification.
    const fromNotice = () => {
      if (location.hash !== '#daily') return;
      history.replaceState(null, '', location.pathname + location.search);
      openDaily();
    };
    fromNotice();
    window.addEventListener('hashchange', fromNotice);
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
      if (e.data === 'open-daily') openDaily();
    });

    let timer = null;
    document.addEventListener('codex:saved', () => { clearTimeout(timer); timer = setTimeout(share, 400); });
    setInterval(showNote, 1500);
  });
})();
