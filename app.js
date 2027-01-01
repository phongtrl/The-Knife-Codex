/* ============================================================
   Your Japanese Knife — game logic
   Loads knives.json, renders the codex, compare table, and
   the Dojo quiz. Tracks collection + XP in localStorage.
   ============================================================ */

const RARITY_LABEL = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic'
};

/* Whetstone grit tiers. In the quiz we show only the tier NAME so the numeric
   range never gives the answer away; the full ranges live in the whetstone
   compare table and its detail modal. */
const GRIT_LABEL = {
  'Coarse #120–#400': 'Coarse',
  'Medium #800–#2000': 'Medium',
  'Fine #3000–#5000': 'Fine',
  'Very Fine #6000–#8000': 'Very Fine',
  'Ultra Fine #10000+': 'Ultra Fine'
};

const RANKS = [
  { min: 0,    name: 'Apprentice',     emoji: '🌱' },
  { min: 100,  name: 'Prep Cook',      emoji: '🥢' },
  { min: 220,  name: 'Line Cook',      emoji: '🍳' },
  { min: 360,  name: 'Chef de Partie', emoji: '🍥' },
  { min: 520,  name: 'Sous Chef',      emoji: '🔪' },
  { min: 700,  name: 'Head Chef',      emoji: '👨‍🍳' },
  { min: 900,  name: 'Executive Chef', emoji: '🎌' },
  { min: 1150, name: 'Itamae',         emoji: '🍣' },
  { min: 1450, name: 'Shokunin',       emoji: '🏮' },
  { min: 1800, name: 'Knife Master',   emoji: '🏯' }
];

/* Higher-rarity blades stay hidden as silhouettes in the Codex until the user
   inspects them for the first time. */
const SPECIALIST_RARITIES = new Set(['rare', 'epic']);

/* Extended reference data (steels, anatomy, matrix, achievements, wizard,
   fix-it processes, steel quiz). Loaded from codex-data.js. */
const CD = window.CODEX_DATA || {};

/* Progress is stored per identity so two accounts on the same browser never
   share a save. storeKey() returns a key scoped to the signed-in user's
   Supabase id, or a separate guest bucket when signed out. */
const STORE_BASE = 'yjk-progress-v1';
function storeKey() {
  return state.user ? `${STORE_BASE}:u:${state.user.id}` : `${STORE_BASE}:guest`;
}

// How many questions are drawn (at random) from the pool each round.
const QUIZ_LENGTH = 12;
// The Daily Dojo is always exactly this many questions.
const DAILY_LENGTH = 5;
// XP bonus for finishing all five Daily Dojo questions.
const DAILY_BONUS = 25;

const state = {
  knives: [],
  quiz: [],          // full question pool
  round: [],         // the randomized subset for the current run
  byId: {},
  stones: [],        // whetstone grit tiers
  stoneById: {},
  steels: [],        // Steel Codex entries
  steelById: {},
  filter: 'all',
  view: 'home',      // active top-level view
  search: '',        // Codex grid search query
  librarySearch: '', // Greater Codex archive search query
  steelSearch: '',   // Steel Codex search query
  libraryRegion: 'all', // Greater Codex: all | japanese | western
  steelRegion: 'all',   // Steel Codex: all | japanese | western
  collected: new Set(),
  readStones: new Set(),   // whetstone tiers whose detail was opened
  readLibrary: new Set(),  // Greater Codex families that were expanded
  steelsRead: new Set(),   // steels whose detail was opened
  libDiscovered: new Set(),// Greater Codex knives discovered (non-featured ids)
  libById: {},             // id -> Greater Codex knife entry
  recent: null,            // { emoji, name } of the most recently discovered knife
  roll: {},                // My Knife Roll: id -> { owned, length, steel, ... }
  achievements: new Set(), // unlocked achievement ids
  xp: 0,
  seenQuiz: new Set(),   // scenarios already shown in the Dojo
  quizIndex: 0,
  quizScore: 0,
  quizActive: false,
  quizIsDaily: false,    // whether the current run is the Daily Dojo
  dojoMode: 'all',   // Dojo training focus: all | knife | steel | sharpening | care
  curStreak: 0,      // consecutive correct answers in the current run
  // Lifetime Dojo statistics (persisted).
  dojo: { rounds: 0, answered: 0, correct: 0, best: 0, perfect: 0, bestStreak: 0 },
  // Daily Dojo tracking (persisted). history = date keys of completed days.
  daily: { date: '', done: false, score: 0, streak: 0, lastDate: '', history: [] },
  game: null,        // the Knife Journey save (see game.js)
  modalId: null,     // id of the knife currently shown in the detail modal
  modalKind: null,   // 'knife' | 'stone' | 'steel'
  // ---- Cloud / account (Supabase) ----
  user: null,          // signed-in Supabase user, or null
  cloudReady: false,   // true once this user's cloud save was read (safe to overwrite)
  cloudAt: 0,          // when the cloud save we last read or wrote was made
  cloudSeen: 0,        // when we last looked at it
  cloudForce: false,   // true after a reset: overwrite the cloud save, don't merge it
  sync: 'saving',      // 'saving' | 'synced' | 'failed'
  deviceOnly: false,   // visitor chose to continue without cloud sign-in
  displayName: '',     // public leaderboard handle
  leaderboard: [],     // cached leaderboard rows
  chefResults: []      // cached chef-search results
};

/* Local calendar date as YYYY-MM-DD (used to seed and gate the Daily Dojo). */
function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}
/* The live Daily Dojo streak: broken (0) unless the last completed day was
   today or yesterday. Reconciles the stored value so it stays consistent. */
function currentStreak() {
  const last = state.daily.lastDate;
  const alive = last === todayKey() || last === yesterdayKey();
  if (!alive && (state.daily.streak || 0) !== 0) state.daily.streak = 0;
  return alive ? (state.daily.streak || 0) : 0;
}

/* ---------- Persistence ---------- */
/* The full save payload as a plain object — used for both localStorage and the
   Supabase cloud copy. */
function progressPayload() {
  return {
    xp: state.xp,
    collected: [...state.collected],
    readStones: [...state.readStones],
    readLibrary: [...state.readLibrary],
    steelsRead: [...state.steelsRead],
    libDiscovered: [...state.libDiscovered],
    recent: state.recent,
    roll: state.roll,
    achievements: [...state.achievements],
    seenQuiz: [...state.seenQuiz],
    dojo: state.dojo,
    daily: state.daily,
    dojoMode: state.dojoMode,
    game: state.game
  };
}

/* Load a payload object into state (replacing current progress). */
function applyPayload(data) {
  if (!data) return;
  state.xp = data.xp || 0;
  state.collected = new Set(data.collected || []);
  state.readStones = new Set(data.readStones || []);
  state.readLibrary = new Set(data.readLibrary || []);
  state.steelsRead = new Set(data.steelsRead || []);
  state.libDiscovered = new Set(data.libDiscovered || []);
  state.recent = data.recent || null;
  state.roll = normalizeRoll(data.roll);
  state.achievements = new Set(data.achievements || []);
  state.seenQuiz = new Set(data.seenQuiz || []);
  if (data.dojo) state.dojo = { ...state.dojo, ...data.dojo };
  if (data.daily) state.daily = { ...state.daily, ...data.daily };
  if (data.dojoMode) state.dojoMode = data.dojoMode;
  state.game = data.game || null;
}

function normalizeRoll(roll) {
  roll = roll || {};
  // Migrate legacy single-record ownership -> an array of records so a knife
  // can be owned more than once.
  Object.keys(roll).forEach(id => {
    const r = roll[id];
    if (Array.isArray(r)) return;
    if (r && r.owned) {
      const { owned, ...rest } = r;
      roll[id] = [rest];
    } else {
      delete roll[id];
    }
  });
  return roll;
}

/* Drop saved ids that no longer exist in the data, so counts stay right. */
function pruneProgress() {
  if (!DOJO_MODES.some(m => m.id === state.dojoMode)) state.dojoMode = 'all';
  state.collected = new Set([...state.collected].filter(id => state.byId[id]));
  state.libDiscovered = new Set([...state.libDiscovered].filter(id => state.libById[id]));
  state.steelsRead = new Set([...state.steelsRead].filter(id => state.steelById[id]));
  Object.keys(state.roll).forEach(id => { if (!state.byId[id]) delete state.roll[id]; });
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(storeKey());
    if (!raw) return;
    applyPayload(JSON.parse(raw));
  } catch (e) { /* ignore corrupt store */ }
}
function saveProgress() {
  try {
    localStorage.setItem(storeKey(), JSON.stringify(progressPayload()));
  } catch (e) { /* storage may be unavailable */ }
  scheduleCloudSync();
  document.dispatchEvent(new Event('codex:saved'));   // reminder.js keeps up
}

/* ---------- Cloud sync (Supabase) ---------- */
let cloudTimer = null;

/* Queue a debounced push of the current progress to the cloud. */
function scheduleCloudSync() {
  if (!state.user || !window.SB || !window.SB.ready) return;
  clearTimeout(cloudTimer);
  setSync('saving');
  cloudTimer = setTimeout(pushCloud, 1200);
}

/* Push right away instead of waiting for the debounce. */
function flushCloud() {
  clearTimeout(cloudTimer);
  return pushCloud();
}

const SYNC_LABEL = { saving: 'Saving…', synced: 'Synced', failed: 'Not synced, saved on this device' };
function setSync(status) {
  state.sync = status;
  const el = $('#acct-sync');
  if (el) { el.textContent = SYNC_LABEL[status]; el.dataset.sync = status; }
}

/* Read this user's cloud save and merge it in. Throws if it can't be read. */
async function pullCloud(uid) {
  const remote = await window.SB.fetchProgress(uid);
  if (!state.user || state.user.id !== uid) return false;   // account changed meanwhile
  mergeRemote(remote.data);
  pruneProgress();
  state.cloudReady = true;
  state.cloudAt = remote.at;
  state.cloudSeen = Date.now();
  return true;
}

/* Push the current progress + public leaderboard stats to Supabase. */
async function pushCloud() {
  if (!state.user || !window.SB || !window.SB.ready) return false;
  const uid = state.user.id;
  try {
    // Never overwrite a cloud save we haven't read: neither at the start, nor
    // when another device saved since. When the app is being closed there is
    // no time to look again, so a recent look is enough.
    if (!state.cloudReady) {
      if (!await pullCloud(uid)) return false;
      localStorage.setItem(storeKey(), JSON.stringify(progressPayload()));
      refreshProgressViews();
    } else if (!state.cloudForce && !(document.hidden && Date.now() - state.cloudSeen < 60000)) {
      if (!await takeNewer(uid)) return false;
    }
    const at = Date.now();
    const saved = await window.SB.saveProgress(uid, progressPayload(), at);
    if (saved.error) throw saved.error;
    if (!state.user || state.user.id !== uid) return false;
    state.cloudAt = at; state.cloudSeen = Date.now(); state.cloudForce = false;
    const profile = await window.SB.upsertProfile(uid, {
      display_name: state.displayName || null,
      xp: state.xp,
      knives_found: discoveredKnives(),
      knives_owned: ownedKnives()
    });
    if (profile.error) throw profile.error;
    if (state.user && state.user.id === uid) setSync('synced');
    return true;
  } catch (e) {
    console.warn('[SB] cloud push failed', e);
    if (state.user && state.user.id === uid) setSync('failed');
    return false;
  }
}

/* If another device has saved since we last looked, merge that save in and show
   it. Returns false when the account changed meanwhile. */
async function takeNewer(uid) {
  const at = await window.SB.progressStamp(uid);
  if (!state.user || state.user.id !== uid) return false;
  state.cloudSeen = Date.now();
  if (at === state.cloudAt) return true;
  const before = JSON.stringify(progressPayload()), game = state.game;
  if (!await pullCloud(uid)) return false;
  const after = JSON.stringify(progressPayload());
  if (after === before) return true;
  localStorage.setItem(storeKey(), after);
  refreshProgressViews();
  if (state.game !== game && state.view === 'game') toast('Continuing from your other device.');
  return true;
}

/* Keep up with your other devices: look when you come back to the app, when
   you open the game, and now and then while the app is on screen. */
let looking = false;
async function checkCloud() {
  if (looking || document.hidden || !navigator.onLine || !state.user || !state.cloudReady || Date.now() - state.cloudSeen < 2000) return;
  if (state.sync !== 'synced') { if (state.sync === 'failed') flushCloud(); return; }
  looking = true;
  try { await takeNewer(state.user.id); }
  catch (e) { /* try again next time */ }
  looking = false;
}
function watchCloud() {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkCloud();
    else if (state.user && state.sync === 'saving') flushCloud();     // don't wait: the phone may sleep
  });
  window.addEventListener('focus', checkCloud);
  document.addEventListener('codex:view', () => { if (state.view === 'game') checkCloud(); });
  setInterval(checkCloud, 30000);
}

/* Merge a remote payload into the current (local) state without losing local
   progress: sets union, numeric stats take the max, roll fills gaps only. */
function mergeRemote(remote) {
  if (!remote) return;
  state.xp = Math.max(state.xp || 0, remote.xp || 0);
  const addAll = (set, arr) => (arr || []).forEach(v => set.add(v));
  addAll(state.collected, remote.collected);
  addAll(state.readStones, remote.readStones);
  addAll(state.readLibrary, remote.readLibrary);
  addAll(state.steelsRead, remote.steelsRead);
  addAll(state.libDiscovered, remote.libDiscovered);
  addAll(state.achievements, remote.achievements);
  addAll(state.seenQuiz, remote.seenQuiz);
  if (remote.recent && !state.recent) state.recent = remote.recent;
  if (remote.roll) {
    const roll = normalizeRoll(remote.roll);
    Object.keys(roll).forEach(id => {
      if (!state.roll[id]) state.roll[id] = roll[id];
    });
  }
  if (remote.dojo) {
    Object.keys(state.dojo).forEach(k => {
      state.dojo[k] = Math.max(state.dojo[k] || 0, remote.dojo[k] || 0);
    });
  }
  if (remote.daily) {
    const mergedHistory = [...new Set([...(state.daily.history || []), ...(remote.daily.history || [])])].sort();
    if ((remote.daily.date || '') > (state.daily.date || '')) {
      state.daily = { ...state.daily, ...remote.daily };
    } else {
      state.daily.streak = Math.max(state.daily.streak || 0, remote.daily.streak || 0);
    }
    state.daily.history = mergedHistory;
  }
  state.game = newerGame(state.game, remote.game);
}

/* Two saves of the Knife Journey can't be mixed. Keep the journey that was
   started last, and for the same journey the one where more was done. Time is
   no guide: a game left open on a PC would look newer than it is. */
function newerGame(a, b) {
  if (!a || !b) return a || b || null;
  if ((a.born || 0) !== (b.born || 0)) return (a.born || 0) > (b.born || 0) ? a : b;
  const done = g => (g.saves || 0) + (g.stats?.steps || 0);
  return done(b) > done(a) ? b : a;
}

/* ---------- Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* Escape user-supplied text before placing it in innerHTML. */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* Flatten a knife's searchable fields into one lowercase string. */
function knifeSearchText(k) {
  return [
    k.name, k.kanji, k.translation, k.role, k.purpose, k.edge, k.profile,
    ...(k.bestFor || []), ...(k.avoid || []), ...(k.techniques || []), ...(k.steels || [])
  ].join(' ').toLowerCase();
}

/* Care-topic keywords used to split the non-knife questions between the
   Sharpening and Care focuses. */
const CARE_RE = /wash|dishwasher|\bstore\b|storage|saya|cutting surface|cutting board|\bboard\b|patina|rust|\boil\b|camellia|tsubaki|drawer|magnetic|granite|glass, stone|dry it|hand wash/i;

/* Classify a Dojo question into one of the four focuses:
   knife (knife-id options), steel (tagged), care (upkeep/storage), else
   sharpening (grits, strops, angles, workflow). */
function quizCategory(q) {
  if (q.cat) return q.cat;
  const opts = q.options || [];
  if (opts.some(o => state.byId[o])) return 'knife';
  const text = `${q.scenario} ${q.answer || ''}`.toLowerCase();
  if (CARE_RE.test(text)) return 'care';
  return 'sharpening';
}

