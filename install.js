/* ============================================================
   The Knife Codex — install as an app
   Registers the service worker (sw.js) and runs the "Install app"
   buttons: the browser's own install prompt where there is one,
   short instructions where there isn't (iPhone, Firefox…).
   Uses $, $$ and toast from app.js.
   ============================================================ */
(function () {
  'use strict';

  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(navigator.userAgent);
  let prompt = null;

  const setVisible = on => $$('[data-install]').forEach(el => { el.hidden = !on; });

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    prompt = e;
  });
  window.addEventListener('appinstalled', () => {
    setVisible(false);
    toast('✓ Installed. Open Knife Codex from your home screen or app list.');
  });

  function steps() {
    if (isIOS) return ['Tap the Share button in your browser.', 'Choose “Add to Home Screen”.', 'Tap “Add”, then open Knife Codex from your home screen and sign in once.'];
    if (isAndroid) return ['Open the browser menu (⋮).', 'Choose “Install app” or “Add to Home screen”.', 'Open Knife Codex from your home screen.'];
    return ['Open this page in Chrome or Edge.', 'Click the install icon in the address bar, or “Install” in the browser menu.', 'On a Mac with Safari, choose File, then “Add to Dock”.'];
  }

  async function install() {
    if (prompt) {
      const p = prompt;
      prompt = null;               // a prompt can only be used once
      p.prompt();
      await p.userChoice;
      return;
    }
    $('#install-steps').innerHTML = steps().map(s => `<li>${s}</li>`).join('');
    $('#install-back').classList.add('open');
  }

  document.addEventListener('DOMContentLoaded', () => {
    setVisible(!installed);
    $$('.install-btn').forEach(b => b.addEventListener('click', install));
    const back = $('#install-back');
    const close = () => back.classList.remove('open');
    $('#install-close').addEventListener('click', close);
    back.addEventListener('click', e => { if (e.target === back) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', async () => {
      try {
        await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
        const reg = await navigator.serviceWorker.ready;
        const extra = ['knives.json', 'manifest.webmanifest', 'assets/shelf-icon-192.png',
          'assets/anatomy-knife.webp', 'assets/anatomy-blade.webp', 'assets/anatomy-section.webp'];
        const urls = [location.href.split(/[?#]/)[0], ...extra.map(u => new URL(u, location.href).href),
          ...performance.getEntriesByType('resource').map(r => r.name)];
        reg.active.postMessage({ cache: [...new Set(urls)] });
      } catch (e) { console.warn('[install] service worker failed', e); }
    });
  }
})();
