/* ============================================================
   The Knife Codex — refresh button & version history
   Compares the build this page was loaded from (stamped into
   index.html on deploy) with version.json on the server.
   To log a release, add an entry at the top of "history" in
   version.json. New builds are detected on every deploy, even
   without a new entry.
   Uses $, escapeHtml, toast, confirmDialog, state, saveProgress
   and flushCloud from app.js.
   ============================================================ */
(function () {
  'use strict';

  const meta = name => document.querySelector(`meta[name="${name}"]`)?.content || '';
  const running = { build: meta('app-build'), builtAt: meta('app-built-at'), version: meta('app-version') };
  const isDev = running.build === 'dev';
  const AUTO_CHECK_MS = 15 * 60 * 1000;
  const FLAG = 'yjk-updated-from';

  let latest = null;      // last version.json received
  let status = 'idle';    // idle | checking | current | available | error
  let lastCheck = 0;

  const hasUpdate = info =>
    !isDev && !!info.build && info.build !== running.build && (info.builtAt || '') > running.builtAt;

  async function check() {
    if (status === 'checking') return;
    status = 'checking';
    render();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const info = await res.json();
      if (!Array.isArray(info.history)) throw new Error('version.json has no history');
      latest = info;
      lastCheck = Date.now();
      status = hasUpdate(info) ? 'available' : 'current';
    } catch (e) {
      console.warn('[update] check failed', e);
      status = 'error';
    } finally {
      clearTimeout(timer);
    }
    render();
  }

  function formatDate(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function render() {
    const btn = $('#hud-refresh');
    btn.classList.toggle('is-checking', status === 'checking');
    btn.classList.toggle('has-update', status === 'available');
    btn.setAttribute('aria-label', status === 'available'
      ? 'New version available' : 'Check for the newest version');

    const history = latest ? latest.history : [];
    const newest = history[0] ? history[0].version : '';
    const current = isDev ? newest : running.version;
    $('#foot-version').textContent = current ? `Version ${current} · History` : 'Version history';

    const text = {
      idle: ['', ''],
      checking: ['Checking for the newest version…', ''],
      current: ['You have the newest version', current ? `Version ${current}` : ''],
      available: ['A new version is ready', newest !== current
        ? `Version ${current} → ${newest}` : 'Small improvements to your current version'],
      error: ['Could not check for updates', 'Check your connection and try again.']
    }[status];
    $('#update-status').textContent = text[0];
    $('#update-detail').textContent = text[1];

    const action = $('#update-action');
    action.disabled = status === 'checking';
    action.textContent = status === 'available' ? 'Update now' : 'Check again';
    action.classList.toggle('ghost', status !== 'available');

    const currentIndex = history.findIndex(h => h.version === current);
    $('#update-history').innerHTML = history.map((h, i) => {
      const tag = i === currentIndex ? '<span class="ver-tag">Your version</span>'
        : (currentIndex > i ? '<span class="ver-tag is-new">New</span>' : '');
      return `
        <li class="ver">
          <div class="ver-head"><b>${escapeHtml(h.version)}</b>${tag}<time datetime="${escapeHtml(h.date)}">${formatDate(h.date)}</time></div>
          <div class="ver-title">${escapeHtml(h.title)}</div>
          <ul>${h.changes.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
        </li>`;
    }).join('');
  }

  function open() {
    $('#update-back').classList.add('open');
    check();
  }
  function close() { $('#update-back').classList.remove('open'); }

  async function applyUpdate() {
    if (state.quizActive) {
      const ok = await confirmDialog({
        emoji: '🥢',
        title: 'Leave this Dojo round?',
        message: 'Updating reloads the app and ends the round you are in. XP you have earned is kept.',
        confirmText: 'Update now',
        cancelText: 'Finish round first'
      });
      if (!ok) return;
    }
    const action = $('#update-action');
    action.disabled = true;
    action.textContent = 'Updating…';
    // Save first, but never let a slow connection block the update: progress is
    // already stored on this device and syncs again after the reload.
    saveProgress();
    await Promise.race([flushCloud(), new Promise(r => setTimeout(r, 3000))]);
    try { sessionStorage.setItem(FLAG, running.build); } catch (e) { /* unavailable */ }
    // Replace the browser's stored copy of the page, then load it.
    try { await fetch(location.pathname, { cache: 'reload' }); } catch (e) { /* reload anyway */ }
    location.reload();
  }

  function announceUpdate() {
    let from = null;
    try { from = sessionStorage.getItem(FLAG); sessionStorage.removeItem(FLAG); } catch (e) { /* unavailable */ }
    if (!from) return;
    toast(from === running.build
      ? 'The new version is still on its way. Try again in a few minutes.'
      : `✓ Updated to version ${running.version}`);
  }

  function autoCheck() {
    if (isDev || document.hidden || status === 'available' || Date.now() - lastCheck < AUTO_CHECK_MS) return;
    check();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#hud-refresh').addEventListener('click', open);
    $('#foot-version').addEventListener('click', open);
    $('#update-close').addEventListener('click', close);
    $('#update-back').addEventListener('click', e => { if (e.target.id === 'update-back') close(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !$('#confirm-back').classList.contains('open')) close();
    });
    $('#update-action').addEventListener('click', () => (status === 'available' ? applyUpdate() : check()));
    document.addEventListener('visibilitychange', autoCheck);
    render();
    announceUpdate();
    setTimeout(autoCheck, 3000);
  });
})();