/* Fisher–Yates shuffle (returns a new array). */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Pick an emoji for a non-knife answer based on keywords. */
function keywordEmoji(text) {
  const t = text.toLowerCase();
  if (/ultra fine|#10000|#12000|mirror/.test(t)) return '💎';
  if (/very fine|#6000|#8000/.test(t)) return '✨';
  if (/\bfine\b|#3000|#5000/.test(t)) return '🌟';
  if (/medium|#800|#1000|#1200|#2000/.test(t)) return '🧱';
  if (/coarse|#120|#220|#400/.test(t)) return '🪨';
  if (/strop|leather|balsa/.test(t)) return '🟫';
  if (/compound|chromium|green|paste/.test(t)) return '🟢';
  if (/nagura|slurry/.test(t)) return '⚪';
  if (/flatten|lapping|dish|concave/.test(t)) return '📏';
  if (/soak|splash|water/.test(t)) return '💧';
  if (/oil|camellia|tsubaki|patina|carbon/.test(t)) return '🛢️';
  if (/angle|°|degree|bevel/.test(t)) return '📐';
  if (/rod|steel|hone|honing/.test(t)) return '⚙️';
  if (/board|wood/.test(t)) return '🪵';
  if (/wash|dry|store|saya|dishwasher/.test(t)) return '🧼';
  if (/burr|wire edge|deburr|realign/.test(t)) return '🪒';
  if (/paper|sharp|test/.test(t)) return '📄';
  return '🔧';
}

/* Resolve a quiz option (knife id OR plain label) to a display label + emoji. */
function optionMeta(opt) {
  const k = state.byId[opt];
  if (k) return { label: k.name, emoji: k.emoji, art: knifeArt(opt) };
  // Grit options collapse to their tier name; emoji is still keyed off the
  // original text (which carries the #range) so the icon stays accurate.
  return { label: GRIT_LABEL[opt] || opt, emoji: keywordEmoji(opt) };
}

/* A question may accept several answers (e.g. multiple grits that all work).
   Falls back to the single `answer` when no `answers` list is provided. */
function acceptedAnswers(q) {
  return q.answers && q.answers.length ? q.answers : [q.answer];
}

/* Join labels into a readable phrase: "A, B, and C" / "A or B". */
function formatList(items, conj = 'and') {
  if (items.length <= 1) return items[0] || '';
  if (items.length === 2) return `${items[0]} ${conj} ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, ${conj} ${items[items.length - 1]}`;
}

function rankFor(xp) {
  let r = RANKS[0];
  for (const rank of RANKS) if (xp >= rank.min) r = rank;
  return r;
}
function nextRank(xp) {
  return RANKS.find(r => r.min > xp) || null;
}

function addXp(amount, reason) {
  state.xp += amount;
  saveProgress();
  updateHud();
  if (reason) toast(`+${amount} XP · ${reason}`);
}

function toast(msg) {
  const zone = $('#toast-zone');
  // One at a time over an open window, so quick swiping doesn't pile them up.
  if ($('#modal-back').classList.contains('open')) zone.replaceChildren();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  zone.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* In-app confirmation dialog. Resolves true if confirmed, false otherwise.
   opts: { title, message, confirmText, cancelText, emoji }. */
function confirmDialog(opts = {}) {
  const back = $('#confirm-back');
  if (!back) return Promise.resolve(window.confirm(opts.message || 'Are you sure?'));
  $('#confirm-emoji').textContent = opts.emoji || '⚠️';
  $('#confirm-title').textContent = opts.title || 'Are you sure?';
  $('#confirm-msg').textContent = opts.message || '';
  const okBtn = $('#confirm-ok');
  const cancelBtn = $('#confirm-cancel');
  okBtn.textContent = opts.confirmText || 'Confirm';
  cancelBtn.textContent = opts.cancelText || 'Cancel';

  return new Promise(resolve => {
    const close = result => {
      back.classList.remove('open');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      back.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onOk = () => close(true);
    const onCancel = () => close(false);
    const onBackdrop = e => { if (e.target === back) close(false); };
    const onKey = e => { if (e.key === 'Escape') close(false); };
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    back.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
    back.classList.add('open');
    okBtn.focus();
  });
}

function diffDots(level) {
  let out = '<span class="diff-dots">';
  for (let i = 1; i <= 5; i++) out += `<span class="${i <= level ? 'on' : ''}"></span>`;
  return out + '</span>';
}

/* ---------- HUD ---------- */
function updateHud() {
  const rank = rankFor(state.xp);
  const nxt = nextRank(state.xp);
  $('#hud-xp').textContent = state.xp;
  $('#hud-collected').textContent = discoveredKnives();
  $('#hud-total').textContent = totalKnives();
  updateTabNotes();
  $('#hud-rank').innerHTML = `${rank.emoji}<span class="rank-badge-name"> ${rank.name}</span><span class="rank-badge-xp">${state.xp}<small> XP</small></span>`;
  $('#hud-rank').setAttribute('aria-label', `Rank: ${rank.name}, ${state.xp} XP. View your profile`);

  let pct = 100;
  if (nxt) {
    const span = nxt.min - rank.min;
    pct = Math.min(100, Math.round(((state.xp - rank.min) / span) * 100));
  }
  $('#hud-xp-fill').style.width = pct + '%';
}

/* The small line under each tab. */
function updateTabNotes() {
  $('#tab-n-codex').textContent = `${state.collected.size} of ${state.knives.length}`;
  $('#tab-n-library').textContent = `${state.libDiscovered.size} of ${Object.keys(state.libById).length}`;
  $('#tab-n-steel').textContent = `${state.steelsRead.size} of ${state.steels.length}`;
  $('#tab-n-daily').textContent = state.daily.done && state.daily.date === todayKey() ? 'Done today ✓' : 'Not done yet';
  $('#tab-n-profile').textContent = `${state.xp} XP`;
  $('#tab-n-ach').textContent = `${state.achievements.size} of ${(CD.achievements || []).length}`;
  const owned = ownedKnives();
  $('#tab-n-roll').textContent = `${owned} ${owned === 1 ? 'knife' : 'knives'}`;
}

/* ---------- Profile view ---------- */
function renderProfile() {
  const current = rankFor(state.xp);
  const nxt = nextRank(state.xp);

  // Display name shown at the top of the profile (was previously the top-bar
  // button label). Falls back to the email handle, then a guest label.
  const chefName = state.displayName
    || (state.user && state.user.email ? state.user.email.split('@')[0] : 'Guest chef');

  // Progress toward the next rank (mirrors the HUD bar).
  let pct = 100;
  let progressLabel = 'Top rank reached — the codex is yours. 🎉';
  if (nxt) {
    const span = nxt.min - current.min;
    pct = Math.min(100, Math.round(((state.xp - current.min) / span) * 100));
    progressLabel = `${nxt.min - state.xp} XP to ${nxt.emoji} ${nxt.name}`;
  }

  const total = totalKnives();
  const found = discoveredKnives();
  const steelTotal = state.steels.length;
  const steelFound = state.steelsRead.size;
  const d = state.dojo;
  const accuracy = d.answered ? Math.round((d.correct / d.answered) * 100) : 0;
  const achCount = state.achievements.size;
  const achTotal = (CD.achievements || []).length;
  const rankIndex = RANKS.indexOf(current) + 1;

  const profile = $('#profile');
  if (profile) profile.innerHTML = `
    <div class="profile-rank">
      <span class="profile-rank-em">${current.emoji}</span>
      <div class="profile-rank-text">
        <div class="profile-chef-name">${escapeHtml(chefName)}</div>
        <div class="profile-rank-name">${current.name} <span class="profile-lvl">· Level ${rankIndex}</span></div>
        <div class="profile-xp">${state.xp} XP earned</div>
      </div>
    </div>
    <div class="profile-progress">
      <div class="profile-progress-track"><i style="width:${pct}%"></i></div>
      <div class="profile-progress-label">${progressLabel}</div>
    </div>
    <div class="profile-stats">
      <div class="pstat"><div class="pstat-value">${found}<span class="pstat-sub">/${total}</span></div><div class="pstat-label">Knives Found</div></div>
      <div class="pstat"><div class="pstat-value">${ownedKnives()}</div><div class="pstat-label">Knives Owned</div></div>
      <div class="pstat"><div class="pstat-value">${steelFound}<span class="pstat-sub">/${steelTotal}</span></div><div class="pstat-label">Steels Studied</div></div>
      <div class="pstat"><div class="pstat-value">${accuracy}<span class="pstat-sub">%</span></div><div class="pstat-label">Dojo Accuracy</div></div>
      <div class="pstat"><div class="pstat-value">${d.rounds}</div><div class="pstat-label">Dojo Rounds</div></div>
      <div class="pstat"><div class="pstat-value">${currentStreak()}<span class="pstat-sub"> 🔥</span></div><div class="pstat-label">Daily Streak</div></div>
      <div class="pstat"><div class="pstat-value">${d.best}</div><div class="pstat-label">Best Round</div></div>
      <div class="pstat"><div class="pstat-value">${d.bestStreak}<span class="pstat-sub"> 🔥</span></div><div class="pstat-label">Best Streak</div></div>
      <div class="pstat"><div class="pstat-value">${d.perfect}</div><div class="pstat-label">Perfect Runs</div></div>
      <div class="pstat"><div class="pstat-value">${achCount}<span class="pstat-sub">/${achTotal}</span></div><div class="pstat-label">Achievements</div></div>
    </div>`;

  const rn = $('#ranks-next');
  if (rn) rn.innerHTML = nxt
    ? `Next rank is <b>${nxt.emoji} ${nxt.name}</b> — <b>${nxt.min - state.xp}</b> XP to go.`
    : `You've reached the top rank — <b>${current.emoji} ${current.name}</b>. 🎉`;

  const rl = $('#ranks-list');
  if (rl) rl.innerHTML = RANKS.map(r => {
    const achieved = state.xp >= r.min;
    const isCurrent = r.name === current.name;
    const cls = ['rank-row', achieved ? 'achieved' : '', isCurrent ? 'current' : ''].join(' ').trim();
    return `
      <div class="${cls}">
        <span class="rank-em">${r.emoji}</span>
        <span class="rank-name">${r.name}</span>
        <span class="rank-min">${r.min} XP</span>
        ${isCurrent ? '<span class="rank-tag">You</span>' : (achieved ? '<span class="rank-check">✓</span>' : '')}
      </div>`;
  }).join('');

  renderAchievements();
  renderRoll();
}

/* ---------- Account & cloud sync UI ---------- */
/* Renders the Account panel in the Profile view for the signed-in / signed-out
   state and wires up its buttons. */
function renderAccount() {
  // When signed out, the auth form lives on the intro gate; when signed in,
  // it lives in the top-bar popover. Render into exactly one container and
  // clear the other so element IDs (#auth-email, #auth-msg…) stay unique.
  const gate = $('#gate-account');
  const pop = $('#account');
  const box = (!state.user && !state.deviceOnly && gate) ? gate : pop;
  if (!box) return;
  if (gate && gate !== box) gate.innerHTML = '';
  if (pop && pop !== box) pop.innerHTML = '';

  if (state.user || state.deviceOnly) { renderAccountMenu(box); return; }

  if (!window.SB || !window.SB.ready) {
    box.innerHTML = `<p class="empty-state">Cloud sync is unavailable right now. You can still use the full codex. Progress made this way stays on this device and is not added to an account.</p>
      <button type="button" class="btn small" id="gate-continue">Continue on this device</button>`;
    $('#gate-continue').addEventListener('click', () => {
      state.deviceOnly = true;
      renderAccount();
      updateAuthUI();
    });
    return;
  }

  box.innerHTML = `
    <form class="auth-form" id="auth-form" autocomplete="on">
      <div class="auth-social">
        <button type="button" class="btn oauth google" id="auth-google">
          <span class="oauth-ic" aria-hidden="true">
            <svg viewBox="0 0 18 18" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/>
              <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"/>
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.46 3.44 1.35l2.58-2.58C13.47.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/>
            </svg>
          </span> Continue with Google
        </button>
      </div>
      <div class="auth-divider"><span>or with email</span></div>
      <input type="text" id="auth-name" class="auth-input" maxlength="24"
             placeholder="Display name (for the leaderboard)" autocomplete="nickname" />
      <input type="email" id="auth-email" class="auth-input"
             placeholder="you@example.com" autocomplete="email" required />
      <input type="password" id="auth-pass" class="auth-input"
             placeholder="Password (min 6 characters)" autocomplete="current-password" />
      <div class="auth-actions">
        <button type="submit" class="btn primary small" id="auth-login">Log in</button>
        <button type="button" class="btn small" id="auth-signup">Sign up</button>
      </div>
      <p class="auth-msg" id="auth-msg" aria-live="polite"></p>
      <div class="auth-divider"><span>on this device</span></div>
      <button type="button" class="btn ghost small danger" id="auth-reset">Reset progress</button>
    </form>`;

  const form = $('#auth-form');
  form.addEventListener('submit', e => { e.preventDefault(); onLogin(); });
  $('#auth-signup').addEventListener('click', onSignup);
  $('#auth-google').addEventListener('click', () => onOAuth('google'));
  $('#auth-reset').addEventListener('click', resetProgress);
}

/* ---------- The account dropdown ---------- */
const chefName = () => state.displayName || (state.user?.email || '').split('@')[0] || 'Chef';
const chefInitial = () => state.user ? [...chefName()][0].toUpperCase() : '';

const MENU_ICONS = {
  user: '<circle cx="12" cy="8" r="4" /><path d="M4.5 20c1-4 4-6 7.5-6s6.5 2 7.5 6" />',
  knife: '<path d="M3 21l6-6M8 14L19 3c2 4 1 8-3 11l-3 3z" />',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19z" /><path d="M14 7l3 3" />',
  data: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />',
  retry: '<path d="M20 11a8 8 0 1 0-2.3 6.3" /><path d="M20 4v7h-7" />',
  out: '<path d="M14 4H5v16h9M10 12h10M16 8l4 4-4 4" />',
  back: '<path d="M15 6l-6 6 6 6" />',
  next: '<path d="M9 6l6 6-6 6" />'
};
const menuIcon = name => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MENU_ICONS[name]}</svg>`;

/* Which part of the dropdown is showing: 'main', 'name' or 'data'. */
let acctView = 'main';

function renderAccountMenu(box) {
  const cloud = !!state.user;
  const item = (act, icon, label, opens) => `
    <button type="button" class="menu-item" data-acct="${act}"${act === 'logout' ? ' id="acct-logout"' : ''}>
      ${menuIcon(icon)}<span>${label}</span>${opens ? menuIcon('next') : ''}
    </button>`;
  const back = title => `
    <button type="button" class="menu-back" data-acct="main" aria-label="Back to the account menu">${menuIcon('back')}<span>${title}</span></button>`;

  if (acctView === 'name' && cloud) {
    box.innerHTML = `${back('Change display name')}
      <form class="menu-panel" id="acct-name-form">
        <label for="acct-name">This is the name other chefs see on the leaderboard.</label>
        <input type="text" id="acct-name" class="auth-input" maxlength="24" autocomplete="nickname"
               value="${escapeHtml(state.displayName)}" placeholder="Display name" />
        <button type="submit" class="btn primary small" id="acct-save-name">Save name</button>
        <p class="auth-msg" id="auth-msg" aria-live="polite"></p>
      </form>`;
    return;
  }

  if (acctView === 'data') {
    box.innerHTML = `${back(cloud ? 'Reset or delete' : 'Reset progress')}
      <div class="menu-panel">
        <p>Start again from zero. ${cloud ? 'You keep your account.' : 'This clears everything saved on this device.'}</p>
        <button type="button" class="btn ghost small danger" data-acct="reset" id="acct-reset">Reset progress</button>
        ${cloud ? `<hr />
        <p>Remove your account, leaderboard profile and cloud save for good.</p>
        <button type="button" class="btn ghost small danger" data-acct="delete" id="acct-delete">Delete account</button>` : ''}
        <p class="auth-msg" id="auth-msg" aria-live="polite"></p>
      </div>`;
    return;
  }

  box.innerHTML = `
    <div class="menu-who">
      ${cloud ? `<span class="avatar" aria-hidden="true">${escapeHtml(chefInitial())}</span>` : ''}
      <div>
        <div class="account-name">${cloud ? escapeHtml(chefName()) : 'Not signed in'}</div>
        ${cloud ? `<div class="account-sub">${escapeHtml(state.user.email || '')}</div>
        <div class="account-sub sync" data-sync="${state.sync}" id="acct-sync" aria-live="polite">${SYNC_LABEL[state.sync]}</div>`
        : '<div class="account-sub">Your progress is saved on this device only.</div>'}
      </div>
    </div>
    <div class="menu-group">
      ${item('profile', 'user', 'My profile')}
      ${item('roll', 'knife', 'My Knife Roll')}
    </div>
    <div class="menu-group">
      ${cloud ? item('name', 'edit', 'Change display name', true) : ''}
      ${item('data', 'data', cloud ? 'Reset or delete' : 'Reset progress', true)}
    </div>
    <div class="menu-group">
      ${cloud ? item('logout', 'out', 'Log out') : item('retry', 'retry', 'Try signing in again')}
    </div>
    <p class="auth-msg" id="auth-msg" aria-live="polite"></p>`;
}

/* Show a part of the dropdown and move focus into it. */
function showAcctView(view) {
  const from = acctView;
  acctView = view;
  renderAccount();
  (view === 'name' ? $('#acct-name') : view === 'data' ? $('#account .menu-back')
    : $(`#account [data-acct="${from}"]`))?.focus();
}

async function onAccountClick(e) {
  const act = e.target.closest('[data-acct]')?.dataset.acct;
  if (!act) return;
  if (['main', 'name', 'data'].includes(act)) return showAcctView(act);
  if (act === 'reset') return resetProgress();
  if (act === 'delete') return onDeleteAccount();
  if (act === 'retry') return location.reload();
  if (act === 'logout') {
    rememberUser(null);
    authMsg('Saving and logging out…');
    await Promise.race([flushCloud(), new Promise(r => setTimeout(r, 3000))]);
    window.SB.signOut();
    return;
  }
  toggleAccountPop(false);
  openTab(act === 'roll' ? 'roll-section' : 'profile-section');
}

/* Arrow keys, Home and End move through the dropdown. */
function onAccountKeys(e) {
  const pop = $('#account-pop');
  if (e.key === 'Escape' && !pop.hidden && !$('#confirm-back').classList.contains('open')) {
    toggleAccountPop(false);
    $('#hud-account').focus();
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || e.target.matches('input')) return;
  if (!e.target.closest('.account-menu')) return;
  e.preventDefault();
  if (pop.hidden) toggleAccountPop(true);
  const items = $$('button', pop);
  const at = items.indexOf(document.activeElement);
  const to = { Home: 0, End: items.length - 1, ArrowDown: at + 1, ArrowUp: at < 0 ? items.length - 1 : at - 1 }[e.key];
  items[(to + items.length) % items.length]?.focus();
}

function authMsg(text, isError) {
  const el = $('#auth-msg');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('is-error', !!isError);
}

function readAuthFields() {
  return {
    name: ($('#auth-name') && $('#auth-name').value.trim()) || '',
    email: ($('#auth-email') && $('#auth-email').value.trim()) || '',
    pass: ($('#auth-pass') && $('#auth-pass').value) || ''
  };
}

async function onLogin() {
  const { email, pass } = readAuthFields();
  if (!email || !pass) return authMsg('Enter your email and password.', true);
  authMsg('Signing in…');
  const { error } = await window.SB.signInPassword(email, pass);
  if (error) authMsg(error.message, true);
  // Success is handled by the auth-state listener.
}

async function onSignup() {
  const { name, email, pass } = readAuthFields();
  if (!email || !pass) return authMsg('Enter your email and password.', true);
  if (pass.length < 6) return authMsg('Password must be at least 6 characters.', true);
  state.displayName = name;
  authMsg('Creating your account…');
  const { data, error } = await window.SB.signUpPassword(email, pass, name);
  if (error) return authMsg(error.message, true);
  // If email confirmation is on, there's no session yet.
  if (!data.session) authMsg('Check your inbox to confirm your email, then log in.');
}

async function onOAuth(provider) {
  const label = provider === 'google' ? 'Google' : provider;
  authMsg(`Redirecting to ${label}…`);
  const { error } = await window.SB.signInOAuth(provider);
  // On success the browser navigates away; only errors return here.
  if (error) authMsg(error.message, true);
}

async function onSaveDisplayName() {
  const input = $('#acct-name');
  if (!input) return;
  const name = input.value.trim();
  state.displayName = name;
  authMsg('Saving…');
  try {
    const { error } = await window.SB.updateDisplayName(name);
    if (error || !await flushCloud()) throw error || new Error('not synced');
    toast('✓ Display name saved.');
    updateAuthUI();
    if (acctView === 'name' && !$('#account-pop').hidden) showAcctView('main');
    loadLeaderboard();
  } catch (e) { authMsg('Could not save your name.', true); }
}

/* Wipe all progress on this device (and in the cloud when signed in) after a
   confirmation. Keeps the account/session intact. */
async function resetProgress() {
  const scope = state.user
    ? 'This erases your codex progress on this device and in your account. This cannot be undone.'
    : 'This erases your codex progress on this device. This cannot be undone.';
  const ok = await confirmDialog({
    emoji: '🧹',
    title: 'Reset all progress?',
    message: scope,
    confirmText: 'Reset progress',
    cancelText: 'Keep my progress'
  });
  if (!ok) return;

  clearProgressState();

  // The user asked to erase the cloud save too, so don't merge it back in.
  state.cloudReady = state.cloudForce = !!state.user;
  saveProgress();
  const synced = state.user ? await flushCloud() : true;
  refreshProgressViews();
  renderAccount();
  updateAuthUI();
  renderLeaderboard();
  loadLeaderboard();
  toast(synced ? '🧹 Progress reset.' : '🧹 Reset here. Your account will update when you are back online.');
}

/* Zero out every piece of saved progress in memory (does NOT persist or push —
   the caller decides that). Shared by resetProgress() and the "start fresh"
   path when signing into a new account. */
function clearProgressState() {
  state.xp = 0;
  state.collected = new Set();
  state.readStones = new Set();
  state.readLibrary = new Set();
  state.steelsRead = new Set();
  state.libDiscovered = new Set();
  state.recent = null;
  state.roll = {};
  state.achievements = new Set();
  state.seenQuiz = new Set();
  state.dojo = { rounds: 0, answered: 0, correct: 0, best: 0, perfect: 0, bestStreak: 0 };
  state.daily = { date: '', done: false, score: 0, streak: 0, lastDate: '', history: [] };
  state.dojoMode = 'all';
  state.game = null;
}

/* Permanently delete the signed-in user's account (auth row + cloud profile &
   progress via ON DELETE CASCADE), then sign out. Local device progress is
   left intact so a new sign-up can start fresh. */
async function onDeleteAccount() {
  if (!state.user || !window.SB) return;
  const ok = await confirmDialog({
    emoji: '⚠️',
    title: 'Delete your account?',
    message: 'This permanently deletes your account, leaderboard profile and cloud save. This cannot be undone. (Progress saved on this device is kept.)',
    confirmText: 'Delete account',
    cancelText: 'Keep my account'
  });
  if (!ok) return;

  authMsg('Deleting your account…');
  const { error } = await window.SB.deleteAccount();
  if (error) {
    authMsg(error.message || 'Could not delete your account.', true);
    toast('⚠️ Account deletion failed.');
    return;
  }
  // signOut inside deleteAccount triggers onAuthChange → onSignedOut, but call
  // it here too in case the auth event is missed.
  state.user = null;
  renderAccount();
  updateAuthUI();
  renderLeaderboard();
  loadLeaderboard();
  toast('Your account has been deleted.');
}

/* The knife rack on the welcome page (all ten) and on Home (yours). */
const RACK_ORDER = ['petty', 'santoku', 'gyuto', 'sujihiki', 'yanagiba', 'kiritsuke', 'bunka', 'nakiri', 'deba', 'honesuki'];
function renderIntroPreview() {
  const box = $('#intro-preview');
  if (box) box.innerHTML = knifeRack(RACK_ORDER, () => true);
}
function renderHomeRack() {
  const box = $('#home-rack');
  if (!box) return;
  box.innerHTML = knifeRack(RACK_ORDER, id => state.collected.has(id),
    { interactive: true, nameOf: id => state.byId[id].name });
  $$('.rack-knife', box).forEach(g => g.addEventListener('click', () => openModal(g.dataset.id)));
  const n = state.collected.size;
  // Greet newcomers; tell chefs who have found everything something new.
  const all = discoveredKnives() >= totalKnives();
  $('#home-title').textContent = all ? 'You’ve found every knife in the codex.' : 'Meet the knives of the Japanese kitchen.';
  $('#home-lede').textContent = all
    ? `All ${totalKnives()} knives are yours to read about. Keep what you know sharp in the Dojo.`
    : 'Explore the codex, learn what every knife is made for, then test your instincts in the Dojo.';
  $('#home-rack-note').textContent = n >= state.knives.length
    ? 'Your rack is complete. Tap a knife to read about it.'
    : `${n} of ${state.knives.length} essential knives on your rack. Tap a shadow to discover it.`;
}

/* ---------- Top-bar account menu (top-right) ---------- */
/* Show progress stats + rank only when signed in; otherwise just the Sign in
   button. Also keeps the initial on the account button current. */
function updateAuthUI() {
  const on = !!state.user || state.deviceOnly;
  // Full gate: the app chrome stays hidden behind the intro page until signed in.
  document.body.classList.toggle('gated', !on);
  document.dispatchEvent(new Event('codex:saved'));
  ['#hud-stat-collected', '#hud-stat-xp', '#hud-xp-track', '#hud-rank'].forEach(sel => {
    const el = $(sel);
    if (el) el.hidden = !on;
  });
  const btn = $('#hud-account');
  if (btn) {
    const avatar = $('#hud-avatar');
    avatar.hidden = !state.user;
    avatar.textContent = chefInitial();
  }
}

/* Open/close the account popover anchored to the top-right button. */
function toggleAccountPop(force) {
  const pop = $('#account-pop');
  const btn = $('#hud-account');
  if (!pop || !btn) return;
  const open = typeof force === 'boolean' ? force : pop.hidden;
  pop.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  if (open) { acctView = 'main'; renderAccount(); }
}

/* ---------- Leaderboard ---------- */
async function loadLeaderboard() {
  if (!window.SB || !window.SB.ready) return;
  try {
    state.leaderboard = await window.SB.fetchLeaderboard(25);
  } catch (e) { console.warn('[SB] leaderboard', e); }
  renderLeaderboard();
}

function renderLeaderboard() {
  const box = $('#leaderboard');
  if (!box) return;
  if (!window.SB || !window.SB.ready) {
    box.innerHTML = `<p class="empty-state">The leaderboard is unavailable right now.</p>`;
    return;
  }
  const rows = state.leaderboard || [];
  if (!rows.length) {
    box.innerHTML = `<p class="empty-state">No ranked chefs yet — sign in and start discovering to claim the top spot.</p>`;
    return;
  }
  box.innerHTML = rows.map((r, i) => {
    const rank = rankFor(r.xp || 0);
    const me = state.user && r.id === state.user.id;
    const pos = i + 1;
    const medal = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : pos;
    return `
      <button type="button" class="lb-row${me ? ' me' : ''}" data-lb="${i}">
        <span class="lb-pos">${medal}</span>
        <span class="lb-em">${rank.emoji}</span>
        <span class="lb-name">${escapeHtml(r.display_name || 'Anonymous chef')}</span>
        <span class="lb-knives">${Math.min(r.knives_found || 0, totalKnives())} 🔪</span>
        <span class="lb-xp">${r.xp || 0} XP</span>
      </button>`;
  }).join('');
}

/* ---------- Chef search & public profiles ---------- */
let chefSearchTimer = null;

function wireChefSearch() {
  const input = $('#chef-search');
  if (!input) return;
  input.addEventListener('input', () => {
    clearTimeout(chefSearchTimer);
    chefSearchTimer = setTimeout(() => runChefSearch(input.value), 300);
  });
  // Open a public profile from either a leaderboard row or a search result.
  const onRowClick = (list, attr) => e => {
    const row = e.target.closest(`[${attr}]`);
    if (!row) return;
    const item = (list())[+row.getAttribute(attr)];
    if (item) openChefProfile(item);
  };
  $('#leaderboard').addEventListener('click', onRowClick(() => state.leaderboard || [], 'data-lb'));
  $('#chef-results').addEventListener('click', onRowClick(() => state.chefResults || [], 'data-chef'));

  // Close handlers for the chef profile card.
  $('#chef-close').addEventListener('click', closeChefProfile);
  $('#chef-back').addEventListener('click', e => {
    if (e.target === $('#chef-back')) closeChefProfile();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#chef-back').classList.contains('open')) closeChefProfile();
  });
}

async function runChefSearch(query) {
  const box = $('#chef-results');
  if (!box) return;
  const q = (query || '').trim();
  if (!q) {
    box.hidden = true;
    box.innerHTML = '';
    state.chefResults = [];
    return;
  }
  if (!window.SB || !window.SB.ready) {
    box.hidden = false;
    box.innerHTML = `<p class="empty-state">Search is unavailable right now.</p>`;
    return;
  }
  box.hidden = false;
  box.innerHTML = `<p class="empty-state">Searching…</p>`;
  let rows = [];
  try {
    rows = await window.SB.searchProfiles(q, 12);
  } catch (e) { console.warn('[SB] chef search', e); }
  state.chefResults = rows;
  if (!rows.length) {
    box.innerHTML = `<p class="empty-state">No chefs found for “${escapeHtml(q)}”.</p>`;
    return;
  }
  box.innerHTML = rows.map((r, i) => {
    const rank = rankFor(r.xp || 0);
    const me = state.user && r.id === state.user.id;
    return `
      <button type="button" class="lb-row${me ? ' me' : ''}" data-chef="${i}">
        <span class="lb-pos">${rank.emoji}</span>
        <span class="lb-em"></span>
        <span class="lb-name">${escapeHtml(r.display_name || 'Anonymous chef')}</span>
        <span class="lb-knives">${Math.min(r.knives_found || 0, totalKnives())} 🔪</span>
        <span class="lb-xp">${r.xp || 0} XP</span>
      </button>`;
  }).join('');
}

function openChefProfile(profile) {
  const back = $('#chef-back');
  if (!back) return;
  const xp = profile.xp || 0;
  const rank = rankFor(xp);
  const next = nextRank(xp);
  const total = totalKnives();
  const found = Math.min(profile.knives_found || 0, total);
  const owned = profile.knives_owned || 0;
  const name = profile.display_name || 'Anonymous chef';
  const me = state.user && profile.id === state.user.id;

  $('#chef-emoji').textContent = rank.emoji;
  $('#chef-name').textContent = name + (me ? ' (you)' : '');
  $('#chef-rank').textContent = rank.name;
  $('#chef-stats').innerHTML = `
    <div class="chef-stat"><span class="chef-stat-n">${xp}</span><span class="chef-stat-l">XP</span></div>
    <div class="chef-stat"><span class="chef-stat-n">${found}/${total}</span><span class="chef-stat-l">Knives found</span></div>
    <div class="chef-stat"><span class="chef-stat-n">${owned}</span><span class="chef-stat-l">Knives owned</span></div>`;
  $('#chef-note').textContent = next
    ? `${next.min - xp} XP to ${next.name}.`
    : 'Reached the highest rank — Knife Master.';
  back.classList.add('open');
}

function closeChefProfile() {
  const back = $('#chef-back');
  if (back) back.classList.remove('open');
}

/* ---------- Auth wiring ---------- */
/* The last signed-in user, so the app can open offline with their saved
   progress even when the session can't be renewed. Holds no credentials. */
const LAST_USER = 'yjk-last-user';
function rememberUser(user) {
  try {
    if (user) {
      localStorage.setItem(LAST_USER, JSON.stringify({
        id: user.id, email: user.email || '', user_metadata: { display_name: state.displayName }
      }));
    } else localStorage.removeItem(LAST_USER);
  } catch (e) { /* storage may be unavailable */ }
}
/* Supabase keeps its token when a renewal fails for lack of a connection and
   deletes it on a real sign-out, so a leftover token means "offline". */
function hasStoredSession() {
  try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch (e) { return false; }
}
function rememberedUser() {
  try { return JSON.parse(localStorage.getItem(LAST_USER)); } catch (e) { return null; }
}

/* Subscribe to Supabase auth changes; the callback fires immediately with the
   current session on load, so this handles both initial sign-in and later
   login/logout events. */
function initAuth() {
  renderAccount();
  updateAuthUI();
  renderLeaderboard();
  loadLeaderboard();
  if (!window.SB || !window.SB.ready) return;
  watchCloud();
  // Retry a failed sync as soon as the connection is back.
  window.addEventListener('online', () => { if (state.user && state.sync !== 'synced') flushCloud(); });
  window.SB.onAuthChange(session => {
    let u = session ? session.user : null;
    // No connection is not the same as signed out.
    if (!u && (!navigator.onLine || hasStoredSession())) u = rememberedUser();
    if (u && (!state.user || state.user.id !== u.id)) onSignedIn(u);
    else if (!u && state.user) onSignedOut();
    // Token refreshes land here too: leave the forms alone so typing isn't lost.
    else {
      updateAuthUI();
      if (u && state.sync === 'failed' && navigator.onLine) flushCloud();
    }
  });
}

async function onSignedIn(user) {
  clearTimeout(cloudTimer);
  state.user = user;
  state.cloudReady = state.cloudForce = false;
  state.sync = 'saving';
  // Reset the in-memory handle so a previous account's name can't linger.
  state.displayName = '';
  const meta = user.user_metadata || {};
  if (meta.display_name) state.displayName = meta.display_name;

  // Isolate accounts on a shared browser: discard whatever was in memory
  // (guest data or a previously signed-in account) and load ONLY this user's
  // own namespaced save, then merge their own cloud copy on top. No other
  // identity's progress can leak in.
  clearProgressState();
  loadProgress();                        // reads this user's uid-scoped key
  pruneProgress();
  // Show the app straight away with what this device has; the cloud copy is
  // merged in below.
  renderAccount();
  updateAuthUI();
  refreshProgressViews();
  toast('☁️ Signed in — syncing your codex…');

  try {
    if (!await pullCloud(user.id)) return;   // this account's cloud save only

    if (!state.displayName) {
      const prof = await window.SB.fetchProfile(user.id);
      if (prof && prof.display_name) state.displayName = prof.display_name;
    }
  } catch (e) { console.warn('[SB] pull failed', e); }
  if (!state.user || state.user.id !== user.id) return;
  saveProgress();          // persist merged result to this user's key
  rememberUser(user);
  if (!await flushCloud()) toast('Could not sync. Progress is saved on this device for now.');
  if (!state.user || state.user.id !== user.id) return;
  refreshProgressViews();
  if (acctView === 'main') renderAccount();   // don't wipe a name being typed
  updateAuthUI();
  loadLeaderboard();
}

function onSignedOut() {
  rememberUser(null);
  clearTimeout(cloudTimer);
  state.cloudReady = false;
  state.user = null;
  toggleAccountPop(false);
  state.displayName = '';
  // Drop the signed-out account's data from memory so nothing carries over to
  // the next account (or the guest bucket) on this browser.
  clearProgressState();
  refreshProgressViews();
  renderAccount();
  updateAuthUI();
  renderLeaderboard();
  toast('Signed out.');
}

/* Re-render every view that reflects saved progress (after a cloud merge). */
function refreshProgressViews() {
  renderGrid();
  renderLibrary();
  renderSteelGrid();
  renderProfile();
  renderDashboard();
  updateHud();
  checkAchievements();
  document.dispatchEvent(new Event('codex:refreshed'));
}


function renderFilters() {
  const rarities = ['all', ...new Set(state.knives.map(k => k.rarity))];
  const box = $('#filters');
  box.innerHTML = rarities.map(r => {
    const label = r === 'all' ? 'All Knives' : RARITY_LABEL[r] || r;
    return `<button class="chip ${r === state.filter ? 'active' : ''}" data-filter="${r}">${label}</button>`;
  }).join('');
  $$('.chip', box).forEach(chip => {
    chip.addEventListener('click', () => {
      state.filter = chip.dataset.filter;
      renderFilters();
      renderGrid();
    });
  });
}

function renderGrid() {
  const grid = $('#knife-grid');
  const q = state.search.trim().toLowerCase();
  let list = state.filter === 'all'
    ? state.knives
    : state.knives.filter(k => k.rarity === state.filter);
  if (q) list = list.filter(k => knifeSearchText(k).includes(q));

  if (!list.length) {
    grid.innerHTML = q
      ? `<p class="empty-state">No knives match <b>“${escapeHtml(state.search.trim())}”</b>. Try another term.</p>`
      : `<p class="empty-state">No knives in this filter.</p>`;
    return;
  }

  grid.innerHTML = list.map((k, i) => {
    const collected = state.collected.has(k.id);
    const color = `var(--rarity-${k.rarity})`;
    const locked = !collected && SPECIALIST_RARITIES.has(k.rarity);

    if (locked) {
      return `
      <article class="knife-card locked" data-id="${k.id}" role="button" tabindex="0" style="animation-delay:${i * 55}ms" title="Undiscovered — tap to reveal">
        <div class="card-art">${knifeArt(k.id, 'unknown')}</div>
        <div class="card-head">
          <h4 class="locked-name">Undiscovered <span class="kanji">秘</span></h4>
          <span class="rarity-tag" style="--rarity:${color}">${RARITY_LABEL[k.rarity]}</span>
        </div>
        <p class="desc">Tap to reveal this knife and add it to your codex.</p>
      </article>`;
    }

    return `
      <article class="knife-card ${collected ? 'collected' : ''}" data-id="${k.id}" role="button" tabindex="0" style="animation-delay:${i * 55}ms">
        <div class="card-art">${knifeArt(k.id)}</div>
        <div class="card-head">
          <h4>${k.name} <span class="kanji">${k.kanji}</span></h4>
          <span class="rarity-tag" style="--rarity:${color}">${RARITY_LABEL[k.rarity]}</span>
        </div>
        <div class="role">${k.role}</div>
        <p class="desc">${k.purpose}</p>
        <div class="meta">
          <span>${k.bladeLength}</span>
          <span class="card-diff">Difficulty ${diffDots(k.difficulty)}</span>
          <span class="collected-flag">✓ Collected</span>
        </div>
      </article>`;
  }).join('');

  $$('.knife-card', grid).forEach(card => {
    card.addEventListener('click', () => {
      stepThrough($$('#knife-grid .knife-card'), c => ({ kind: 'knife', id: c.dataset.id }));
      openModal(card.dataset.id);
    });
  });
}

/* ---------- Compare table ---------- */
function renderCompare() {
  $('#compare-body').innerHTML = state.knives.map(k => `
    <tr data-id="${k.id}" tabindex="0">
      <td class="name-cell"><span class="name-art">${knifeArt(k.id)}</span>${k.name}</td>
      <td>${k.bestFor[0]}</td>
      <td>${k.bladeLength}</td>
      <td><span class="pill">${k.edge}</span></td>
      <td>${diffDots(k.difficulty)}</td>
    </tr>`).join('');
  $$('#compare-body tr').forEach(row => {
    row.addEventListener('click', () => openModal(row.dataset.id));
  });
}

/* ---------- Whetstone compare table ---------- */
function renderStoneCompare() {
  const body = $('#stone-compare-body');
  if (!body) return;
  body.innerHTML = state.stones.map(s => `
    <tr data-id="${s.id}" tabindex="0">
      <td class="name-cell"><span class="em">${s.emoji}</span>${s.name}</td>
      <td><span class="pill">${s.grit}</span></td>
      <td>${s.bestFor[0]}</td>
      <td>${s.stage}</td>
      <td>${diffDots(s.fineness)}</td>
    </tr>`).join('');
  $$('#stone-compare-body tr').forEach(row => {
    row.addEventListener('click', () => openStoneModal(row.dataset.id));
  });
}

/* ---------- Modal ---------- */
/* Show or hide the knife-only detail blocks (techniques, geometry, steels,
   care, history, similar). Stones reuse the same modal without these. */
function setKnifeOnly(visible) {
  $('#m-stats-title').textContent = visible ? 'Knife Stats' : 'Ratings';
  $$('.knife-only').forEach(el => { el.style.display = visible ? '' : 'none'; });
}

/* Reveal every shared detail block. A Greater Codex (library) knife hides most
   of them; call this first in every open* function to restore a clean slate. */
function showAllBlocks() {
  $$('#modal-back .modal-body > .detail-block').forEach(b => { b.style.display = ''; });
  renderSizes(null);
}

/* A chip linking to a related knife. Undiscovered specialists stay hidden as
   a locked chip until inspected, but can still be tapped to reveal them. */
function similarChip(id) {
  const k = state.byId[id];
  if (!k) return '';
  const hidden = !state.collected.has(id) && SPECIALIST_RARITIES.has(k.rarity);
  if (hidden) {
    return `<button class="similar-chip locked" data-jump="${id}" title="Undiscovered">
      <span class="em">🔒</span><span>? ? ?</span></button>`;
  }
  return `<button class="similar-chip" data-jump="${id}">
    ${knifeArt(k.id)}<span>${k.name}</span></button>`;
}

function openModal(id) {
  const k = state.byId[id];
  if (!k) return;

  const isNew = !state.collected.has(id);

  showAllBlocks();
  setKnifeOnly(true);
  $('#m-best-title').textContent = 'Best Uses';
  $('#m-specs-title').textContent = 'Specs';

  $('#m-emoji').innerHTML = knifeArt(k.id);
  renderSizes(k.id);
  $('#m-name').innerHTML = `${k.name} <span class="kanji">${k.kanji}</span>`;
  $('#m-role').textContent = k.role;
  $('#m-trans').textContent = `“${k.translation}” · ${RARITY_LABEL[k.rarity]}`;
  $('#m-purpose').textContent = k.purpose;

  $('#m-stats').innerHTML = Object.entries(k.stats).map(([key, val]) => `
    <div class="stat-row">
      <div class="s-label"><span>${key}</span><span>${val}/10</span></div>
      <div class="s-bar"><i style="width:0%" data-w="${val * 10}"></i></div>
    </div>`).join('');

  $('#m-best').innerHTML = k.bestFor.map(t => `<span class="tag">${t}</span>`).join('');
  $('#m-techniques').innerHTML = (k.techniques || []).map(t => `<span class="tag">${t}</span>`).join('');
  $('#m-avoid').innerHTML = k.avoid.map(t => `<span class="tag">${t}</span>`).join('');

  $('#m-specs').innerHTML = `
    <div class="spec-row"><span class="k">Typical size</span><span class="v">${k.bladeLength}</span></div>
    <div class="spec-row"><span class="k">Edge type</span><span class="v">${k.edge}</span></div>
    <div class="spec-row"><span class="k">Profile</span><span class="v">${k.profile}</span></div>
    <div class="spec-row"><span class="k">Difficulty</span><span class="v">${diffDots(k.difficulty)}</span></div>`;

  $('#m-geometry').textContent = k.geometry || '';
  $('#m-steels').innerHTML = (k.steels || []).map(s => `<span class="tag">${s}</span>`).join('');
  $('#m-care').innerHTML = (k.care || []).map(c => `<li>${c}</li>`).join('');
  $('#m-history').textContent = k.history || '';

  const similar = (k.similar || []).map(similarChip).filter(Boolean).join('');
  $('#m-similar').innerHTML = similar;
  $('#block-similar').style.display = similar ? '' : 'none';
  $$('#m-similar .similar-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      openModal(btn.dataset.jump);
      $('#modal-back .modal').scrollTop = 0;
    });
  });

  $('#m-tip').textContent = k.tip;

  // Restore the shared "Not Ideal For" block (steel view hides it).
  $('#m-avoid').closest('.detail-block').style.display = '';

  // My Knife Roll ownership controls.
  state.modalId = id;
  state.modalKind = 'knife';
  bindOwnership(id);

  // Discovery flourish only on a knife's first inspection.
  const modal = $('#modal-back .modal');
  modal.classList.toggle('discovered', isNew);
  $('#m-discovery').style.display = isNew ? '' : 'none';

  $('#modal-back').classList.add('open');
  document.body.style.overflow = 'hidden';

  // animate stat bars
  requestAnimationFrame(() => {
    $$('#m-stats .s-bar i').forEach(bar => { bar.style.width = bar.dataset.w + '%'; });
  });

  // first discovery reward
  if (isNew) {
    state.collected.add(id);
    noteDiscovery(k.emoji, k.name);
    saveProgress();
    addXp(15, `Discovered the ${k.name}`);
    renderGrid();
    renderLibrary();
    checkAchievements();
    renderDashboard();
    maybeCollectionComplete();
  }
}

/* ---------- Next / previous inside the detail window ----------
   The list being stepped through is the one the window was opened from,
   with its search and filters; otherwise everything of that kind. */
let stepList = null;
const OPENERS = {
  knife: id => openModal(id), library: id => openLibraryModal(id),
  steel: id => openSteelModal(id), stone: id => openStoneModal(id)
};
const stepIndex = list => list.findIndex(x => x.id === state.modalId && x.kind === state.modalKind);
function currentStepList() {
  if (stepList && stepIndex(stepList) >= 0) return stepList;
  const kind = state.modalKind;
  const ids = kind === 'knife' ? state.knives.map(k => k.id)
    : kind === 'library' ? Object.keys(state.libById)
    : kind === 'steel' ? state.steels.map(s => s.id)
    : state.stones.map(s => s.id);
  return ids.map(id => ({ kind, id }));
}
/* Remember the cards as they are shown right now. */
function stepThrough(cards, toStep) { stepList = [...cards].map(toStep); }

function renderStep() {
  const list = currentStepList();
  const i = stepIndex(list);
  $('#step-prev').disabled = i <= 0;
  $('#step-next').disabled = i >= list.length - 1;
  $('#step-count').textContent = `${i + 1} of ${list.length}`;
}
function stepModal(dir) {
  const list = currentStepList();
  const to = list[stepIndex(list) + dir];
  if (!to) return false;
  if (document.activeElement?.closest?.('.modal-page')) document.activeElement.blur();   // saves a field being edited
  OPENERS[to.kind](to.id);
  $('#modal-back .modal').scrollTop = 0;
  renderStep();
  return true;
}

function wireModalSteps() {
  const modal = $('#modal-back .modal');
  const page = $('#modal-page');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isOpen = () => $('#modal-back').classList.contains('open');
  // Keep the counter right however the window was opened.
  new MutationObserver(() => { if (isOpen()) renderStep(); }).observe($('#m-name'), { childList: true });

  let busy = false;
  async function go(dir, from = 0) {
    if (busy) return;
    busy = true;
    const w = modal.clientWidth;
    const slide = (a, b, ms) => calm.matches || !page.animate ? null
      : page.animate([{ transform: `translateX(${a}px)`, opacity: 1 - Math.min(1, Math.abs(a) / w) }, { transform: `translateX(${b}px)`, opacity: 1 - Math.min(1, Math.abs(b) / w) }],
        { duration: ms, easing: 'ease-out' }).finished.catch(() => {});
    const list = currentStepList();
    const has = !!list[stepIndex(list) + dir];
    page.style.transform = '';
    if (has) {
      await slide(from, -dir * w, 130);
      if (isOpen()) stepModal(dir);
      await slide(dir * w * 0.6, 0, 170);
    } else {
      await slide(from, 0, 170);          // first or last: spring back
    }
    busy = false;
  }
  $('#step-prev').addEventListener('click', () => go(-1));
  $('#step-next').addEventListener('click', () => go(1));
  document.addEventListener('keydown', e => {
    if (!isOpen() || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, select, textarea')) return;
    if (document.querySelector('.confirm-back.open')) return;
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  });

  // Swipe: the page follows the finger once the move is clearly sideways.
  let x0 = 0, y0 = 0, t0 = 0, dx = 0, mode = null;
  modal.addEventListener('touchstart', e => {
    mode = null;
    if (busy || e.touches.length !== 1 || e.target.closest('input, select, textarea') || inScrollableX(e.target)) return;
    ({ clientX: x0, clientY: y0 } = e.touches[0]);
    t0 = Date.now(); dx = 0; mode = 'wait';
  }, { passive: true });
  modal.addEventListener('touchmove', e => {
    if (!mode || mode === 'scroll') return;
    dx = e.touches[0].clientX - x0;
    const dy = e.touches[0].clientY - y0;
    if (mode === 'wait') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'swipe' : 'scroll';
      if (mode === 'scroll') return;
    }
    const list = currentStepList();
    const edge = !list[stepIndex(list) + (dx < 0 ? 1 : -1)];
    page.style.transform = `translateX(${edge ? dx / 4 : dx}px)`;
    if (edge) dx /= 4;
  }, { passive: true });
  const end = e => {
    if (mode !== 'swipe') { mode = null; return; }
    mode = null;
    const quick = Date.now() - t0 < 300 && Math.abs(dx) > 35;
    if (e.type === 'touchend' && (quick || Math.abs(dx) > 70)) go(dx < 0 ? 1 : -1, dx);
    else { page.style.transform = ''; }
  };
  modal.addEventListener('touchend', end);
  modal.addEventListener('touchcancel', end);
}

function closeModal() {
  stepList = null;
  $('#modal-back').classList.remove('open');
  document.body.style.overflow = '';
}

/* Opens the shared detail modal for a whetstone grit tier. Reuses the knife
   modal layout but with stone-specific fields (no collection reward). */
function openStoneModal(id) {
  const s = state.stoneById[id];
  if (!s) return;

  showAllBlocks();
  setKnifeOnly(false);
  $('#m-discovery').style.display = 'none';
  $('#modal-back .modal').classList.remove('discovered');
  $('#m-best-title').textContent = 'Best For';
  $('#m-specs-title').textContent = 'Specs';

  $('#m-emoji').textContent = s.emoji;
  $('#m-name').innerHTML = `${s.name} <span class="kanji">${s.kanji}</span>`;
  $('#m-role').textContent = s.role;
  $('#m-trans').textContent = `“${s.translation}” · Grit ${s.grit}`;
  $('#m-purpose').textContent = s.purpose;

  $('#m-stats').innerHTML = Object.entries(s.stats).map(([key, val]) => `
    <div class="stat-row">
      <div class="s-label"><span>${key}</span><span>${val}/10</span></div>
      <div class="s-bar"><i style="width:0%" data-w="${val * 10}"></i></div>
    </div>`).join('');

  $('#m-best').innerHTML = s.bestFor.map(t => `<span class="tag">${t}</span>`).join('');
  $('#m-avoid').innerHTML = s.avoid.map(t => `<span class="tag">${t}</span>`).join('');
  // A steel view may have hidden the shared avoid block — restore it.
  $('#m-avoid').closest('.detail-block').style.display = '';

  $('#m-specs').innerHTML = `
    <div class="spec-row"><span class="k">Grit range</span><span class="v">${s.grit}</span></div>
    <div class="spec-row"><span class="k">Tier</span><span class="v">${s.tier}</span></div>
    <div class="spec-row"><span class="k">Stage</span><span class="v">${s.stage}</span></div>
    <div class="spec-row"><span class="k">Preparation</span><span class="v">${s.soak}</span></div>
    <div class="spec-row"><span class="k">Fineness</span><span class="v">${diffDots(s.fineness)}</span></div>`;

  $('#m-tip').textContent = s.tip;

  $('#modal-back').classList.add('open');
  document.body.style.overflow = 'hidden';

  state.modalId = id;
  state.modalKind = 'stone';

  requestAnimationFrame(() => {
    $$('#m-stats .s-bar i').forEach(bar => { bar.style.width = bar.dataset.w + '%'; });
  });

  // first-read reward for studying a whetstone tier
  if (!state.readStones.has(id)) {
    state.readStones.add(id);
    saveProgress();
    addXp(10, `Studied the ${s.name} stone`);
  }
}

/* ---------- Dojo / Quiz ---------- */
const DOJO_MODES = [
  { id: 'all',        label: 'All' },
  { id: 'knife',      label: '🔪 Knives' },
  { id: 'steel',      label: '🔩 Steel' },
  { id: 'sharpening', label: '🪨 Sharpening' },
  { id: 'care',       label: '🧼 Care' }
];

/* Questions available for a given training focus. */
function poolForMode(mode) {
  return state.quiz.filter(q => mode === 'all' || quizCategory(q) === mode);
}

function startQuiz() {
  const mode = state.dojoMode || 'all';
  const modePool = poolForMode(mode);

  // Only draw questions not seen in previous rounds of this focus.
  let unseen = modePool.filter(q => !state.seenQuiz.has(q.scenario));
  // Once every question in the focus has been seen, reset just that focus.
  if (unseen.length === 0) {
    modePool.forEach(q => state.seenQuiz.delete(q.scenario));
    unseen = modePool.slice();
  }
  const pool = shuffle(unseen).slice(0, Math.min(QUIZ_LENGTH, unseen.length));
  state.round = pool.map(q => ({ ...q, options: shuffle(q.options) }));
  pool.forEach(q => state.seenQuiz.add(q.scenario));
  saveProgress();

  state.quizIndex = 0;
  state.quizScore = 0;
  state.curStreak = 0;
  state.quizActive = true;
  state.quizIsDaily = false;
  showTab('dojo');
  renderQuestion();
  $('#dojo').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- Daily Dojo ----------
   Five randomly drawn questions. Completing all five keeps a daily streak
   alive. */
function dailyQuestions() {
  return shuffle(state.quiz).slice(0, DAILY_LENGTH);
}

/* A row of the last 7 days (oldest→today) with weekday initials, green when
   the Daily Dojo was completed that day and red when it was missed. */
function dailyWeekRow() {
  const INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const done = new Set(state.daily.history || []);
  let cells = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    const isDone = done.has(key);
    const isToday = i === 0;
    cells += `<span class="daily-day ${isDone ? 'is-done' : 'is-miss'}${isToday ? ' is-today' : ''}" title="${key}${isDone ? ' · completed' : ''}">${INITIALS[d.getDay()]}</span>`;
  }
  return `<div class="daily-week" aria-label="Daily Dojo last 7 days">${cells}</div>`;
}

function renderDaily() {
  const box = $('#daily-dojo');
  if (!box) return;
  const today = todayKey();
  const doneToday = state.daily.done && state.daily.date === today;
  const streak = currentStreak();

  if (doneToday) {
    box.innerHTML = `
      <div class="daily-done">
        <div class="daily-check">✓</div>
        <div>
          <h4>Today's Daily Dojo is complete</h4>
          <p>You scored <b>${state.daily.score}</b> / ${DAILY_LENGTH}. Come back tomorrow to extend your streak.</p>
          ${dailyWeekRow()}
        </div>
        <div class="daily-streak" title="Current streak">🔥 ${streak}</div>
      </div>`;
    window.renderReminder?.();
    return;
  }

  box.innerHTML = `
    <div class="daily-open">
      <div class="daily-streak" title="Current streak">🔥 ${streak}</div>
      <div class="daily-copy">
        <h4>Five questions. One a day.</h4>
        <p>Finish all ${DAILY_LENGTH} to earn a <b>+${DAILY_BONUS} XP</b> bonus and keep your streak alive.</p>
        ${dailyWeekRow()}
      </div>
      <button class="btn" id="daily-start">Start Daily Dojo</button>
    </div>`;
  $('#daily-start').addEventListener('click', startDaily);
  window.renderReminder?.();
}

function startDaily() {
  const pool = dailyQuestions();
  state.round = pool.map(q => ({ ...q, options: shuffle(q.options) }));
  state.quizIndex = 0;
  state.quizScore = 0;
  state.curStreak = 0;
  state.quizActive = true;
  state.quizIsDaily = true;
  showTab('daily-section');
  renderQuestion();
  $('#dojo').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* A subtle "on a roll" badge shown once two answers land in a row. */
function streakBadge() {
  return state.curStreak >= 2 ? ` <span class="quiz-streak">· 🔥 ${state.curStreak}</span>` : '';
}

/* A short educational takeaway shown after every answer. */
function explainQuestion(q) {
  if (q.why) return q.why;
  const cat = quizCategory(q);
  const correct = acceptedAnswers(q)[0];
  if (cat === 'knife') {
    const k = state.byId[correct];
    if (k) return k.tip || k.purpose;
  }
  return `Remember: ${optionMeta(correct).label}.`;
}

function renderQuestion() {
  const stage = $('#quiz-stage');
  const total = state.round.length;
  const q = state.round[state.quizIndex];

  const segs = state.round.map((_, i) => {
    let cls = '';
    if (i < state.quizIndex) cls = 'done';
    else if (i === state.quizIndex) cls = 'current';
    return `<span class="seg ${cls}"></span>`;
  }).join('');

  const options = q.options.map((opt, i) => {
    const meta = optionMeta(opt);
    const isCorrect = acceptedAnswers(q).includes(opt);
    return `<button class="answer-btn" data-idx="${i}" data-correct="${isCorrect}">
      ${meta.art || `<span class="em">${meta.emoji}</span>`}<span>${meta.label}</span>
    </button>`;
  }).join('');

  stage.innerHTML = `
    <div class="quiz-progress">${segs}</div>
    <div class="scenario-card">
      <div class="q-index">Task ${state.quizIndex + 1} of ${total}</div>
      <div class="q-text">${q.scenario}</div>
    </div>
    <div class="answers" id="answers">${options}</div>
    <div class="quiz-feedback" id="quiz-feedback"></div>
    <div class="quiz-foot">
      <span class="quiz-score">Score: <b>${state.quizScore}</b> / ${total}${streakBadge()}</span>
      ${state.quizIsDaily ? '' : '<button class="btn ghost small" id="quiz-skip">Skip</button>'}
    </div>`;

  $$('#answers .answer-btn').forEach(btn => {
    btn.addEventListener('click', () => answerQuestion(btn));
  });
  // The Daily Dojo has no Skip: its bonus and streak are for answering all five.
  $('#quiz-skip')?.addEventListener('click', nextQuestion);
}

/* After an answer, a tap anywhere in the Dojo goes on to the next question. */
let answeredAt = 0;
let tappedOnAt = 0;
function wireQuizTaps() {
  $('#dojo').addEventListener('click', e => {
    if (!$('#quiz-next') || e.target.closest('button, a')) return;
    if (Date.now() - answeredAt < 400) return;          // a double tap on the answer
    if (String(window.getSelection())) return;           // selecting text to copy
    tappedOnAt = Date.now();
    nextQuestion();
    // Bring the new question into view if the explanation had pushed it up.
    const stage = $('#quiz-stage');
    if (stage.getBoundingClientRect().top < $('#view-dojo .page-tabs').getBoundingClientRect().bottom) stage.scrollIntoView({ block: 'start' });
  });
}

function answerQuestion(chosenBtn) {
  if (Date.now() - tappedOnAt < 350) return;             // a double tap from the question before
  answeredAt = Date.now();
  const q = state.round[state.quizIndex];
  const accepted = acceptedAnswers(q);
  const buttons = $$('#answers .answer-btn');
  buttons.forEach(b => { b.disabled = true; });

  const isCorrect = chosenBtn.dataset.correct === 'true';
  const feedback = $('#quiz-feedback');

  // Track lifetime Dojo accuracy and the correct-answer streak.
  state.dojo.answered++;
  if (isCorrect) {
    state.dojo.correct++;
    state.curStreak++;
    if (state.curStreak > state.dojo.bestStreak) state.dojo.bestStreak = state.curStreak;
  } else {
    state.curStreak = 0;
  }
  saveProgress();

  // Reveal every acceptable answer in green.
  buttons.forEach(b => { if (b.dataset.correct === 'true') b.classList.add('correct'); });

  const correctLabels = accepted.map(a => optionMeta(a).label);
  const explanation = explainQuestion(q);

  let head;
  if (isCorrect) {
    state.quizScore++;
    head = accepted.length > 1
      ? `✓ Correct — ${formatList(correctLabels, 'and')} all work here.`
      : `✓ Correct — ${correctLabels[0]} is the right answer.`;
    addXp(9, 'Correct answer');
  } else {
    chosenBtn.classList.add('wrong');
    head = accepted.length > 1
      ? `✗ Any of ${formatList(correctLabels, 'or')} works here.`
      : `✗ The right answer is ${correctLabels[0]}.`;
  }
  feedback.className = 'quiz-feedback' + (isCorrect ? '' : ' miss');
  feedback.innerHTML =
    `<span class="qf-head">${escapeHtml(head)}</span>` +
    `<span class="qf-why">💡 ${escapeHtml(explanation)}</span>`;

  const foot = $('.quiz-foot');
  const isLast = state.quizIndex === state.round.length - 1;
  foot.innerHTML = `
    <span class="quiz-score">Score: <b>${state.quizScore}</b> / ${state.round.length}${streakBadge()}</span>
    <span class="quiz-tap">Tap anywhere to continue</span>
    <button class="btn small" id="quiz-next">${isLast ? 'See Result' : 'Next Task'}</button>`;
  $('#quiz-next').addEventListener('click', nextQuestion);
}

function nextQuestion() {
  if (state.quizIndex < state.round.length - 1) {
    state.quizIndex++;
    renderQuestion();
  } else {
    finishQuiz();
  }
}

function finishQuiz() {
  state.quizActive = false;
  const total = state.round.length;
  const score = state.quizScore;
  const pct = total ? score / total : 0;
  const isDaily = state.quizIsDaily;

  // Record the round in lifetime Dojo statistics.
  state.dojo.rounds++;
  if (score > state.dojo.best) state.dojo.best = score;
  if (pct === 1) state.dojo.perfect++;

  let bonusNote = '';
  if (isDaily) {
    // Mark today's Daily Dojo complete and update the streak.
    const today = todayKey();
    // `done` may still be true from a previous day — only skip if it was today.
    const alreadyDoneToday = state.daily.done && state.daily.date === today;
    state.daily.date = today;
    state.daily.score = score;
    if (!alreadyDoneToday) {
      state.daily.done = true;
      // Continue the streak if yesterday was completed, otherwise restart.
      state.daily.streak = (state.daily.lastDate === yesterdayKey())
        ? (state.daily.streak || 0) + 1
        : 1;
      state.daily.lastDate = today;
      if (!Array.isArray(state.daily.history)) state.daily.history = [];
      if (!state.daily.history.includes(today)) state.daily.history.push(today);
      addXp(DAILY_BONUS, 'Daily Dojo complete');
      bonusNote = `<br />+${DAILY_BONUS} XP daily bonus · 🔥 ${state.daily.streak}-day streak`;
    }
  }
  if (pct === 1) addXp(12, 'Perfect round');
  saveProgress();
  checkAchievements();

  let title, emoji, note;
  if (pct === 1) { title = 'Flawless — Itamae!'; emoji = '🏯'; note = 'A perfect run.'; }
  else if (pct >= 0.75) { title = 'Sharp instincts.'; emoji = '🍣'; note = 'A confident grasp of the codex.'; }
  else if (pct >= 0.5) { title = 'Coming along.'; emoji = '🔪'; note = 'Solid basics — a little more practice.'; }
  else { title = 'Keep training.'; emoji = '🌱'; note = 'Revisit the codex and try again.'; }

  const modeLabel = isDaily
    ? 'the Daily Dojo'
    : (DOJO_MODES.find(m => m.id === (state.dojoMode || 'all')) || DOJO_MODES[0]).label;

  $('#quiz-stage').innerHTML = `
    <div class="quiz-result">
      <div class="rank-emoji">${emoji}</div>
      <h4>${title}</h4>
      <p>${note}<br />You scored <b>${score}</b> of <b>${total}</b> in <b>${modeLabel}</b>.${bonusNote}</p>
      <div class="quiz-result-actions">
        <button class="btn" id="quiz-restart">Train Again</button>
        <button class="btn ghost" id="quiz-change">Change Focus</button>
      </div>
    </div>`;
  $('#quiz-restart').addEventListener('click', startQuiz);
  $('#quiz-change').addEventListener('click', () => {
    state.quizIsDaily = false;
    showTab('dojo');
    renderDojoIntro();
  });
  layoutDojo();

  renderDaily();
  renderDashboard();
}

function renderDojoIntro() {
  const mode = state.dojoMode || 'all';
  const modes = DOJO_MODES.map(m => {
    const count = poolForMode(m.id).length;
    return `<button class="dojo-mode-chip ${m.id === mode ? 'active' : ''}" data-mode="${m.id}">${m.label}<span class="m-count">${count}</span></button>`;
  }).join('');
  const focusNote = mode === 'knife' ? 'matching knives to the right task'
    : mode === 'steel' ? 'knife steels and how they behave'
    : mode === 'sharpening' ? 'whetstone grits and sharpening stages'
    : mode === 'care' ? 'cleaning, storage, and knife care'
    : 'knives, whetstone grits, strops, and knife care';

  $('#quiz-stage').innerHTML = `
    <div class="quiz-result">
      <div class="rank-emoji">🥢</div>
      <h4>Ready to test your eye?</h4>
      <p>Choose a focus, then take on up to ${QUIZ_LENGTH} tasks on ${focusNote}. Answers earn XP and rank you up.</p>
      <div class="dojo-modes" id="dojo-modes">${modes}</div>
      <button class="btn" id="quiz-begin">Begin Training</button>
    </div>`;

  $$('#dojo-modes .dojo-mode-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.dojoMode = chip.dataset.mode;
      saveProgress();
      renderDojoIntro();
    });
  });
  $('#quiz-begin').addEventListener('click', startQuiz);
}

/* ---------- The Greater Codex (library) ----------
   A reference archive of the wider Japanese knife world, grouped by the
   job each family is built for. Rendered as native <details> accordions so
   each family can be expanded on demand. Types already featured in the
   Codex above are tagged so the two views connect. */
const LIBRARY = [
  {
    title: 'The All-Rounders',
    kanji: '万能',
    emoji: '🔪',
    blurb: 'Do-everything blades built for meat, fish and vegetables alike — the backbone of most kitchens.',
    items: [
      { name: 'Gyuto', kanji: '牛刀', jp: 'Cow Sword', note: 'The Western chef\'s knife reimagined in Japan. A curved belly and fine tip make it the ultimate do-everything blade.' },
      { name: 'Santoku', kanji: '三徳', jp: 'Three Virtues', note: 'Meat, fish and vegetables in one compact, flat-profiled home knife made for clean push-cuts.' },
      { name: 'Bunka', kanji: '文化', jp: 'Culture', note: 'A stylish all-rounder crowned with a reverse-tanto K-tip for precise scoring and detail work.' },
      { name: 'Kiritsuke', kanji: '切付', jp: 'To Cut and Mark', note: 'The angular hybrid of slicer and vegetable knife — traditionally single-bevelled and carried as a head chef\'s badge of rank.' },
      { name: 'Kiritsuke Gyuto', kanji: '切付牛刀', jp: 'Kiritsuke-Tipped Cow Sword', note: 'A double-bevel gyuto wearing the sword-like kiritsuke tip: everyday versatility with a dramatic point.' },
      { name: 'Kengata', kanji: '剣型', jp: 'Sword Shape', note: 'A gyuto or santoku reshaped with a bold, pointed reverse-tanto tip for extra control at the point.' },
      { name: 'Funayuki', kanji: '舟行', jp: 'Going Aboard', note: 'The fisherman\'s all-purpose knife: a slim, deba-like blade thin enough to handle both fish and vegetables at sea.' },
      { name: 'Hakata Bocho', kanji: '博多包丁', jp: 'Hakata Knife', note: 'The home knife of Hakata in Kyushu: a bunka relative with a triangular nose and a curved spine.' }
    ]
  },
  {
    title: 'The Vegetable Blades',
    kanji: '野菜',
    emoji: '🥬',
    blurb: 'Straight, flat edges tuned for clean, single-motion cuts through produce.',
    items: [
      { name: 'Nakiri', kanji: '菜切', jp: 'Vegetable Cutter', note: 'A straight, rectangular double-bevel blade that drops clean through vegetables in a single push.' },
      { name: 'Usuba', kanji: '薄刃', jp: 'Thin Blade', note: 'The professional\'s single-bevel vegetable knife, prized for paper-thin katsuramuki peeling.' },
      { name: 'Kamagata Usuba', kanji: '鎌形薄刃', jp: 'Sickle-Shaped Thin Blade', note: 'The Kansai-region usuba. Its spine curves down to the edge like a sickle, giving the flat blade a tip for finer work.' },
      { name: 'Mukimono', kanji: '剥き物', jp: 'Decorative Peeling', note: 'A small cousin of the usuba with a sharply angled point, made for carving vegetable garnishes and decorations.' },
      { name: 'Kawamuki', kanji: '皮剥き', jp: 'Peeling', note: 'A small, nimble blade dedicated to peeling the skin from fruit and vegetables.' },
      { name: 'Negikiri', kanji: '葱切', jp: 'Scallion Cutter', note: 'A slim, single-bevel blade with a curved edge and a square tip, made for cutting long onions into fine rings and strands.' },
      { name: 'Suikakiri', kanji: '西瓜切', jp: 'Watermelon Cutter', note: 'A long, thin rectangular blade, like a stretched nakiri, that crosses a whole watermelon in one cut.' }
    ]
  },
  {
    title: 'Small & Utility',
    kanji: '小型',
    emoji: '🔪',
    blurb: 'Nimble, short blades for in-hand work and jobs too fine for a full-size knife.',
    items: [
      { name: 'Petty', kanji: 'ペティ', jp: 'Petite', note: 'The nimble sidekick for peeling, trimming and detail too fine for a full-size blade.' },
      { name: 'Ko-Bunka', kanji: '小文化', jp: 'Small Bunka', note: 'A pocket-sized bunka: the K-tip precision of its big sibling in a petty-length blade.' },
      { name: 'Ko-Santoku', kanji: '小三徳', jp: 'Small Santoku', note: 'A compact three-virtue knife, ideal for smaller hands and lighter prep.' },
      { name: 'Ko-Gyuto', kanji: '小牛刀', jp: 'Small Cow Sword', note: 'A short chef\'s knife that bridges the gap between a petty and a full gyuto.' },
      { name: 'Kurimuki', kanji: '栗むき', jp: 'Chestnut Peeler', note: 'A very short, stiff blade for peeling chestnuts, and handy for shaping fruit and small vegetables.' }
    ]
  },
  {
    title: 'Fish Butchery · the Deba Family',
    kanji: '出刃',
    emoji: '🐟',
    blurb: 'Thick, heavy single-bevel blades that fillet fish and chop through heads and small bones.',
    items: [
      { name: 'Deba', kanji: '出刃', jp: 'Pointed Carver', note: 'A thick, heavy single-bevel blade built to fillet fish and chop through heads and small bones.' },
      { name: 'Hon-Deba', kanji: '本出刃', jp: 'True Deba', note: 'The full-weight, standard deba — the benchmark of the family.' },
      { name: 'Ai-Deba', kanji: '相出刃', jp: 'Intermediate Deba', note: 'A lighter, thinner deba that trades brute weight for nimbler filleting.' },
      { name: 'Ko-Deba', kanji: '小出刃', jp: 'Small Deba', note: 'A pint-sized deba for breaking down small fish with control.' },
      { name: 'Mioroshi Deba', kanji: '身卸出刃', jp: 'Filleting Deba', note: 'Longer and slimmer than a hon-deba, it both butchers and slices in one blade.' },
      { name: 'Funayuki Deba', kanji: '舟行出刃', jp: 'Boat Deba', note: 'A deba-shaped funayuki: light enough for fine work, sturdy enough for small bones.' },
      { name: 'Ajikiri', kanji: '鯵切', jp: 'Horse-Mackerel Cutter', note: 'A tiny deba sized precisely for aji and other small fish.' },
      { name: 'Yo-Deba', kanji: '洋出刃', jp: 'Western Deba', note: 'A heavy deba with a double-bevel edge and a Western handle, made for tougher jobs like chicken, crab and lobster.' },
      { name: 'Saikachi Deba', kanji: 'サイカチ出刃', jp: 'Saikachi Deba', note: 'A fishmonger\'s deba with a flat, blunt tip, so the roe can be taken out without piercing it.' }
    ]
  },
  {
    title: 'Sashimi Slicers · the Yanagiba Family',
    kanji: '刺身',
    emoji: '🍣',
    blurb: 'Long, single-bevel blades that render raw fish in one flawless pull-stroke.',
    items: [
      { name: 'Yanagiba', kanji: '柳刃', jp: 'Willow Blade', note: 'The long, single-bevel sashimi slicer that renders raw fish in one flawless pull-stroke.' },
      { name: 'Takohiki', kanji: '蛸引', jp: 'Octopus Puller', note: 'The Kanto-style slicer with a squared-off tip, favoured for octopus and sashimi.' },
      { name: 'Fuguhiki', kanji: '河豚引', jp: 'Pufferfish Puller', note: 'A thinner, more flexible yanagiba for slicing fugu translucently thin.' },
      { name: 'Sakimaru Takohiki', kanji: '先丸蛸引', jp: 'Round-Tipped Octopus Puller', note: 'A takohiki finished with an elegant rounded sword tip; a premium sashimi blade.' },
      { name: 'Kensaki Yanagiba', kanji: '剣先柳刃', jp: 'Sword-Tip Willow Blade', note: 'The Kansai yanagiba capped with a kiritsuke-style pointed tip.' },
      { name: 'Sushikiri', kanji: '寿司切', jp: 'Sushi Cutter', note: 'A long blade with an evenly curved edge that rocks through sushi rolls and pressed sushi. Popular in Kansai.' }
    ]
  },
  {
    title: 'Great Fish & Regional Specialists',
    kanji: '専門',
    emoji: '🐡',
    blurb: 'Rare, often enormous blades built for a single fish, technique or region.',
    items: [
      { name: 'Magurokiri', kanji: '鮪切', jp: 'Tuna Cutter', note: 'A long blade for portioning large cuts of tuna.' },
      { name: 'Maguro Bocho', kanji: '鮪包丁', jp: 'Tuna Knife', note: 'An enormous, sometimes two-metre blade used to break down whole tuna at market.' },
      { name: 'Oroshi Hocho', kanji: '卸包丁', jp: 'Filleting Knife', note: 'A giant single-stroke slicer for filleting very large fish.' },
      { name: 'Hancho Hocho', kanji: '半丁包丁', jp: 'Half-Length Knife', note: 'A long tuna knife, shorter than the oroshi, for sectioning big fish.' },
      { name: 'Unagisaki', kanji: '鰻裂き', jp: 'Eel Splitter', note: 'A specialist for splitting and boning slippery eel — with a distinct style for each region.' },
      { name: 'Edo Unagisaki', kanji: '江戸鰻裂き', jp: 'Tokyo Eel Splitter', note: 'The Tokyo style: a long straight blade cut off at an angle, with the sharp point up at the spine.' },
      { name: 'Osaka Unagisaki', kanji: '大阪鰻裂き', jp: 'Osaka Eel Splitter', note: 'The Osaka style: one straight bar of steel with an angled tip and no separate handle.' },
      { name: 'Kyoto Unagisaki', kanji: '京都鰻裂き', jp: 'Kyoto Eel Splitter', note: 'The Kyoto style: short, tall and heavy, more like a tiny cleaver than an eel knife.' },
      { name: 'Nagoya Unagisaki', kanji: '名古屋鰻裂き', jp: 'Nagoya Eel Splitter', note: 'The Nagoya style: a short, narrow blade with a squared-off end.' },
      { name: 'Hamo-kiri', kanji: '鱧切', jp: 'Pike-Conger Cutter', note: 'A heavy, square blade for honekiri — scoring the many fine bones of pike conger.' },
      { name: 'Katsuo Hocho', kanji: '鰹包丁', jp: 'Bonito Knife', note: 'Shaped for cleanly slicing skipjack tuna and bonito.' },
      { name: 'Kujira Hocho', kanji: '鯨包丁', jp: 'Whale Knife', note: 'A big, broad blade that sweeps up at the tip, with a long handle. Made for whale, and also used on tuna and other large fish.' },
      { name: 'Sakekiri', kanji: '鮭切', jp: 'Salmon Cutter', note: 'A wide but thin blade, shaped much like a deba, for cutting up whole salmon.' },
      { name: 'Kaniwari', kanji: '蟹割', jp: 'Crab Splitter', note: 'A heavy deba for cutting through crab shell, also sold as kanisaki deba. The edge is ground on the opposite side from a normal deba, so it stays out of the meat.' },
      { name: 'Dojosaki', kanji: 'どじょう裂', jp: 'Loach Splitter', note: 'A small, thin cousin of the Tokyo eel knife for opening loach and conger eel. Also called anagosaki.' },
      { name: 'Ikasaki', kanji: 'イカサキ', jp: 'Squid Splitter', note: 'A small knife with a rounded spine for opening and cleaning squid.' },
      { name: 'Tarasaki', kanji: '鱈裂き', jp: 'Cod Splitter', note: 'A cod specialist with a notch at the heel, so the hand can grip close to the blade.' },
      { name: 'Kaimuki', kanji: '貝剥', jp: 'Shellfish Opener', note: 'A small blade for opening scallops, oysters and other shellfish. It has many regional shapes.' },
      { name: 'Gishiki Bocho', kanji: '儀式包丁', jp: 'Ceremonial Knife', note: 'Used in a ritual where the cook fillets a fish with only this knife and long chopsticks, never touching it by hand.' }
    ]
  },
  {
    title: 'Meat, Poultry & Boning',
    kanji: '精肉',
    emoji: '🍖',
    blurb: 'Stiff boning knives and long carving blades for working with meat.',
    items: [
      { name: 'Honesuki', kanji: '骨スキ', jp: 'Bone Remover', note: 'A stiff, triangular knife for boning poultry around the joints.' },
      { name: 'Garasuki', kanji: 'ガラスキ', jp: 'Poultry Boner', note: 'A larger, heavier honesuki for breaking down whole birds.' },
      { name: 'Hankotsu', kanji: 'はんこつ', jp: 'Butcher\'s Boning Knife', note: 'A narrow, stiff boning knife with a thick spine, first made for cutting beef from hanging carcasses.' },
      { name: 'Sujihiki', kanji: '筋引', jp: 'Sinew Slicer', note: 'The double-bevel carving knife for long, clean strokes through cooked and raw meat.' },
      { name: 'Chukabocho', kanji: '中華包丁', jp: 'Chinese Knife', note: 'The Japanese take on the Chinese cleaver, light enough for endless vegetable work.' },
      { name: 'Reito Hocho', kanji: '冷凍包丁', jp: 'Frozen Knife', note: 'A tough, often serrated blade made to saw through frozen foods.' }
    ]
  },
  {
    title: 'Noodles, Dough & Sweets',
    kanji: '製麺・菓子',
    emoji: '🍜',
    blurb: 'Tall, straight blades for slicing rolled dough, noodles and confections.',
    items: [
      { name: 'Menkiri', kanji: '麺切', jp: 'Noodle Cutter', note: 'A tall, straight blade that slices rolled dough into even noodles.' },
      { name: 'Sobakiri', kanji: '蕎麦切', jp: 'Soba Cutter', note: 'A heavy rectangular knife for cutting buckwheat soba by hand.' },
      { name: 'Udonkiri', kanji: '饂飩切', jp: 'Udon Cutter', note: 'A close cousin of the sobakiri, sized for thick udon.' },
      { name: 'Mochikiri', kanji: '餅切', jp: 'Mochi Cutter', note: 'A curved blade with a handle at each end. You rock it with both hands to press through firm rice cake. One-handed versions exist too.' },
      { name: 'Pankiri', kanji: 'パン切', jp: 'Bread Knife', note: 'The Japanese serrated bread knife.' },
      { name: 'Kashikiri', kanji: '菓子切', jp: 'Confection Cutter', note: 'A fine blade for slicing delicate wagashi and sweets.' }
    ]
  },
  {
    title: 'Western Kitchen Knives',
    kanji: '洋包丁',
    region: 'western',
    emoji: '🍽️',
    blurb: 'European and American classics for everyday cooking, from the chef\'s knife to the bread knife.',
    items: [
      { name: 'French Chef\'s Knife', kanji: '', jp: 'Couteau de chef', note: 'A fairly straight edge that rises near the tip, in a slim and light blade. Good for slicing, and the shape behind the gyuto.' },
      { name: 'German Chef\'s Knife', kanji: '', jp: 'Kochmesser', note: 'Wider and heavier, with a deep, continuous curve made for rocking through herbs and vegetables.' },
      { name: 'Utility Knife', kanji: '', jp: 'The In-Between', note: 'Between a chef\'s knife and a paring knife in size, for sandwiches, fruit and smaller cuts of meat.' },
      { name: 'Paring Knife', kanji: '', jp: 'Couteau d\'office', note: 'A short, pointed blade for peeling, trimming and other work in the hand.' },
      { name: 'Bird\'s Beak Knife', kanji: '', jp: 'Bec d\'oiseau', note: 'A tiny blade that curves down like a beak, following round vegetables when peeling or turning them. Also called a tourné knife.' },
      { name: 'Sheep\'s Foot Paring Knife', kanji: '', jp: 'Straight-Edged Parer', note: 'A paring knife with a straight edge and a dropped tip, neat for small cuts flat on the board.' },
      { name: 'Tomato Knife', kanji: '', jp: 'Couteau à tomates', note: 'A small, finely serrated blade that bites through tomato skin without squashing the inside.' },
      { name: 'Bread Knife', kanji: '', jp: 'Brotmesser', note: 'A long serrated blade that saws through a hard crust and leaves the soft crumb whole.' },
      { name: 'Offset Bread Knife', kanji: '', jp: 'Deli Knife', note: 'A bread knife with the handle set above the blade, so your knuckles stay clear of the board.' },
      { name: 'Carving Knife', kanji: '', jp: 'Tranchelard', note: 'A long, narrow, pointed blade for even slices of roast meat and poultry.' },
      { name: 'Steak Knife', kanji: '', jp: 'Couteau à steak', note: 'The sharp one at the table: small, pointed, and either serrated or plain.' }
    ]
  },
  {
    title: 'Western Butchery & Specialists',
    kanji: '西洋専門',
    region: 'western',
    emoji: '🥩',
    blurb: 'Blades for meat, fish, cheese and shellfish from the Western kitchen.',
    items: [
      { name: 'Boning Knife', kanji: '', jp: 'Couteau à désosser', note: 'A narrow, pointed blade for working around bones. Stiff versions suit beef and pork, flexible ones suit poultry and fish.' },
      { name: 'Fillet Knife', kanji: '', jp: 'Filet de sole', note: 'A thin, very flexible blade that bends along the backbone and slides between fish and skin.' },
      { name: 'Breaking Knife', kanji: '', jp: 'Carcass Breaker', note: 'A curved butcher\'s blade for dividing a carcass into large cuts.' },
      { name: 'Cimeter', kanji: '', jp: 'Scimitar Steak Knife', note: 'A long, upswept blade that cuts steaks from large pieces of meat in one sweep.' },
      { name: 'Butcher Knife', kanji: '', jp: 'Couteau de boucher', note: 'A broad, heavy blade with a curved edge for portioning big pieces of meat.' },
      { name: 'Meat Cleaver', kanji: '', jp: 'Couperet', note: 'A thick, heavy blade that uses its weight to chop through bone. Not to be confused with the thin Chinese cleaver.' },
      { name: 'Ham Slicer', kanji: '', jp: 'Cuchillo jamonero', note: 'A long, narrow, flexible blade for shaving thin slices from a whole cured ham.' },
      { name: 'Salmon Slicer', kanji: '', jp: 'Couteau à saumon', note: 'A long, thin, round-tipped blade, often with hollows along the side so smoked salmon doesn\'t stick.' },
      { name: 'Cheese Knife', kanji: '', jp: 'Couteau à fromage', note: 'Often has holes in the blade so soft cheese lets go, and a forked tip for serving.' },
      { name: 'Oyster Knife', kanji: '', jp: 'Couteau à huîtres', note: 'A short, thick, blunt-edged blade that pries the shell open instead of cutting it.' },
      { name: 'Mezzaluna', kanji: '', jp: 'Half Moon', note: 'An Italian curved blade with a handle at each end, rocked back and forth over herbs.' }
    ]
  }
];

/* Build an index of every Greater Codex knife that isn't already one of the
   ten featured knives, giving each a stable id so it can be discovered. */
function buildLibraryIndex() {
  const codexByName = new Map(state.knives.map(k => [k.name.toLowerCase(), k.id]));
  state.libById = {};
  LIBRARY.forEach(g => {
    g.items.forEach(it => {
      const featuredId = codexByName.get(it.name.toLowerCase()) || null;
      it._featuredId = featuredId;
      it._family = g.title;
      it._region = g.region || 'japanese';
      it._emoji = g.emoji;
      if (featuredId) {
        it._id = featuredId;
      } else {
        const slug = 'lib-' + it.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        it._id = slug;
        state.libById[slug] = it;
      }
    });
  });
}

/* Total number of discoverable knives: the ten featured + every other blade
   in the Greater Codex. */
function totalKnives() {
  return state.knives.length + Object.keys(state.libById).length;
}
/* How many of those the user has discovered so far. */
function discoveredKnives() {
  return state.collected.size + state.libDiscovered.size;
}

/* How many knives the user has marked as owned in their Knife Roll (counts
   every entry, so a knife owned twice counts twice). */
function ownedKnives() {
  return Object.values(state.roll)
    .reduce((n, arr) => n + (Array.isArray(arr) ? arr.length : 0), 0);
}

/* Record the most recently discovered knife for the Home dashboard. */
function noteDiscovery(emoji, name) {
  state.recent = { emoji, name };
}

/* Fire the codex-complete toast once every knife has been discovered. */
function maybeCollectionComplete() {
  if (discoveredKnives() === totalKnives()) {
    setTimeout(() => toast('🏯 Codex complete — every knife discovered!'), 400);
  }
}

/* All / Japanese / Western buttons above the Greater Codex and Steel Codex. */
const REGIONS = [['all', 'All'], ['japanese', 'Japanese'], ['western', 'Western']];
const inRegion = (x, region) => region === 'all' || (x.region || 'japanese') === region;
function renderRegionChips(sel, current, onPick) {
  const box = $(sel);
  if (!box) return;
  box.innerHTML = REGIONS.map(([id, label]) =>
    `<button type="button" class="chip ${id === current ? 'active' : ''}" data-region="${id}" aria-pressed="${id === current}">${label}</button>`).join('');
  $$('.chip', box).forEach(c => c.addEventListener('click', () => {
    onPick(c.dataset.region);
    $(`${sel} [data-region="${c.dataset.region}"]`)?.focus();
  }));
}

/* The drawing of a knife, or its kanji where there is no drawing yet. */
function libArt(id, cls = '', inSet = false) {
  const art = anyKnifeArt(id, cls, inSet);
  if (art) return inSet ? `<span class="lib-art">${art}</span>` : art;
  const it = state.libById[id];
  return `<span class="${inSet ? 'lib-art ' : ''}no-art" aria-hidden="true">${cls === 'unknown' || !it || !it.kanji ? '刃' : it.kanji[0]}</span>${inSet ? '' : '<span class="no-art-note">No drawing yet</span>'}`;
}

/* The knives of one family drawn to the same scale, in the detail window. */
function renderSizes(id) {
  const block = $('#block-sizes');
  const set = id && artSet(id);
  const members = set ? setMembers(set).sort((a, b) => artLength(b) - artLength(a)) : [];
  block.style.display = members.length > 1 ? '' : 'none';
  if (members.length < 2) return;
  $('#m-sizes').innerHTML = members.map(m => {
    const featured = !!state.byId[m];
    const it = featured ? state.byId[m] : state.libById[m];
    if (!it) return '';
    const found = featured ? state.collected.has(m) : state.libDiscovered.has(m);
    return `
      <button type="button" class="size-row${m === id ? ' is-this' : ''}" data-id="${m}"${m === id ? ' aria-current="true"' : ''}>
        ${anyKnifeArt(m, found || m === id ? '' : 'unknown', true)}
        <span><b>${found || m === id ? it.name : 'Undiscovered'}</b> ${m === 'lib-osaka-unagisaki' ? '' : `${artLength(m)} mm blade`}</span>
      </button>`;
  }).join('');
  $$('#m-sizes .size-row').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.id === state.modalId) return;
    if (state.byId[b.dataset.id]) openModal(b.dataset.id);
    else openLibraryModal(b.dataset.id);
    $('#modal-back .modal').scrollTop = 0;
  }));
}

function renderLibrary() {
  renderRegionChips('#library-regions', state.libraryRegion, v => { state.libraryRegion = v; renderLibrary(); });
  const box = $('#library');
  if (!box) return;
  const codexNames = new Set(state.knives.map(k => k.name.toLowerCase()));
  const q = state.librarySearch.trim().toLowerCase();

  // Remember which folders are currently open so re-rendering after a
  // discovery keeps them expanded — makes it easy to click the next blade.
  const openGroups = new Set(
    $$('.lib-group[open]', box).map(g => g.dataset.lib)
  );

  // Filter families/items by the archive search. A family whose title matches
  // keeps all its blades; otherwise only matching blades are shown.
  const groups = LIBRARY.filter(g => inRegion(g, state.libraryRegion)).map(g => {
    const groupMatch = !q || [g.title, g.kanji, g.blurb].join(' ').toLowerCase().includes(q);
    const items = groupMatch
      ? g.items
      : g.items.filter(it => [it.name, it.kanji, it.jp, it.note].join(' ').toLowerCase().includes(q));
    return { g, items };
  }).filter(entry => entry.items.length > 0);

  if (!groups.length) {
    box.innerHTML = `<p class="empty-state">No blades in the archive match <b>“${escapeHtml(state.librarySearch.trim())}”</b>.</p>`;
    return;
  }

  box.innerHTML = groups.map(({ g, items }) => {
    const itemsHtml = items.map(it => {
      const inCodex = codexNames.has(it.name.toLowerCase());
      const found = it._featuredId
        ? state.collected.has(it._featuredId)
        : state.libDiscovered.has(it._id);

      if (!found) {
        // Undiscovered — mirror the locked cards of the Knife Codex.
        return `
        <button type="button" class="lib-item locked" data-lib-id="${it._id}" data-featured="${it._featuredId ? '1' : ''}" title="Undiscovered — tap to reveal">
          ${libArt(it._id, 'unknown', true)}
          <div class="lib-item-head">
            <span class="lib-name lib-locked-name">Undiscovered <span class="lib-kanji">秘</span></span>
            <span class="lib-badge lib-lock">🔒</span>
          </div>
          <div class="lib-trans">? ? ?</div>
          <p class="lib-note">Tap to inspect this blade and add it to your codex.</p>
        </button>`;
      }

      return `
        <button type="button" class="lib-item found${inCodex ? ' in-codex' : ''}" data-lib-id="${it._id}" data-featured="${it._featuredId ? '1' : ''}">
          ${libArt(it._id, '', true)}
          <div class="lib-item-head">
            <span class="lib-name">${it.name} <span class="lib-kanji">${it.kanji}</span></span>
            ${inCodex ? '<span class="lib-badge">★ In the Codex</span>'
              : '<span class="lib-badge lib-found">✓ Discovered</span>'}
          </div>
          <div class="lib-trans">${it.jp}</div>
          <p class="lib-note">${it.note}</p>
        </button>`;
    }).join('');

    // Expand families automatically while searching, and keep any folder that
    // was already open so discovering a blade doesn't collapse it.
    const open = q || openGroups.has(g.title);
    return `
      <details class="lib-group" data-lib="${g.title}"${open ? ' open' : ''}>
        <summary>
          <span class="lib-g-em" lang="ja" aria-hidden="true">${g.kanji[0]}</span>
          <span class="lib-g-text">
            <span class="lib-g-title">${g.title}</span>
            <span class="lib-g-blurb">${g.blurb}</span>
          </span>
          <span class="lib-g-count">${items.length}</span>
          <span class="lib-chev" aria-hidden="true">⌄</span>
        </summary>
        <div class="lib-items">${itemsHtml}</div>
      </details>`;
  }).join('');

  $$('.lib-group', box).forEach(group => {
    group.addEventListener('toggle', () => {
      if (!group.open) return;
      const key = group.dataset.lib;
      if (state.readLibrary.has(key)) return;
      state.readLibrary.add(key);
      saveProgress();
      addXp(12, 'Read the Greater Codex');
    });
  });

  $$('.lib-item', box).forEach(item => {
    item.addEventListener('click', () => {
      const id = item.dataset.libId;
      stepThrough($$('#library .lib-item'), x => ({ kind: x.dataset.featured ? 'knife' : 'library', id: x.dataset.libId }));
      if (item.dataset.featured) openModal(id);
      else openLibraryModal(id);
    });
  });
}

/* ---------- View router ---------- */
const VIEWS = ['home', 'codex', 'dojo', 'learn', 'game', 'profile'];

/* Switch the active top-level view and lazily (re)render its dynamic content. */
/* Every page but Home shows one section at a time, picked with the tabs at its
   top. A tab is named after the section it opens; a page can add sections. */
const PAGE_TABS = {
  codex: ['codex', 'library-section', 'steel-section', 'compare'],
  dojo: ['daily-section', 'dojo'],
  learn: ['wizard-section', 'fixit-section', 'anatomy-section', 'finish-section', 'build-section', 'vs-section'],
  profile: ['profile-section', 'leaderboard-section', 'achievements-section', 'roll-section']
};
const pageOf = id => Object.keys(PAGE_TABS).find(p => PAGE_TABS[p].includes(id));
const activeTab = page => PAGE_TABS[page].find(t => document.getElementById(`tab-${t}`).classList.contains('is-active'));

function showTab(id) {
  const page = pageOf(id);
  PAGE_TABS[page].forEach(t => {
    const on = t === id;
    document.getElementById(t).hidden = !on;
    const tab = document.getElementById(`tab-${t}`);
    tab.classList.toggle('is-active', on);
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  });
  if (page === 'profile') $('#ranks-section').hidden = id !== 'profile-section';
  if (page === 'dojo') layoutDojo();
}

/* Daily Dojo and Training share one quiz box. A daily run, and its result, is
   shown under the Daily Dojo tab. */
const dailyRunning = () => state.quizIsDaily && state.quizActive;
function layoutDojo() {
  const daily = activeTab('dojo') === 'daily-section';
  const run = daily && state.quizIsDaily;
  $('#dojo').hidden = daily && !run;
  $('#daily-section').hidden = !daily || dailyRunning();
  $('#view-dojo').classList.toggle('is-daily-run', run);
  $('#dojo-title').textContent = run ? 'Daily Dojo' : 'The Dojo';
  $('#dojo-sub').hidden = run;
}
/* Put the quiz box back to Training once a daily result has been seen. */
function clearDailyResult() {
  if (!state.quizIsDaily || state.quizActive) return;
  state.quizIsDaily = false;
  renderDojoIntro();
  layoutDojo();
}

/* Open a page on one of its sections. */
function openTab(id) {
  // Don't hide a daily run that is under way.
  if (!(id === 'dojo' && dailyRunning())) showTab(id);
  switchView(pageOf(id));
}

function wirePageTabs() {
  const pick = async id => {
    if (id === 'dojo' && dailyRunning()) {
      const leave = await confirmDialog({
        emoji: '🥢', title: 'Leave the Daily Dojo?',
        message: 'You will start again from the first question.',
        confirmText: 'Leave', cancelText: 'Keep going'
      });
      if (!leave) return false;
      state.quizActive = false;
    }
    if (pageOf(id) === 'dojo') clearDailyResult();
    showTab(id);
    window.scrollTo({ top: 0, behavior: 'instant' });
    return true;
  };
  $$('.page-tabs').forEach(bar => $$('.page-tab', bar).forEach((tab, i, all) => {
    tab.addEventListener('click', () => pick(tab.dataset.tab));
    tab.addEventListener('keydown', async e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = all[(to + all.length) % all.length];
      if (await pick(next.dataset.tab)) next.focus({ preventScroll: true });
    });
  }));
  document.addEventListener('codex:saved', updateTabNotes);
  updateTabNotes();
  // On a computer the menu sticks below the top bar and the tabs below the menu,
  // whatever their height.
  const bar = $('.topbar');
  const nav = $('.mainnav');
  const fit = () => {
    const root = document.documentElement.style;
    root.setProperty('--topbar-h', `${bar.offsetHeight}px`);
    root.setProperty('--nav-h', `${nav.offsetHeight}px`);
  };
  fit();
  if ('ResizeObserver' in window) [bar, nav].forEach(el => new ResizeObserver(fit).observe(el));
}

function switchView(name) {
  if (!VIEWS.includes(name)) name = 'home';
  state.view = name;

  $$('.view').forEach(v => {
    const on = v.dataset.view === name;
    v.hidden = !on;
    v.classList.toggle('is-active', on);
  });
  $$('.navlink').forEach(b => {
    const on = b.dataset.nav === name;
    b.classList.toggle('is-active', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });

  if (name === 'home') renderDashboard();
  if (name === 'codex') renderSteelGrid();
  if (name === 'dojo') { clearDailyResult(); renderDaily(); }
  if (name === 'learn') { renderWizard(); renderFixit(); renderAnatomy(); renderFinishes(); renderBuilds(); renderVs(); }
  if (name === 'profile') { renderProfile(); loadLeaderboard(); }

  window.scrollTo({ top: 0, behavior: 'instant' });
  document.dispatchEvent(new Event('codex:view'));   // game.js starts and stops
}

function wireNav() {
  $$('.navlink').forEach(b => b.addEventListener('click', () => switchView(b.dataset.nav)));
}

/* True if the touch began inside a horizontally scrollable region (so a sideways
   drag there scrolls content instead of flipping the page). */
function inScrollableX(el) {
  while (el && el.nodeType === 1 && el !== document.body) {
    if (el.scrollWidth - el.clientWidth > 4) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
    el = el.parentElement;
  }
  return false;
}

/* Swipe left/right anywhere on the views to move to the next/previous page. */
function wireSwipeNav() {
  const main = document.querySelector('.views');
  if (!main) return;
  let startX = 0, startY = 0, startT = 0, tracking = false;

  main.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || state.view === 'game' || inScrollableX(e.target)) { tracking = false; return; }
    const t = e.touches[0];
    startX = t.clientX; startY = t.clientY; startT = Date.now(); tracking = true;
  }, { passive: true });

  main.addEventListener('touchend', e => {
    if (!tracking) return;
    tracking = false;
    if (document.body.classList.contains('gated')) return;     // sign-in gate
    if (document.querySelector('.modal-back.open')) return;     // a modal is open
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (Date.now() - startT > 600) return;                     // too slow for a flick
    if (Math.abs(dx) < 60) return;                             // too short
    if (Math.abs(dx) < Math.abs(dy) * 1.5) return;             // too vertical
    const i = VIEWS.indexOf(state.view);
    const next = dx < 0 ? i + 1 : i - 1;                       // swipe left -> next page
    if (i < 0 || next < 0 || next >= VIEWS.length) return;
    switchView(VIEWS[next]);
  }, { passive: true });
}

/* ---------- Achievements ---------- */
/* Snapshot of the numbers each achievement's check() is evaluated against. */
function achContext() {
  return {
    knivesFound: discoveredKnives(),
    knivesTotal: totalKnives(),
    steelsFound: state.steelsRead.size,
    steelsTotal: state.steels.length,
    dojoRounds: state.dojo.rounds,
    perfectRuns: state.dojo.perfect,
    dailyStreak: currentStreak()
  };
}

/* Evaluate every achievement; unlock, persist and announce any newly earned. */
function checkAchievements() {
  const ctx = achContext();
  let unlocked = false;
  (CD.achievements || []).forEach(a => {
    if (!state.achievements.has(a.id) && typeof a.check === 'function' && a.check(ctx)) {
      state.achievements.add(a.id);
      unlocked = true;
      achToast(a);
    }
  });
  if (unlocked) {
    saveProgress();
    renderAchievements();
  }
}

/* A subtle, self-dismissing unlock notification. */
function achToast(a) {
  const zone = $('#ach-zone');
  if (!zone) return;
  const el = document.createElement('div');
  el.className = 'ach-toast';
  el.innerHTML =
    `<span class="ach-toast-ic">${a.icon}</span>` +
    `<span class="ach-toast-tx"><b>Achievement unlocked</b>${escapeHtml(a.title)}</span>`;
  zone.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 400);
  }, 4200);
}

function renderAchievements() {
  const box = $('#achievements');
  if (!box) return;
  box.innerHTML = (CD.achievements || []).map(a => {
    const got = state.achievements.has(a.id);
    return `
      <div class="ach ${got ? 'got' : 'locked'}">
        <span class="ach-ic">${got ? a.icon : '🔒'}</span>
        <div class="ach-tx">
          <div class="ach-title">${got ? escapeHtml(a.title) : 'Locked'}</div>
          <div class="ach-desc">${escapeHtml(a.desc)}</div>
        </div>
        ${got ? '<span class="ach-flag">✓</span>' : ''}
      </div>`;
  }).join('');
}

/* ---------- Steel Codex ---------- */
const STEEL_RATING_LABELS = {
  edgeRetention: 'Edge Retention',
  toughness: 'Toughness',
  sharpening: 'Ease of Sharpening',
  corrosion: 'Corrosion Resistance'
};

/* A compact 1–5 dot rating for the steel cards. */
function miniRating(label, val) {
  let dots = '';
  for (let i = 1; i <= 5; i++) dots += `<i class="${i <= val ? 'on' : ''}"></i>`;
  return `<div class="mini-rating"><span>${label}</span><div class="mini-dots">${dots}</div></div>`;
}

/* Animated 1–5 bars used inside the steel detail modal. */
function steelRatingRows(r) {
  return Object.entries(STEEL_RATING_LABELS).map(([key, label]) => {
    const val = r[key] || 0;
    return `
      <div class="stat-row">
        <div class="s-label"><span>${label}</span><span>${val}/5</span></div>
        <div class="s-bar"><i style="width:0%" data-w="${(val / 5) * 100}"></i></div>
      </div>`;
  }).join('');
}

function renderSteelGrid() {
  const grid = $('#steel-grid');
  if (!grid) return;
  renderRegionChips('#steel-regions', state.steelRegion, v => { state.steelRegion = v; renderSteelGrid(); });
  const q = state.steelSearch.trim().toLowerCase();
  let list = state.steels.filter(s => inRegion(s, state.steelRegion));
  if (q) list = list.filter(s => `${s.name} ${s.jp} ${s.type} ${s.summary}`.toLowerCase().includes(q));

  if (!list.length) {
    grid.innerHTML = `<p class="empty-state">No steels match <b>“${escapeHtml(state.steelSearch.trim())}”</b>.</p>`;
    return;
  }

  grid.innerHTML = list.map((s, i) => {
    const studied = state.steelsRead.has(s.id);
    return `
      <article class="steel-card ${studied ? 'studied' : ''}" data-id="${s.id}" role="button" tabindex="0" style="animation-delay:${i * 45}ms">
        <div class="steel-top">
          <span class="steel-em">${s.emoji}</span>
          <span class="steel-type ${s.reactive ? 'reactive' : 'stainless'}">${s.reactive ? 'Reactive' : 'Stainless'}</span>
        </div>
        <h4 class="steel-name">${s.name}</h4>
        <div class="steel-jp">${s.jp} · HRC ${s.hrc}</div>
        <p class="steel-sum">${escapeHtml(s.summary)}</p>
        <div class="steel-mini">
          ${miniRating('Edge', s.ratings.edgeRetention)}
          ${miniRating('Tough', s.ratings.toughness)}
          ${miniRating('Sharpen', s.ratings.sharpening)}
          ${miniRating('Rust✕', s.ratings.corrosion)}
        </div>
        ${studied ? '<span class="steel-check">✓ Studied</span>' : ''}
      </article>`;
  }).join('');

  $$('.steel-card', grid).forEach(c => c.addEventListener('click', () => {
    stepThrough($$('#steel-grid .steel-card'), x => ({ kind: 'steel', id: x.dataset.id }));
    openSteelModal(c.dataset.id);
  }));
}

/* Reuse the shared detail modal to present a steel entry. */
function openSteelModal(id) {
  const st = state.steelById[id];
  if (!st) return;

  showAllBlocks();
  setKnifeOnly(false);
  $('#m-discovery').style.display = 'none';
  $('#modal-back .modal').classList.remove('discovered');
  // Steels have no "Not Ideal For" list — hide that shared block.
  $('#m-avoid').closest('.detail-block').style.display = 'none';

  $('#m-emoji').textContent = st.emoji;
  $('#m-name').innerHTML = `${st.name} <span class="kanji">${st.jp}</span>`;
  $('#m-role').textContent = st.type + (st.reactive ? ' · reactive carbon' : ' · low-maintenance');
  $('#m-trans').textContent = `HRC ${st.hrc}`;
  $('#m-purpose').textContent = st.summary;

  $('#m-stats').innerHTML = steelRatingRows(st.ratings);

  $('#m-best-title').textContent = 'Best For';
  $('#m-best').innerHTML = (st.bestFor || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('');

  $('#m-specs-title').textContent = 'Characteristics';
  $('#m-specs').innerHTML = `<p class="d-text">${escapeHtml(st.characteristics)}</p>`;

  $('#m-tip').textContent = st.reactive
    ? 'Reactive steel — dry it promptly and wipe with a little camellia oil.'
    : 'Stainless steel — easy to live with; just skip the dishwasher.';

  state.modalId = id;
  state.modalKind = 'steel';

  $('#modal-back').classList.add('open');
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => {
    $$('#m-stats .s-bar i').forEach(bar => { bar.style.width = bar.dataset.w + '%'; });
  });

  if (!state.steelsRead.has(id)) {
    state.steelsRead.add(id);
    saveProgress();
    addXp(10, `Studied ${st.name}`);
    renderSteelGrid();
    checkAchievements();
    renderDashboard();
  }
}

/* Opens the shared detail modal for a Greater Codex (library-only) knife.
   These entries carry a single descriptive note rather than full stats, so the
   stats / best / avoid / specs blocks are hidden. First inspection discovers
   the blade and counts it toward the collection. */
function openLibraryModal(id) {
  const it = state.libById[id];
  if (!it) return;

  const isNew = !state.libDiscovered.has(id);

  showAllBlocks();
  setKnifeOnly(false);
  // Library entries only have a note — hide the data-driven blocks.
  ['#m-stats', '#m-best', '#m-avoid', '#m-specs'].forEach(sel => {
    const block = $(sel) && $(sel).closest('.detail-block');
    if (block) block.style.display = 'none';
  });

  $('#m-emoji').innerHTML = libArt(id);
  renderSizes(id);
  $('#m-name').innerHTML = `${escapeHtml(it.name)} <span class="kanji">${escapeHtml(it.kanji)}</span>`;
  $('#m-role').textContent = it._family;
  $('#m-trans').textContent = `“${it.jp}” · Greater Codex`;
  $('#m-purpose').textContent = it.note;
  $('#m-tip').textContent = it._region === 'western'
    ? 'From the Western kitchen. Compare it with its Japanese cousins in the Greater Codex.'
    : 'Part of the wider world of Japanese blades — tap through the Greater Codex to discover them all.';

  state.modalId = id;
  state.modalKind = 'library';

  const modal = $('#modal-back .modal');
  modal.classList.toggle('discovered', isNew);
  $('#m-discovery').style.display = isNew ? '' : 'none';

  $('#modal-back').classList.add('open');
  document.body.style.overflow = 'hidden';

  if (isNew) {
    state.libDiscovered.add(id);
    noteDiscovery(it._emoji, it.name);
    saveProgress();
    addXp(8, `Discovered the ${it.name}`);
    renderLibrary();
    checkAchievements();
    renderDashboard();
    maybeCollectionComplete();
  }
}

/* ---------- My Knife Roll ---------- */
/* Ownership is stored as state.roll[id] = [ {length, steel, maker, angle,
   lastSharpened, notes, finish}, ... ] so a knife can be owned more than once. */
function getRoll(id) {
  return Array.isArray(state.roll[id]) ? state.roll[id] : [];
}

/* One editable entry (a single physical knife) in the ownership form. */
function ownEntryHtml(entry, i, id) {
  const v = f => escapeHtml(entry[f] || '');
  return `
    <div class="own-entry" data-i="${i}">
      <div class="own-entry-head">
        <span class="own-entry-title">Knife #${i + 1}</span>
        <button type="button" class="own-remove" data-i="${i}">Remove</button>
      </div>
      <div class="own-art">${knifeArt(id, '', entry.finish)}</div>
      <fieldset class="own-finish">
        <legend>Finish</legend>
        <div class="own-finish-list">
          ${FINISHES.map(f => `<button type="button" class="fin-chip" data-own-finish="${f.id}" aria-pressed="${parseFinish(entry.finish).includes(f.id)}">${finishSwatch(f.id)}${f.name}</button>`).join('')}
        </div>
        <p class="own-hint">Tsuchime and Damascus can be added to another finish. Tap again to remove.</p>
      </fieldset>
      <div class="own-grid">
        <label>Blade length<input type="text" data-field="length" value="${v('length')}" placeholder="e.g. 210 mm" autocomplete="off" /></label>
        <label>Steel<input type="text" data-field="steel" value="${v('steel')}" placeholder="e.g. VG10" autocomplete="off" /></label>
        <label>Maker<input type="text" data-field="maker" value="${v('maker')}" placeholder="e.g. Tojiro" autocomplete="off" /></label>
        <label>Sharpening angle<input type="text" data-field="angle" value="${v('angle')}" placeholder="e.g. 15° per side" autocomplete="off" /></label>
        <label>Last sharpened<input type="date" data-field="lastSharpened" value="${v('lastSharpened')}" /></label>
      </div>
      <label class="own-notes">Notes<textarea data-field="notes" rows="2" placeholder="Personal notes…">${v('notes')}</textarea></label>
    </div>`;
}

/* Render every ownership entry for the currently open knife. */
function renderOwnEntries(id) {
  const list = $('#m-own-list');
  if (!list) return;
  list.innerHTML = getRoll(id).map((entry, i) => ownEntryHtml(entry, i, id)).join('');
}

/* Load the ownership checkbox + entry forms for this knife. */
function bindOwnership(id) {
  const arr = getRoll(id);
  const chk = $('#m-own');
  const form = $('#m-own-form');
  if (chk) chk.checked = arr.length > 0;
  if (form) form.hidden = arr.length === 0;
  renderOwnEntries(id);
  const saved = $('#own-saved');
  if (saved) saved.textContent = '';
}

function flashOwnSaved() {
  const saved = $('#own-saved');
  if (saved) saved.textContent = 'Saved ✓';
}

function onOwnToggle() {
  const id = state.modalId;
  if (!id || state.modalKind !== 'knife') return;
  const owned = $('#m-own').checked;
  if (owned) {
    if (!getRoll(id).length) state.roll[id] = [{}];
  } else {
    delete state.roll[id];
  }
  $('#m-own-form').hidden = !owned;
  renderOwnEntries(id);
  saveProgress();
  renderRoll();
  renderDashboard();
}

function onOwnAdd() {
  const id = state.modalId;
  if (!id || state.modalKind !== 'knife') return;
  if (!Array.isArray(state.roll[id])) state.roll[id] = [];
  state.roll[id].push({});
  $('#m-own').checked = true;
  $('#m-own-form').hidden = false;
  renderOwnEntries(id);
  saveProgress();
  renderRoll();
  renderDashboard();
  // Focus the first field of the entry just added.
  const entries = $$('#m-own-list .own-entry');
  const last = entries[entries.length - 1];
  if (last) last.querySelector('input')?.focus();
}

function onOwnFieldChange(e) {
  const id = state.modalId;
  if (!id || state.modalKind !== 'knife') return;
  const input = e.target;
  const field = input.dataset.field;
  if (!field) return;
  const entryEl = input.closest('.own-entry');
  if (!entryEl) return;
  const i = +entryEl.dataset.i;
  const arr = state.roll[id];
  if (!Array.isArray(arr) || !arr[i]) return;
  arr[i][field] = input.value.trim();
  saveProgress();
  flashOwnSaved();
  renderRoll();
}

/* Put a finish on, or take it off, one of your knives. */
function onOwnFinish(btn) {
  const id = state.modalId;
  const el = btn.closest('.own-entry');
  const entry = getRoll(id)[+el.dataset.i];
  if (state.modalKind !== 'knife' || !entry) return;
  entry.finish = toggleFinish(entry.finish, btn.dataset.ownFinish);
  const on = parseFinish(entry.finish);
  $$('.fin-chip', el).forEach(c => c.setAttribute('aria-pressed', String(on.includes(c.dataset.ownFinish))));
  $('.own-art', el).innerHTML = knifeArt(id, '', entry.finish);
  saveProgress();
  flashOwnSaved();
  renderRoll();
}

function onOwnListClick(e) {
  const chip = e.target.closest('.fin-chip');
  if (chip) { onOwnFinish(chip); return; }
  const btn = e.target.closest('.own-remove');
  if (!btn) return;
  const id = state.modalId;
  if (!id || state.modalKind !== 'knife') return;
  const arr = state.roll[id];
  if (!Array.isArray(arr)) return;
  arr.splice(+btn.dataset.i, 1);
  if (!arr.length) {
    delete state.roll[id];
    $('#m-own').checked = false;
    $('#m-own-form').hidden = true;
  }
  renderOwnEntries(id);
  saveProgress();
  renderRoll();
  renderDashboard();
}

function renderRoll() {
  const box = $('#knife-roll');
  if (!box) return;
  renderRollRack();
  const cards = [];
  Object.entries(state.roll).forEach(([id, arr]) => {
    if (!Array.isArray(arr) || !arr.length) return;
    const k = state.byId[id];
    if (!k) return;
    arr.forEach((r, i) => {
      const facts = [
        finishLabel(r.finish) && `Finish: ${finishLabel(r.finish)}`,
        r.length && `Length: ${escapeHtml(r.length)}`,
        r.steel && `Steel: ${escapeHtml(r.steel)}`,
        r.maker && `Maker: ${escapeHtml(r.maker)}`,
        r.angle && `Angle: ${escapeHtml(r.angle)}`,
        r.lastSharpened && `Sharpened: ${escapeHtml(r.lastSharpened)}`
      ].filter(Boolean);
      const title = arr.length > 1 ? `${k.name} <span class="roll-num">#${i + 1}</span>` : k.name;
      cards.push(`
        <article class="roll-card" data-id="${id}">
          <div class="roll-top">${knifeArt(k.id, '', r.finish)}<h4>${title}</h4></div>
          ${facts.length ? `<ul class="roll-facts">${facts.map(f => `<li>${f}</li>`).join('')}</ul>` : ''}
          ${r.notes ? `<p class="roll-notes">“${escapeHtml(r.notes)}”</p>` : ''}
          <button class="btn ghost small roll-edit" data-id="${id}">Edit details</button>
        </article>`);
    });
  });
  if (!cards.length) {
    box.innerHTML = `<p class="empty-state">No knives in your roll yet. Open a Codex knife and toggle <b>“I own this knife”</b> to track its details.</p>`;
    return;
  }
  box.innerHTML = cards.join('');
  $$('.roll-edit', box).forEach(b => b.addEventListener('click', () => openModal(b.dataset.id)));
}

/* The rack above the cards: every knife you own, one per entry. */
function renderRollRack() {
  const rack = $('#roll-rack');
  if (!rack) return;
  const slots = RACK_ORDER.filter(id => state.byId[id]).flatMap(id => {
    const mine = getRoll(id);
    return mine.map((r, i) => {
      const name = escapeHtml(state.byId[id].name) + (mine.length > 1 ? ` #${i + 1}` : '');
      return `
        <button type="button" class="own-slot" data-id="${id}">
          ${standingKnife(id, r.finish)}
          <span class="own-name">${name}</span>
          ${r.length ? `<span class="own-size">${escapeHtml(r.length)}</span>` : ''}
        </button>`;
    });
  });
  rack.hidden = !slots.length;
  rack.innerHTML = slots.join('');
}

/* ---------- Add-to-roll knife picker ---------- */
let rollPickTimer;

/* Wire the "Add a knife" button + picker modal (search, select, close). */
function wireRollAdd() {
  const addBtn = $('#roll-add');
  if (addBtn) addBtn.addEventListener('click', () => openRollPicker());
  $('#roll-rack')?.addEventListener('click', e => {
    const slot = e.target.closest('.own-slot');
    if (slot) openModal(slot.dataset.id);
  });

  const search = $('#rollpick-search');
  if (search) {
    search.addEventListener('input', () => {
      clearTimeout(rollPickTimer);
      rollPickTimer = setTimeout(() => renderRollPickList(search.value), 120);
    });
  }

  const list = $('#rollpick-list');
  if (list) {
    list.addEventListener('click', e => {
      const row = e.target.closest('[data-pick]');
      if (!row) return;
      const id = row.dataset.pick;
      closeRollPicker();
      startAddToRoll(id);
    });
  }

  const close = $('#rollpick-close');
  if (close) close.addEventListener('click', closeRollPicker);
  const back = $('#rollpick-back');
  if (back) back.addEventListener('click', e => { if (e.target === back) closeRollPicker(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#rollpick-back')?.classList.contains('open')) closeRollPicker();
  });
}

function openRollPicker() {
  const back = $('#rollpick-back');
  if (!back) return;
  const search = $('#rollpick-search');
  if (search) search.value = '';
  renderRollPickList('');
  back.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (search) setTimeout(() => search.focus(), 40);
}

function closeRollPicker() {
  const back = $('#rollpick-back');
  if (!back) return;
  back.classList.remove('open');
  document.body.style.overflow = '';
}

/* Render the searchable list of every Codex knife, showing how many are
   already in the roll. */
function renderRollPickList(query) {
  const list = $('#rollpick-list');
  if (!list) return;
  const q = (query || '').trim().toLowerCase();
  const matches = state.knives.filter(k => {
    if (!q) return true;
    return (k.name + ' ' + (k.kanji || '') + ' ' + (k.role || '') + ' ' + (k.translation || ''))
      .toLowerCase().includes(q);
  });
  if (!matches.length) {
    list.innerHTML = `<p class="empty-state">No knives match “${escapeHtml(query)}”.</p>`;
    return;
  }
  list.innerHTML = matches.map(k => {
    const owned = getRoll(k.id).length;
    return `
      <button type="button" class="rollpick-row" data-pick="${k.id}">
        ${knifeArt(k.id)}
        <span class="rollpick-info">
          <span class="rollpick-name">${escapeHtml(k.name)}</span>
          <span class="rollpick-role">${escapeHtml(k.role || '')}</span>
        </span>
        ${owned ? `<span class="rollpick-owned">${owned} owned</span>` : `<span class="rollpick-plus">+</span>`}
      </button>`;
  }).join('');
}

/* Open a knife's modal and jump straight to adding a new ownership entry. */
function startAddToRoll(id) {
  if (!state.byId[id]) return;
  openModal(id);
  if (!Array.isArray(state.roll[id])) state.roll[id] = [];
  state.roll[id].push({});
  const chk = $('#m-own');
  if (chk) chk.checked = true;
  const form = $('#m-own-form');
  if (form) form.hidden = false;
  renderOwnEntries(id);
  saveProgress();
  renderRoll();
  renderDashboard();
  // Scroll the ownership block into view and focus its first field.
  const block = $('#block-own');
  const entries = $$('#m-own-list .own-entry');
  const last = entries[entries.length - 1];
  requestAnimationFrame(() => {
    block?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    last?.querySelector('input')?.focus();
  });
}

/* ---------- Find My Knife (wizard) ---------- */
function knifeSizeClass(k) {
  const m = (k.bladeLength || '').match(/\d+/);
  const n = m ? +m[0] : 180;
  if (n <= 150) return 'compact';
  if (n >= 240) return 'long';
  return 'medium';
}
const SIZE_ORDER = ['compact', 'medium', 'long'];

/* Score every knife (0–100) against the wizard answers via the compare matrix. */
function wizardScores(ans) {
  const M = CD.compareMatrix || {};
  const cutLabel = { veg: 'vegetables', meat: 'meat & poultry', fish: 'fish', mixed: 'all-round prep' };
  const techLabel = { rocking: 'rock-chopping', chopping: 'straight chopping', precision: 'precise slicing' };

  return state.knives.map(k => {
    const m = M[k.id];
    if (!m) return { k, score: 0, reasons: [] };
    const reasons = [];

    // Cuts (35)
    let cut;
    if (ans.cuts === 'mixed') cut = (m.veg + m.meat + m.fish) / 30;
    else cut = (m[ans.cuts] ?? 5) / 10;
    if (cut >= 0.8 && cutLabel[ans.cuts]) reasons.push(`strong at ${cutLabel[ans.cuts]}`);

    // Technique (25)
    let tech;
    if (ans.technique === 'any') tech = Math.max(m.rocking, m.chopping, m.precision) / 10;
    else tech = (m[ans.technique] ?? 5) / 10;
    if (ans.technique !== 'any' && tech >= 0.8 && techLabel[ans.technique]) reasons.push(`suits ${techLabel[ans.technique]}`);

    // Experience (20)
    let exp;
    if (ans.experience === 'beginner') {
      exp = m.beginner / 10;
      if (m.beginner >= 8) reasons.push('forgiving for beginners');
    } else if (ans.experience === 'advanced') {
      exp = 0.6 + 0.4 * (1 - m.beginner / 10);
      if (m.beginner <= 5) reasons.push('rewards experienced hands');
    } else {
      exp = 0.75;
    }

    // Size (20)
    const sc = knifeSizeClass(k);
    const dist = Math.abs(SIZE_ORDER.indexOf(sc) - SIZE_ORDER.indexOf(ans.size));
    const size = dist === 0 ? 1 : dist === 1 ? 0.5 : 0.2;
    if (dist === 0 && ans.size) reasons.push(`${ans.size} blade size`);

    const score = Math.round(cut * 35 + tech * 25 + exp * 20 + size * 20);
    return { k, score, reasons };
  }).sort((a, b) => b.score - a.score);
}

function renderWizard() {
  const box = $('#wizard');
  if (!box) return;
  const steps = CD.wizard || [];
  box.innerHTML = `
    <div class="wiz-questions">
      ${steps.map((s, si) => `
        <div class="wiz-q">
          <div class="wiz-q-title">${si + 1}. ${escapeHtml(s.q)}</div>
          <div class="wiz-opts">
            ${s.options.map(o => `
              <button class="wiz-opt" data-q="${s.id}" data-v="${o.value}">
                <span class="em">${o.emoji}</span><span>${escapeHtml(o.label)}</span>
              </button>`).join('')}
          </div>
        </div>`).join('')}
    </div>
    <div class="wiz-actions">
      <button class="btn" id="wiz-go" disabled>See my match</button>
      <button class="btn ghost" id="wiz-reset">Reset</button>
    </div>
    <div class="wiz-result" id="wiz-result"></div>`;

  const answers = {};
  const update = () => { $('#wiz-go').disabled = Object.keys(answers).length < steps.length; };
  $$('.wiz-opt', box).forEach(btn => btn.addEventListener('click', () => {
    const q = btn.dataset.q;
    answers[q] = btn.dataset.v;
    $$(`.wiz-opt[data-q="${q}"]`, box).forEach(b => b.classList.toggle('sel', b === btn));
    update();
  }));
  $('#wiz-go').addEventListener('click', () => showWizardResult(answers));
  $('#wiz-reset').addEventListener('click', renderWizard);
}

function showWizardResult(ans) {
  const ranked = wizardScores(ans);
  if (!ranked.length) return;
  const top = ranked[0];
  const alts = ranked.slice(1, 3);
  const res = $('#wiz-result');

  const card = (r, primary) => {
    const reasons = r.reasons.length ? r.reasons : ['a solid all-round fit'];
    return `
      <div class="wiz-pick ${primary ? 'primary' : ''}">
        <div class="wiz-pick-top">
          ${knifeArt(r.k.id)}
          <div class="wiz-pick-id">
            <div class="wiz-pick-name">${r.k.name} <span class="kanji">${r.k.kanji || ''}</span></div>
            <div class="wiz-pick-role">${r.k.role || ''}</div>
          </div>
          <div class="wiz-pct">${r.score}%</div>
        </div>
        <div class="wiz-bar"><i style="width:${r.score}%"></i></div>
        <p class="wiz-why">Why: ${reasons.join(', ')}.</p>
        <button class="btn ghost small wiz-open" data-id="${r.k.id}">View in Codex</button>
      </div>`;
  };

  res.innerHTML = `
    <div class="wiz-result-head">Your best match</div>
    ${card(top, true)}
    <div class="wiz-result-head">Also consider</div>
    <div class="wiz-alts">${alts.map(a => card(a, false)).join('')}</div>`;
  res.classList.add('show');
  $$('.wiz-open', res).forEach(b => b.addEventListener('click', () => openModal(b.dataset.id)));
  res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ---------- Fix My Knife ---------- */
function renderFixit() {
  const box = $('#fixit');
  if (!box) return;
  const items = CD.fixit || [];
  box.innerHTML = `
    <div class="fix-choices">
      ${items.map(f => `
        <button class="fix-choice" data-id="${f.id}">
          <span class="em">${f.icon}</span><span>${escapeHtml(f.title)}</span>
        </button>`).join('')}
    </div>
    <div class="fix-detail" id="fix-detail"></div>`;
  $$('.fix-choice', box).forEach(b => b.addEventListener('click', () => {
    $$('.fix-choice', box).forEach(x => x.classList.toggle('sel', x === b));
    showFixit(b.dataset.id);
  }));
}

function showFixit(id) {
  const f = (CD.fixit || []).find(x => x.id === id);
  if (!f) return;
  const d = $('#fix-detail');
  d.innerHTML = `
    <div class="fix-head">
      <span class="em">${f.icon}</span>
      <div><h4>${escapeHtml(f.title)}</h4><p>${escapeHtml(f.desc)}</p></div>
    </div>
    <div class="fix-grit">Recommended start: <b>${escapeHtml(f.grit)}</b></div>
    <ol class="fix-steps">${f.steps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
    ${f.warning ? `<div class="fix-warn">⚠️ ${escapeHtml(f.warning)}</div>` : ''}`;
  d.classList.add('show');
}

/* ---------- Knife anatomy ---------- */
/* Three drawings with live labels. All coordinates are pixels in the original
   sketch (assets/knife-anatomy.png), so parts can be adjusted against it.
   box    = [x, y, width, height] of the artwork.
   pins   = labels: side of the drawing, and the x/y point the line runs to.
   shapes = what lights up when a part is selected (line = stroke only). */
const ANATOMY_GROUPS = [
  { title: 'Handle', ids: ['ejiri', 'e', 'kakumaki', 'nakago', 'machi'] },
  { title: 'Blade', ids: ['mei', 'mune', 'hira', 'shinogi', 'kireha', 'kissaki'] },
  { title: 'Edge', ids: ['ago', 'hamoto', 'sori', 'hasaki'] },
  { title: 'Steel', ids: ['jigane', 'cladline', 'hagane'] }
];
const ANATOMY_ORDER = ANATOMY_GROUPS.flatMap(g => g.ids);
const ANATOMY_VIEWS = [
  {
    id: 'knife', tab: 'Whole knife', art: 'assets/anatomy-knife.webp', box: [180, 160, 1210, 210],
    alt: 'Side view of a Japanese knife with a wooden handle',
    pins: [
      { id: 'ejiri', side: 'top', x: 207, y: 215 },
      { id: 'e', side: 'top', x: 390, y: 200 },
      { id: 'kakumaki', side: 'top', x: 612, y: 200 },
      { id: 'mei', side: 'top', x: 805, y: 225 },
      { id: 'mune', side: 'top', x: 1005, y: 200 },
      { id: 'shinogi', side: 'top', x: 1205, y: 284 },
      { id: 'nakago', side: 'bottom', x: 500, y: 225 },
      { id: 'ago', side: 'bottom', x: 704, y: 275 },
      { id: 'hamoto', side: 'bottom', x: 875, y: 354 },
      { id: 'sori', side: 'bottom', x: 1045, y: 349 },
      { id: 'hasaki', side: 'bottom', x: 1210, y: 330 },
      { id: 'kissaki', side: 'bottom', x: 1366, y: 296 }
    ],
    shapes: [
      { id: 'ejiri', d: 'M196,176 L218,175 L218,268 L203,269 L194,258 L193,215Z' },
      { id: 'e', d: 'M218,175 L557,183 L557,265 L218,268Z' },
      { id: 'nakago', d: 'M668,203 L668,246 L360,233 L350,225 L360,217Z', hidden: true },
      { id: 'kakumaki', d: 'M558,183 L664,185 L668,264 L558,265Z' },
      { id: 'mei', d: 'M753,213 h104 v84 h-104Z' },
      { id: 'kissaki', d: 'M1302,248 L1374,294 L1296,313Z' },
      { id: 'mune', d: 'M669,193 L1236,206', line: true },
      { id: 'shinogi', d: 'M714,310 L850,309 Q1100,302 1332,266', line: true },
      { id: 'ago', d: 'M669,257 C700,257 711,270 712,312', line: true },
      { id: 'hasaki', d: 'M712,356 L925,354 Q1190,345 1374,294', line: true },
      { id: 'hamoto', d: 'M712,356 L925,354', line: true },
      { id: 'sori', d: 'M925,354 Q1130,347 1290,317', line: true }
    ]
  },
  {
    id: 'blade', tab: 'Blade layers', art: 'assets/anatomy-blade.webp', box: [380, 368, 156, 656], tall: true,
    alt: 'The blade removed from its handle, showing the tang and the layers of steel',
    pins: [
      { id: 'nakago', side: 'left', x: 420, y: 470 },
      { id: 'machi', side: 'left', x: 403, y: 584 },
      { id: 'mune', side: 'left', x: 399, y: 720 },
      { id: 'jigane', side: 'left', x: 440, y: 850 },
      { id: 'hagane', side: 'right', x: 509, y: 650 },
      { id: 'cladline', side: 'right', x: 501, y: 770 },
      { id: 'shinogi', side: 'right', x: 459, y: 890 }
    ],
    shapes: [
      { id: 'nakago', d: 'M414,384 Q423,376 431,384 L438,570 L409,570Z' },
      { id: 'machi', d: 'M397,580 L409,570 L438,570 L447,580 L450,597 L398,597Z' },
      { id: 'jigane', d: 'M398,597 L450,597 Q455,606 470,607 L502,607 L502,698 L499,838 L490,918 L475,1003 L400,924Z' },
      { id: 'hagane', d: 'M502,607 L517,607 L517,738 L510,888 L485,1013 L475,1003 L490,918 L499,838 L502,698Z' },
      { id: 'mune', d: 'M398,580 L396,700 L400,924', line: true },
      { id: 'shinogi', d: 'M474,608 L473,738 Q468,870 444,968', line: true },
      { id: 'cladline', d: 'M502,608 L502,698 L499,838 L490,918 L475,1003', line: true }
    ]
  },
  {
    id: 'section', tab: 'Cross-section', art: 'assets/anatomy-section.webp', box: [985, 510, 220, 490], tall: true,
    alt: 'The knife seen end-on with the edge pointing up. A dashed outline exaggerates the thickness of the blade',
    outline: 'M1061,848 V700 L1097,525 L1134,700 V848',
    pins: [
      { id: 'hasaki', side: 'right', x: 1099, y: 528 },
      { id: 'kireha', side: 'right', x: 1118, y: 622 },
      { id: 'shinogi', side: 'right', x: 1134, y: 700 },
      { id: 'hira', side: 'right', x: 1134, y: 785 },
      { id: 'e', side: 'right', x: 1165, y: 930 }
    ],
    shapes: [
      { id: 'e', d: 'M1035,848 L1130,846 L1163,880 L1191,925 L1192,995 L995,995 L996,925Z' },
      { id: 'kireha', d: 'M1061,700 L1097,525 L1134,700', line: true },
      { id: 'hira', d: 'M1061,848 V700 M1134,848 V700', line: true },
      { id: 'shinogi', d: 'M1061,700 h.1 M1134,700 h.1', line: true, dot: true },
      { id: 'hasaki', d: 'M1097,527 h.1', line: true, dot: true }
    ]
  }
];

/* ---------- Blade finishes ---------- */
const finishById = id => FINISHES.find(f => f.id === id);
const finishLabel = finish => parseFinish(finish).map(id => finishById(id).name).join(', ');
/* What the Finishes page shows: the chosen finish, and one added on top. */
const finishView = { id: 'kurouchi', extra: '' };

function renderFinishes() {
  const box = $('#finishes');
  if (!box) return;
  const f = finishById(finishView.id);
  const shown = finishView.extra ? toggleFinish(f.id, finishView.extra) : f.id;
  box.innerHTML = `
    <div class="fin-list" role="group" aria-label="Finishes">
      ${FINISHES.map(x => `
        <button type="button" class="fin-pick" data-finish="${x.id}" aria-pressed="${x.id === f.id}">
          ${finishSwatch(x.id)}<span>${x.name}</span>
        </button>`).join('')}
    </div>
    <article class="fin-card" aria-live="polite">
      <div class="fin-art">${knifeArt('gyuto', '', shown)}</div>
      <h4>${f.name} <span class="fin-kanji" lang="ja">${f.kanji}</span></h4>
      <p class="fin-means">${f.means}</p>
      <p>${f.what}</p>
      ${f.pairs.length ? `
      <div class="fin-pairs"><span>Often combined with</span>
        ${f.pairs.map(p => `<button type="button" class="fin-pair" data-extra="${p}" aria-pressed="${finishView.extra === p}">${finishById(p).name}</button>`).join('')}
      </div>` : ''}
      <dl class="fin-facts">
        <div><dt>How to spot it</dt><dd>${f.spot}</dd></div>
        <div><dt>Good to know</dt><dd>${f.good}</dd></div>
        <div><dt>Care</dt><dd>${f.care}</dd></div>
      </dl>
    </article>
    <p class="fin-own">Own a knife with one of these? <button type="button" class="link-btn" id="fin-to-roll">Set its finish in your Knife Roll</button></p>`;
}

/* One listener for the whole page; keeps focus on the button just used. */
function onFinishesClick(e) {
  if (e.target.closest('#fin-to-roll')) { openTab('roll-section'); return; }
  const btn = e.target.closest('[data-finish], [data-extra]');
  if (!btn) return;
  const { finish, extra } = btn.dataset;
  if (finish) { finishView.id = finish; finishView.extra = ''; }
  else finishView.extra = finishView.extra === extra ? '' : extra;
  renderFinishes();
  $(finish ? `#finishes [data-finish="${finish}"]` : `#finishes [data-extra="${extra}"]`)?.focus({ preventScroll: true });
}

/* ---------- How blades are built ---------- */
let buildView = 'sanmai';

/* A blade cut across: spine at the top, edge at the bottom, drawn thicker
   than in real life so the layers can be seen. */
function buildSection(id) {
  const outline = id === 'nimai' ? '12,6 44,6 44,164 12,104' : '8,6 52,6 30,164';
  const inside = {
    mono: '',
    honyaki: '<path class="bs-tough" d="M0,0 H60 V112 Q52,106 45,112 T30,112 T15,112 T0,112Z" />',
    sanmai: '<path class="bs-soft" d="M0,0 H24 V120 L30,164 H0Z M60,0 H36 V120 L30,164 H60Z" />',
    warikomi: '<path class="bs-soft" fill-rule="evenodd" d="M0,0 H60 V164 H30 L36,120 V52 Q36,46 30,46 Q24,46 24,52 V120 L30,164 H0Z" />',
    nimai: '<path class="bs-soft" d="M0,0 H32 V164 H0Z" />'
  }[id];
  return `<svg class="bs" viewBox="4 2 52 166" aria-hidden="true">
    <clipPath id="bs-${id}"><polygon points="${outline}" /></clipPath>
    <g clip-path="url(#bs-${id})"><polygon class="bs-hard" points="${outline}" />${inside}</g>
    <polygon class="bs-line" points="${outline}" />
  </svg>`;
}

/* The same blade seen from above, looking down on the spine. */
function buildSpine(id) {
  const main = { mono: 'bs-hard', honyaki: 'bs-tough' }[id] || 'bs-soft';
  const core = { sanmai: '<rect class="bs-hard" x="0" y="9" width="240" height="4" />', nimai: '<rect class="bs-hard" x="0" y="13" width="240" height="9" />' }[id] || '';
  const d = 'M1,2 H150 Q210,4 239,11 Q210,18 150,20 H1Z';
  return `<svg class="bs-top" viewBox="0 0 240 22" aria-hidden="true">
    <clipPath id="bt-${id}"><path d="${d}" /></clipPath>
    <g clip-path="url(#bt-${id})"><path class="${main}" d="${d}" />${core}</g>
    <path class="bs-line" d="${d}" />
  </svg>`;
}

function renderBuilds() {
  const box = $('#builds');
  if (!box) return;
  const b = BUILDS.find(x => x.id === buildView);
  const key = [['hard', 'Hard cutting steel'],
    b.id === 'honyaki' && ['tough', 'Same steel, softer and tougher'],
    ['sanmai', 'warikomi', 'nimai'].includes(b.id) && ['soft', 'Soft steel or iron']].filter(Boolean);
  box.innerHTML = `
    <div class="fin-list build-list" role="group" aria-label="Ways to build a blade">
      ${BUILDS.map(x => `
        <button type="button" class="fin-pick" data-build="${x.id}" aria-pressed="${x.id === b.id}">
          ${buildSection(x.id).replaceAll(`bs-${x.id}`, `bsp-${x.id}`)}<span>${x.name}</span>
        </button>`).join('')}
    </div>
    <article class="fin-card" aria-live="polite">
      <div class="build-top">
        <figure class="build-cut">
          ${buildSection(b.id)}
          <figcaption>Cut across</figcaption>
        </figure>
        <div class="build-text">
          <h4>${b.name} <span class="fin-kanji" lang="ja">${b.kanji}</span></h4>
          <p class="fin-means">${b.means}</p>
          <p>${b.what}</p>
          <ul class="build-key">
            ${key.map(([c, t]) => `<li><span class="bk bk-${c}"></span>${t}</li>`).join('')}
          </ul>
        </div>
      </div>
      <div class="build-views">
        <figure>${buildSpine(b.id)}<figcaption>The spine, from above</figcaption></figure>
        <figure>${knifeArt(b.side[0], '', b.side[1])}<figcaption>From the side</figcaption></figure>
      </div>
      <dl class="fin-facts">
        <div><dt>How to spot it</dt><dd>${b.spot}</dd></div>
        <div><dt>Good to know</dt><dd>${b.good}</dd></div>
        <div><dt>Care</dt><dd>${b.care}</dd></div>
      </dl>
    </article>
    <p class="fin-own">The blade is drawn thicker than in real life. A dark or polished finish can hide the lines on a real knife.</p>`;
}

function onBuildsClick(e) {
  const btn = e.target.closest('[data-build]');
  if (!btn) return;
  buildView = btn.dataset.build;
  renderBuilds();
  $(`#builds [data-build="${buildView}"]`)?.focus({ preventScroll: true });
}

function renderAnatomy() {
  const box = $('#anatomy');
  if (!box) return;
  const parts = Object.fromEntries((CD.anatomy || []).map(p => [p.id, p]));
  const num = id => ANATOMY_ORDER.indexOf(id) + 1;

  const stage = v => {
    const [bx, by, bw, bh] = v.box;
    const px = x => ((x - bx) / bw * 100).toFixed(2);
    const py = y => ((y - by) / bh * 100).toFixed(2);
    return `
      <div class="an-view an-view-${v.id}" id="an-view-${v.id}" role="tabpanel" aria-labelledby="an-tab-${v.id}">
        <div class="an-art" style="aspect-ratio:${bw}/${bh}">
          <svg viewBox="${v.box.join(' ')}" role="img" aria-label="${escapeHtml(v.alt)}">
            <image href="${v.art}" x="${bx}" y="${by}" width="${bw}" height="${bh}" />
            ${v.outline ? `<path class="an-outline" d="${v.outline}" />` : ''}
            ${v.shapes.map(s => `<path class="an-shape${s.line ? ' is-line' : ''}${s.dot ? ' is-dot' : ''}${s.hidden ? ' is-hidden' : ''}" data-part="${s.id}" d="${s.d}" />`).join('')}
          </svg>
          ${v.pins.map(p => `
            <span class="an-lead ${p.side}" data-part="${p.id}" style="--x:${px(p.x)}%;--y:${py(p.y)}%"></span>
            <button type="button" class="an-pin ${p.side}" data-part="${p.id}" style="--x:${px(p.x)}%;--y:${py(p.y)}%" aria-label="${escapeHtml(parts[p.id].name)}">
              <span class="an-pill"><b>${num(p.id)}</b><span>${escapeHtml(parts[p.id].name)}</span></span>
            </button>`).join('')}
        </div>
      </div>`;
  };

  box.innerHTML = `
    <div class="an-tabs" role="tablist" aria-label="Drawing">
      ${ANATOMY_VIEWS.map(v => `<button type="button" class="chip" role="tab" id="an-tab-${v.id}" data-view-tab="${v.id}" aria-controls="an-view-${v.id}">${v.tab}</button>`).join('')}
    </div>
    <div class="an-main">
      <div class="an-stage">${ANATOMY_VIEWS.map(stage).join('')}</div>
      <div class="an-info">
        <div class="an-info-text" id="anatomy-info" aria-live="polite"></div>
        <div class="an-step">
          <button type="button" class="btn ghost small" id="an-prev">Previous</button>
          <span id="an-count"></span>
          <button type="button" class="btn small" id="an-next">Next part</button>
        </div>
      </div>
    </div>
    <div class="an-index">
      ${ANATOMY_GROUPS.map(g => `
        <div>
          <h4>${g.title}</h4>
          ${g.ids.map(id => `<button type="button" class="an-row" data-part="${id}"><b>${num(id)}</b><span>${escapeHtml(parts[id].name)}</span></button>`).join('')}
        </div>`).join('')}
    </div>`;

  $$('[data-view-tab]', box).forEach(t => t.addEventListener('click', () => {
    const view = ANATOMY_VIEWS.find(v => v.id === t.dataset.viewTab);
    // Keep the selected part if this drawing shows it, otherwise start with its first.
    const keep = view.pins.some(p => p.id === state.anatomyPart);
    showAnatomy(keep ? state.anatomyPart : view.pins[0].id, view.id);
  }));
  $$('.an-pin, .an-shape', box).forEach(el =>
    el.addEventListener('click', () => showAnatomy(el.dataset.part)));
  $$('.an-row', box).forEach(el => el.addEventListener('click', () => {
    showAnatomy(el.dataset.part);
    // On phones the list sits below the drawing: bring the drawing back into view.
    const top = $('.an-tabs', box).getBoundingClientRect().top;
    const free = $('#view-learn .page-tabs').getBoundingClientRect().bottom;
    if (top < free) window.scrollBy({ top: top - free - 16, behavior: 'smooth' });
  }));
  const step = d => {
    const n = ANATOMY_ORDER.length;
    showAnatomy(ANATOMY_ORDER[(ANATOMY_ORDER.indexOf(state.anatomyPart) + d + n) % n]);
  };
  $('#an-prev').addEventListener('click', () => step(-1));
  $('#an-next').addEventListener('click', () => step(1));

  showAnatomy(state.anatomyPart || ANATOMY_ORDER[0], state.anatomyView);
}

/* Select a part: stay on the current drawing if it shows the part, otherwise
   switch to the first one that does. */
function showAnatomy(id, viewId = state.anatomyView) {
  const p = (CD.anatomy || []).find(x => x.id === id);
  if (!p) return;
  const has = v => v.pins.some(pin => pin.id === id);
  const view = ANATOMY_VIEWS.find(v => v.id === viewId && has(v)) || ANATOMY_VIEWS.find(has);
  state.anatomyPart = id;
  state.anatomyView = view.id;

  const box = $('#anatomy');
  $('.an-main', box).classList.toggle('is-tall', !!view.tall);
  $$('.an-view', box).forEach(el => { el.hidden = el.id !== `an-view-${view.id}`; });
  $$('[data-view-tab]', box).forEach(t => {
    const on = t.dataset.viewTab === view.id;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', String(on));
  });
  $$('[data-part]', box).forEach(el => {
    const on = el.dataset.part === id;
    el.classList.toggle('sel', on);
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(on));
  });

  const [kanji, romaji] = p.jp.split(' · ');
  $('#anatomy-info').innerHTML = `
    <div class="an-info-head">
      <span class="an-info-kanji" lang="ja">${escapeHtml(kanji)}</span>
      <div><h4>${escapeHtml(p.name)}</h4><span>${escapeHtml(romaji || '')}</span></div>
    </div>
    <p>${escapeHtml(p.note)}</p>`;
  $('#an-count').textContent = `${ANATOMY_ORDER.indexOf(id) + 1} of ${ANATOMY_ORDER.length}`;
}

/* ---------- Knife vs Knife ---------- */
function renderVs() {
  const box = $('#vs');
  if (!box || !state.knives.length) return;
  const opts = state.knives.map(k => `<option value="${k.id}">${k.name}</option>`).join('');
  const a = state.vsA && state.byId[state.vsA] ? state.vsA : state.knives[0].id;
  const b = state.vsB && state.byId[state.vsB] ? state.vsB : (state.knives[1] || state.knives[0]).id;
  state.vsA = a;
  state.vsB = b;
  box.innerHTML = `
    <div class="vs-selects">
      <select id="vs-a" aria-label="First knife">${opts}</select>
      <span class="vs-mid">vs</span>
      <select id="vs-b" aria-label="Second knife">${opts}</select>
    </div>
    <div class="vs-body" id="vs-body"></div>`;
  $('#vs-a').value = a;
  $('#vs-b').value = b;
  $('#vs-a').addEventListener('change', e => { state.vsA = e.target.value; renderVsBody(); });
  $('#vs-b').addEventListener('change', e => { state.vsB = e.target.value; renderVsBody(); });
  renderVsBody();
}

function renderVsBody() {
  const body = $('#vs-body');
  if (!body) return;
  const M = CD.compareMatrix || {};
  const ka = state.byId[state.vsA];
  const kb = state.byId[state.vsB];
  const ma = M[state.vsA] || {};
  const mb = M[state.vsB] || {};
  const metrics = CD.compareMetrics || [];
  body.innerHTML = `
    <div class="vs-heads">
      <div class="vs-head">${knifeArt(ka.id)}${ka.name}</div>
      <div class="vs-head">${knifeArt(kb.id)}${kb.name}</div>
    </div>
    ${metrics.map(mt => {
      const va = ma[mt.key] || 0;
      const vb = mb[mt.key] || 0;
      const da = mt.invert ? 10 - va : va;
      const db = mt.invert ? 10 - vb : vb;
      const aWin = da > db;
      const bWin = db > da;
      return `
        <div class="vs-row">
          <div class="vs-cell ${aWin ? 'win' : ''}"><div class="vs-bar"><i style="width:${da * 10}%"></i></div><span class="vs-num">${da}</span></div>
          <div class="vs-label">${mt.label}</div>
          <div class="vs-cell right ${bWin ? 'win' : ''}"><span class="vs-num">${db}</span><div class="vs-bar"><i style="width:${db * 10}%"></i></div></div>
        </div>`;
    }).join('')}`;
}

/* ---------- Home dashboard ---------- */
function continueRecommendation() {
  const today = todayKey();
  if (!(state.daily.done && state.daily.date === today)) {
    return { title: 'Today’s Daily Dojo', label: 'Five quick questions.', cta: 'Start', action: () => openTab('daily-section') };
  }
  if (state.collected.size < state.knives.length) {
    return { title: 'Fill your rack', label: 'Discover the rest of the ten essential knives.', cta: 'Open Codex', action: () => openTab('codex') };
  }
  const left = totalKnives() - discoveredKnives();
  if (left > 0) {
    return {
      title: 'Explore the Greater Codex',
      label: `${left} ${left === 1 ? 'knife' : 'knives'} left to discover.`,
      cta: 'Explore',
      action: () => { openTab('library-section'); }
    };
  }
  if (state.steelsRead.size < state.steels.length) {
    return {
      title: 'Study the steels',
      label: 'Learn what the blades are made of.',
      cta: 'Steel Codex',
      action: () => { openTab('steel-section'); }
    };
  }
  return { title: 'Keep practising', label: 'Today’s questions are done. The Dojo is always open.', cta: 'Enter Dojo', action: () => openTab('dojo') };
}

function renderDashboard() {
  const box = $('#dashboard');
  if (!box) return;
  renderHomeRack();

  const rank = rankFor(state.xp);
  const nxt = nextRank(state.xp);
  let pct = 100;
  let toNext = 'Top rank reached 🎉';
  if (nxt) {
    const span = nxt.min - rank.min;
    pct = Math.min(100, Math.round(((state.xp - rank.min) / span) * 100));
    toNext = `${nxt.min - state.xp} XP to ${nxt.name}`;
  }

  const found = discoveredKnives();
  const total = totalKnives();
  const steelFound = state.steelsRead.size;
  const steelTotal = state.steels.length;
  const owned = ownedKnives();
  const streak = currentStreak();
  const dailyDone = state.daily.done && state.daily.date === todayKey();

  const recent = state.recent || null;
  const rec = continueRecommendation();

  const recentKnife = recent && state.knives.find(k => k.name === recent.name);
  const recentLib = recent && !recentKnife && Object.keys(state.libById).find(id => state.libById[id].name === recent.name);
  const steelNote = steelFound >= steelTotal ? `All ${steelTotal} steels read` : `${steelFound} of ${steelTotal} steels read`;
  box.innerHTML = `
    <div class="dash-cta">
      <div class="dash-cta-tx"><b>${rec.title}</b><span>${rec.label}</span></div>
      <button class="btn" id="dash-continue">${rec.cta}</button>
    </div>
    <div class="dash-grid">
      <div class="dash-card dash-rank">
        <div class="dash-rank-top">
          <span class="dash-em">${rank.emoji}</span>
          <div><div class="dash-rank-name">${rank.name}</div><div class="dash-xp">${state.xp} XP</div></div>
        </div>
        <div class="dash-bar"><i style="width:${pct}%"></i></div>
        <div class="dash-sub">${toNext}</div>
      </div>
      <div class="dash-card">
        <div class="dash-mlabel">Daily streak</div>
        <div class="dash-metric">${streak}<span class="dash-metric-sub"> ${streak === 1 ? 'day' : 'days'}</span></div>
        <div class="dash-sub">${dailyDone ? 'Done for today ✓' : (streak ? 'Play today to keep it' : 'Play today to start')}</div>
      </div>
      <div class="dash-card">
        <div class="dash-mlabel">Knives found</div>
        <div class="dash-metric">${found}<span class="dash-metric-sub"> of ${total}</span></div>
        <div class="dash-sub">${steelNote}</div>
        ${owned ? `<div class="dash-sub">You own ${owned} ${owned === 1 ? 'knife' : 'knives'}</div>` : ''}
      </div>
      <button type="button" class="dash-card dash-recent" id="dash-recent">
        <span class="dash-mlabel">${recent ? 'Latest find' : 'Start discovering'}</span>
        <span class="dash-recent-name">${recent ? escapeHtml(recent.name) : 'Your first knife'}</span>
        ${recentKnife ? knifeArt(recentKnife.id) : (recent ? (recentLib ? libArt(recentLib) : '') : knifeArt('gyuto', 'unknown'))}
      </button>
    </div>`;

  const cont = $('#dash-continue');
  if (cont) cont.addEventListener('click', rec.action);
  $('#dash-recent').addEventListener('click', () => {
    if (recentKnife) openModal(recentKnife.id);
    else if (recentLib) openLibraryModal(recentLib);
    else if (recent) switchView('codex');
    else openModal('gyuto');
  });
}

/* ---------- Boot ---------- */
async function init() {
  loadProgress();

  let data = null;
  try {
    // Prefer the JSON file (works when served over http/https).
    const res = await fetch('knives.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Failed to load knives.json');
    data = await res.json();
  } catch (e) {
    // Fallback: embedded data lets the page run straight from file://
    if (window.KNIFE_DATA) {
      data = window.KNIFE_DATA;
    } else {
      $('#knife-grid').innerHTML =
        '<p style="color:var(--clay)">Could not load the knife codex. Make sure knives-data.js is present, or run this page from a local server.</p>';
      console.error(e);
      return;
    }
  }

  state.knives = data.knives;
  state.quiz = data.quiz;
  state.byId = Object.fromEntries(data.knives.map(k => [k.id, k]));

  // Fold the extended lore (history, geometry, care, steels, techniques,
  // similar knives) into each knife record so the detail view can read it.
  if (data.lore) {
    state.knives.forEach(k => {
      if (data.lore[k.id]) Object.assign(k, data.lore[k.id]);
    });
  }

  state.stones = data.stones || [];
  state.stoneById = Object.fromEntries(state.stones.map(s => [s.id, s]));

  // Steel Codex reference data + steel questions (from codex-data.js).
  state.steels = CD.steels || [];
  state.steelById = Object.fromEntries(state.steels.map(s => [s.id, s]));
  if (Array.isArray(CD.steelQuiz) && CD.steelQuiz.length) {
    state.quiz = state.quiz.concat(CD.steelQuiz);
  }

  // Index every Greater Codex knife so the whole library is discoverable.
  buildLibraryIndex();

  pruneProgress();

  renderFilters();
  renderGrid();
  renderLibrary();
  renderCompare();
  renderStoneCompare();
  renderDojoIntro();
  renderSteelGrid();
  renderDaily();
  renderProfile();
  renderDashboard();
  renderIntroPreview();
  updateHud();
  checkAchievements();

  // events
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-back').addEventListener('click', e => {
    if (e.target === $('#modal-back')) closeModal();
  });
  $('#hud-rank').addEventListener('click', () => openTab('profile-section'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });

  // Top-right account menu: toggle the popover; close it on an outside click.
  $('#hud-account').addEventListener('click', e => { e.stopPropagation(); toggleAccountPop(); });
  $('#account-pop').addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => toggleAccountPop(false));
  document.addEventListener('keydown', onAccountKeys);
  $('#account').addEventListener('click', onAccountClick);
  $('#account').addEventListener('submit', e => { if (e.target.id === 'acct-name-form') { e.preventDefault(); onSaveDisplayName(); } });
  wirePageTabs();
  wireModalSteps();
  wireQuizTaps();
  $('#cta-explore').addEventListener('click', () => switchView('codex'));
  $('#cta-dojo').addEventListener('click', () => openTab('dojo'));

  wireDialogs();
  wireCardKeys();

  // Persistent navigation router.
  wireNav();
  wireSwipeNav();

  // My Knife Roll ownership controls (single binding; reads state.modalId).
  $('#m-own').addEventListener('change', onOwnToggle);
  $('#own-add').addEventListener('click', onOwnAdd);
  $('#m-own-list').addEventListener('input', onOwnFieldChange);
  $('#m-own-list').addEventListener('click', onOwnListClick);
  $('#finishes').addEventListener('click', onFinishesClick);
  $('#builds').addEventListener('click', onBuildsClick);

  // Live search — Codex grid, Greater Codex archive, Steel Codex.
  wireSearch('#codex-search', '#codex-search-clear', v => { state.search = v; renderGrid(); });
  wireSearch('#library-search', '#library-search-clear', v => { state.librarySearch = v; renderLibrary(); });
  wireSearch('#steel-search', '#steel-search-clear', v => { state.steelSearch = v; renderSteelGrid(); });

  // Cloud accounts, progress sync, and the leaderboard (Supabase).
  initAuth();
  wireChefSearch();
  wireRollAdd();
}

/* Shared behaviour for every pop-up: move focus in, keep Tab inside, lock the
   page behind it, start at the top, and return focus on close. */
function wireDialogs() {
  const visible = el => el.offsetParent !== null && !el.disabled;
  // Opening a knife re-renders its card, which drops focus, so remember it here.
  let lastFocus = null;
  document.addEventListener('focusin', e => { lastFocus = e.target; });
  $$('.modal-back').forEach(back => {
    let wasOpen = false;
    let opener = null;
    new MutationObserver(() => {
      const open = back.classList.contains('open');
      if (open === wasOpen) return;
      wasOpen = open;
      document.body.style.overflow = $('.modal-back.open') ? 'hidden' : '';
      if (open) {
        if (!back.contains(document.activeElement)) {
          opener = document.activeElement === document.body ? lastFocus : document.activeElement;
          back.querySelector('button')?.focus({ preventScroll: true });
        }
        back.firstElementChild.scrollTop = 0;
      } else if (opener) {
        // The card may have been re-rendered while the pop-up was open.
        const target = opener.isConnected ? opener
          : $$(`.view.is-active [data-id="${opener.dataset?.id}"]`)[0];
        if (!$('.modal-back.open')) target?.focus({ preventScroll: true });
        opener = null;
      }
    }).observe(back, { attributes: true, attributeFilter: ['class'] });

    back.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const items = $$('button, input, select, textarea, a[href]', back).filter(visible);
      if (!items.length) return;
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    });
  });
}

/* Let Enter and Space open cards and table rows, like a tap. */
function wireCardKeys() {
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (!e.target.matches('.knife-card, .steel-card, .compare tr[data-id], .rack-knife')) return;
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

/* Bind an input + clear button to a filtering callback. */
function wireSearch(inputSel, clearSel, apply) {
  const input = $(inputSel);
  const clear = $(clearSel);
  if (!input) return;
  input.addEventListener('input', () => {
    clear.hidden = !input.value;
    apply(input.value);
  });
  clear.addEventListener('click', () => {
    input.value = '';
    clear.hidden = true;
    apply('');
    input.focus();
  });
}

document.addEventListener('DOMContentLoaded', init);
