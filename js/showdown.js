/* Showdown: state, rules and rendering. Plain JavaScript, no build step. */
(function () {
  'use strict';

  var L = window.ChiliLevels;
  var S = window.ChiliSets;
  var Sound = window.ShowdownSound;
  var HELP = window.ShowdownHelp;

  var KEY = { settings: 'showdown.settings.v1', prefs: 'showdown.prefs.v1', game: 'showdown.game.v1', theme: 'chiliGames.theme.v1' }; // the theme is shared with Climb the Ladder
  var THEMES = ['light', 'paper', 'dark'];
  var TEAM_COLORS = ['#D55E00', '#0072B2', '#009E73', '#E69F00', '#8A5BB0', '#56B4E9'];
  var TEAM_NAMES = ['Red', 'Blue', 'Green', 'Gold', 'Purple', 'Sky'];
  var ROUND_TIMES = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 540, 600];
  var TEXT_SCALE = { normal: 0.86, large: 1, xl: 1.17 };
  var BOARD_TOP = { 1: 9, 2: 7.2, 3: 7.2, 4: 5.6, 5: 5.6, 6: 4.4 }; // largest problem size on a board, by problems per level (vh)
  var PICK_MS = { off: 0, short: 1000, long: 2000 };

  /* ---------- storage ---------- */

  var store = {
    get: function (k) { try { var r = window.localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full or blocked */ } },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) { /* blocked */ } }
  };

  /* ---------- small helpers ---------- */

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(n, lo, hi) { n = +n; if (isNaN(n)) n = lo; return Math.max(lo, Math.min(hi, n)); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function range(a, b) { var out = []; for (var i = a; i <= b; i++) out.push(i); return out; }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function letter(i) { return String.fromCharCode(65 + i); }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); }
  function listJoin(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (a.length > 2 ? ',' : '') + ' and ' + a[a.length - 1]; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'html') el.innerHTML = v; // only chili/icon markup and ChiliSets.formatMath output (escaped)
        else if (k === 'style' && typeof v === 'object') { for (var s in v) el.style.setProperty(s, v[s]); }
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      }
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  function math(tag, cls, text) {
    var el = h(tag, { class: cls, html: S.formatMath(text) });
    // A fraction standing alone (an answer of 1/4) is drawn larger than one inside a line of text.
    if (el.childNodes.length === 1 && el.firstChild.nodeType === 1 && el.firstChild.classList.contains('frac')) el.firstChild.classList.add('frac-solo');
    return el;
  }

  var ICONS = {
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.4c-.8.5-1.3 1-1.3 2"/><path d="M12 17.2v.1"/>',
    redo: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    example: '<path d="M4 5h16v14H4z"/><path d="M4 9h16M9 9v10"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  function icon(name) {
    return h('span', { class: 'ico-wrap', 'aria-hidden': 'true', html: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>' });
  }

  function textOn(hex) {
    var c = hex.replace('#', '');
    var rgb = [0, 2, 4].map(function (i) {
      var v = parseInt(c.substr(i, 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    var lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    return (1.05 / (lum + 0.05)) > ((lum + 0.05) / 0.05) ? '#FFFFFF' : '#000000';
  }

  /* ---------- settings ---------- */

  function defaultSettings() {
    return {
      levels: null,
      points: [1, 2, 3, 4, 5],
      order: 'shuffle',
      runOut: 'keep',
      layout: 'level',
      rounds: 10,
      perLevel: 3,
      boards: 1,
      numbered: false,
      showOptions: true,
      timerOn: true,
      roundTime: 120,
      boardTime: 8,
      timerStart: 'next',
      timeUp: 'stop',
      who: 'teams',
      teamCount: 4,
      teams: TEAM_NAMES.map(function (n, i) { return { name: n, color: i }; }),
      playerCount: 4,
      playerNames: ['', '', '', '', '', '', '', '', '', '', '', ''],
      gameJoins: true,
      method: 'pick',
      count: 'heat',
      plainPoints: 1,
      classTarget: 80,
      gameEarns: 'one',
      pick: 'seat',
      classSize: 27,
      seats: null,
      absent: { cls: [], seats: [[], [], [], [], [], []], carried: false },
      noRepeats: true,
      pickAnim: 'short',
      reveal: 'all',
      solutions: true,
      mistakes: false,
      celebration: true
    };
  }

  function defaultPrefs() {
    return { textSize: 'large', motion: 'full', sound: true, volume: 0.7, names: {}, ai: null };
  }

  // Keeps only values of the right type from saved data, so an old or broken save can't break the game.
  function merge(def, saved) {
    if (!saved || typeof saved !== 'object') return def;
    Object.keys(def).forEach(function (k) {
      var d = def[k], v = saved[k];
      if (v === undefined) return;
      if (d === null) { def[k] = v; return; }
      if (Array.isArray(d)) { if (Array.isArray(v) && v.length === d.length) def[k] = v; return; }
      if (typeof d === 'object') { def[k] = merge(d, v); return; }
      if (typeof v === typeof d) def[k] = v;
    });
    return def;
  }

  function loadSettings() {
    var s = merge(defaultSettings(), store.get(KEY.settings));
    s.teamCount = clamp(s.teamCount, 2, 6);
    s.playerCount = clamp(s.playerCount, 1, 12);
    s.classSize = clamp(s.classSize, 1, 40);
    s.rounds = clamp(s.rounds, 0, 30);
    s.boards = clamp(s.boards, 0, 10);
    s.perLevel = clamp(s.perLevel, 1, 6);
    s.boardTime = clamp(s.boardTime, 1, 30);
    s.roundTime = ROUND_TIMES.indexOf(s.roundTime) >= 0 ? s.roundTime : 120;
    s.points = s.points.map(function (p) { return clamp(p, 0, 10); });
    s.plainPoints = clamp(s.plainPoints, 1, 5);
    s.classTarget = clamp(s.classTarget, 50, 100);
    if (s.levels && !Array.isArray(s.levels)) s.levels = null;
    if (s.seats && (!Array.isArray(s.seats) || s.seats.length !== 6)) s.seats = null;
    return s;
  }

  function loadPrefs() {
    var p = merge(defaultPrefs(), store.get(KEY.prefs));
    if (!p.names || typeof p.names !== 'object') p.names = {};
    return p;
  }

  // Light, Paper or Dark: one choice for both chili games.
  function loadTheme() { var t = store.get(KEY.theme); return THEMES.indexOf(t) >= 0 ? t : THEMES[0]; }
  function setTheme(v) {
    app.theme = THEMES.indexOf(v) >= 0 ? v : THEMES[0];
    store.set(KEY.theme, app.theme);
    render();
  }

  /* ---------- app state ---------- */

  var app = {
    screen: 'start',
    text: '',
    forcedKind: '',
    parsed: null,
    settings: loadSettings(),
    prefs: loadPrefs(),
    theme: loadTheme(),
    help: null, // { tab } while Help is open; it sits over whatever screen was up
    game: null,
    history: [],
    editor: null,
    ui: freshUI()
  };

  function freshUI() {
    return { sheet: false, modal: null, zoom: null, cover: false, panelHidden: false, focus: 0, minus: null, fx: {}, pickUntil: 0, pending: null };
  }

  function saveSettings() { store.set(KEY.settings, app.settings); }
  function savePrefs() { store.set(KEY.prefs, app.prefs); }
  function persist() {
    if (!app.game) return;
    syncTimer();
    store.set(KEY.game, app.game);
  }

  function lvName(n) {
    var c = app.prefs.names && app.prefs.names[n];
    return (c && String(c).trim()) || L.level(n).name;
  }
  function chiliMarkup(n, cls) { return L.chiliSVG(n, { outline: L.needsOutline(n), cls: cls || 'chilis' }); }
  function chiliEl(n, cls) { var d = document.createElement('div'); d.innerHTML = chiliMarkup(n, cls); return d.firstChild; }

  function lvChip(n, count) {
    return h('span', { class: 'lv-chip lv-' + n }, chiliEl(n), h('span', { text: lvName(n) }), count != null ? h('b', { text: String(count) }) : null);
  }

  function parseBox() {
    var text = app.text;
    if (!text.trim()) { app.parsed = null; app.forcedKind = ''; return; }
    var kind = app.forcedKind || S.detectKind(text);
    if (kind !== 'csv' && kind !== app.forcedKind) app.forcedKind = '';
    app.parsed = S.parseSet(text, { kind: kind });
  }

  function currentSet() { return app.parsed && !app.parsed.errors.length ? app.parsed.set : null; }

  function usedLevels(set) {
    var have = S.levelCounts(set).levels;
    var want = (app.settings.levels || []).filter(function (l) { return have.indexOf(l) >= 0; });
    return want.length ? want.sort() : have.slice(0, 3);
  }

  function autoSeats(classSize, teams) {
    var base = Math.floor(classSize / teams), extra = classSize % teams, out = [];
    for (var i = 0; i < 6; i++) out.push(clamp(base + (i < extra ? 1 : 0), 1, 10));
    return out;
  }
  function seatsFor(s) {
    var auto = autoSeats(s.classSize, s.teamCount);
    if (!s.seats) return auto;
    return s.seats.map(function (n, i) { return n ? clamp(n, 1, 10) : auto[i]; });
  }

  /* ---------- game rules ---------- */

  function hasGameSide(g) { return g.sides.some(function (s) { return s.kind === 'game'; }); }
  function gameIndex(g) { for (var i = 0; i < g.sides.length; i++) if (g.sides[i].kind === 'game') return i; return -1; }

  // The sides that get marks in the scoring panel.
  function entities(g) {
    var out = [];
    g.sides.forEach(function (s, i) { if (s.kind !== 'game') out.push(i); });
    return out;
  }

  function isPlain(cfg) { return cfg.count === 'plain' && (cfg.who === 'players' || (cfg.who === 'teams' && cfg.method === 'count')); }
  function isRadio(cfg) { return cfg.layout === 'level' && (cfg.method === 'pick' || cfg.who === 'players'); }
  function usesPick(cfg) { return cfg.who !== 'players' && cfg.method === 'pick'; }
  function classPick(cfg) { return usesPick(cfg) && (cfg.who === 'class' || cfg.pick === 'class'); }
  function seatPick(cfg) { return usesPick(cfg) && cfg.who === 'teams' && cfg.pick === 'seat'; }

  function blankMarks(g) { return g.sides.map(function () { return { hit: {}, miss: {}, plain: 0 }; }); }

  function newGame() {
    var s = app.settings, set = currentSet();
    if (!set) return;
    var levels = usedLevels(set);
    var cfg = clone(s);
    cfg.levels = levels;
    cfg.seatsList = seatsFor(s);
    var sides = [];
    if (s.who === 'teams') {
      for (var t = 0; t < s.teamCount; t++) {
        var tm = s.teams[t];
        sides.push({ name: (tm.name || '').trim() || TEAM_NAMES[t], color: TEAM_COLORS[tm.color] || TEAM_COLORS[t], score: 0 });
      }
    } else if (s.who === 'class') {
      sides.push({ name: 'Class', kind: 'class', score: 0 });
      sides.push({ name: 'Game', kind: 'game', score: 0 });
    } else {
      for (var p = 0; p < s.playerCount; p++) {
        var nm = (s.playerNames[p] || '').trim();
        sides.push({ name: nm || String(p + 1), numbered: !nm, score: 0 });
      }
      if (s.playerCount === 1 && s.gameJoins) sides.push({ name: 'Game', kind: 'game', score: 0 });
    }
    var decks = {};
    levels.forEach(function (l) {
      var ids = set.questions.filter(function (q) { return q.level === l; }).map(function (q) { return q.id; });
      decks[l] = s.order === 'shuffle' ? shuffle(ids) : ids;
    });
    var g = {
      v: 1,
      set: clone(set),
      cfg: cfg,
      levels: levels,
      sides: sides,
      decks: decks,
      pos: {},
      round: 0,
      step: 'problems',
      deal: {},
      opts: {},
      timer: { total: 0, left: 0, running: false, over: false },
      revealed: {},
      open: { sol: {}, mis: {} },
      pick: null,
      pools: {},
      marks: [],
      classCount: 0,
      gains: null,
      over: false
    };
    s.absent.carried = true;
    saveSettings();
    app.history = [];
    app.ui = freshUI();
    app.game = g;
    if (!dealRound(g)) { app.game = null; toast('This set has no questions for the levels picked.'); return; }
    app.screen = 'play';
    if (g.timer.running) startTicking();
    persist();
    render();
  }

  function remaining(g, l) { return (g.decks[l] || []).length - (g.pos[l] || 0); }

  function canDeal(g) {
    var cfg = g.cfg, limit = cfg.layout === 'board' ? cfg.boards : cfg.rounds;
    if (limit && g.round >= limit) return false;
    var any = false;
    for (var i = 0; i < g.levels.length; i++) {
      var left = remaining(g, g.levels[i]);
      if (left <= 0 && cfg.runOut === 'end') return false;
      if (left > 0) any = true;
    }
    return any;
  }

  function dealRound(g) {
    if (!canDeal(g)) return false;
    var cfg = g.cfg, per = cfg.layout === 'board' ? cfg.perLevel : 1;
    var deal = {};
    g.levels.forEach(function (l) {
      var pos = g.pos[l] || 0, take = Math.min(per, Math.max(0, remaining(g, l)));
      deal[l] = g.decks[l].slice(pos, pos + take);
      g.pos[l] = pos + take;
    });
    g.round++;
    g.deal = deal;
    g.revealed = {};
    g.open = { sol: {}, mis: {} };
    g.pick = null;
    g.marks = blankMarks(g);
    g.classCount = 0;
    g.gains = null;
    g.opts = {};
    var longest = 0;
    Object.keys(deal).forEach(function (l) {
      deal[l].forEach(function (id) {
        var q = g.set.questions[id];
        if (q.time) longest = Math.max(longest, q.time);
        if (q.wrong.length) {
          var perm = range(0, q.wrong.length);
          g.opts[id] = g.set.shuffle && !q.fixed ? shuffle(perm) : perm;
        }
      });
    });
    var total = longest || (cfg.layout === 'board' ? cfg.boardTime * 60 : cfg.roundTime);
    g.timer = { total: total, left: total * 1000, running: false, over: false };
    g.step = 'problems';
    if (cfg.timerOn && cfg.timerStart === 'auto') {
      g.step = 'solving';
      g.timer.running = true;
      timerEndsAt = Date.now() + g.timer.left;
    }
    app.ui.panelHidden = false;
    app.ui.zoom = null;
    return true;
  }

  function dealtLevels(g) { return g.levels.filter(function (l) { return (g.deal[l] || []).length; }); }
  function allRevealed(g) { return dealtLevels(g).every(function (l) { return g.revealed[l]; }); }
  function nextUnrevealed(g) { var d = dealtLevels(g); for (var i = 0; i < d.length; i++) if (!g.revealed[d[i]]) return d[i]; return 0; }

  function revealNext(g) {
    var fresh = {};
    if (g.cfg.reveal === 'one') { var l = nextUnrevealed(g); if (l) { g.revealed[l] = true; fresh[l] = true; } }
    else dealtLevels(g).forEach(function (lv) { if (!g.revealed[lv]) fresh[lv] = true; g.revealed[lv] = true; });
    g.step = 'reveal';
    app.ui.fx.revealed = fresh;
    Sound.play('reveal');
  }

  function openScoring(g) {
    g.step = 'score';
    app.ui.fx.panel = true;
    app.ui.panelHidden = false;
    app.ui.focus = 0;
    app.ui.minus = null;
    if (usesPick(g.cfg) && !g.pick) drawPick(g);
  }

  function absentCount(cfg) { return (cfg.absent.cls || []).filter(function (n) { return n <= cfg.classSize; }).length; }

  /* ---------- random pick ---------- */

  function pickKeyFor(g, team) { return team == null ? 'cls' : 'seat' + team; }
  function pickAll(g, team) { return team == null ? range(1, g.cfg.classSize) : range(1, g.cfg.seatsList[team] || 1); }
  function pickAbsent(g, team) { return team == null ? (g.cfg.absent.cls || []) : ((g.cfg.absent.seats || [])[team] || []); }

  function poolDraw(g, team, prev) {
    var key = pickKeyFor(g, team);
    var absent = pickAbsent(g, team);
    var avail = pickAll(g, team).filter(function (n) { return absent.indexOf(n) < 0; });
    if (!avail.length) return 0;
    var choices = avail.filter(function (n) { return n !== prev; });
    if (!choices.length) return prev || avail[0];
    if (!g.cfg.noRepeats) return pickOne(choices);
    var pool = (g.pools[key] || []).filter(function (n) { return avail.indexOf(n) >= 0 && n !== prev; });
    if (!pool.length) pool = choices.slice();
    var n = pickOne(pool);
    pool.splice(pool.indexOf(n), 1);
    // A redraw doesn't count against No repeats: the student who was out goes back in the pool.
    if (prev && avail.indexOf(prev) >= 0 && pool.indexOf(prev) < 0) pool.push(prev);
    g.pools[key] = pool;
    return n;
  }

  function drawPick(g, team) {
    var cfg = g.cfg;
    if (!usesPick(cfg)) return;
    g.pick = g.pick || {};
    var max = 0;
    if (classPick(cfg)) {
      g.pick.cls = poolDraw(g, null, team === 'again' ? g.pick.cls : 0);
      max = cfg.classSize;
    } else {
      g.pick.seats = g.pick.seats || [];
      g.sides.forEach(function (s, i) {
        if (typeof team === 'number' && team !== i) return;
        var prev = team === undefined ? 0 : g.pick.seats[i];
        g.pick.seats[i] = poolDraw(g, i, prev);
      });
      max = 10;
    }
    var ms = PICK_MS[cfg.pickAnim] || 0;
    if (app.prefs.motion === 'reduced') ms = Math.min(ms, 500);
    app.ui.pickUntil = ms ? Date.now() + ms : 0;
    app.ui.pickTeam = typeof team === 'number' ? team : null;
    if (!ms) Sound.play('land');
    return max;
  }

  function pickAgain(team) {
    var g = app.game;
    if (!g || g.step !== 'score' || !usesPick(g.cfg)) return;
    pushHistory();
    if (classPick(g.cfg)) drawPick(g, 'again');
    else drawPick(g, typeof team === 'number' ? team : entities(g)[app.ui.focus] || 0);
    persist();
    render();
  }

  var pickTimer = null;
  function runPickAnimation() {
    if (pickTimer || !app.ui.pickUntil) return;
    var flip = 0;
    pickTimer = setInterval(function () {
      var circles = $all('.pick-circle.is-flicker');
      if (Date.now() >= app.ui.pickUntil || !circles.length) {
        clearInterval(pickTimer);
        pickTimer = null;
        app.ui.pickUntil = 0;
        circles.forEach(function (c) {
          c.textContent = c.getAttribute('data-final');
          c.classList.remove('is-flicker');
          c.classList.add('is-landed');
        });
        if (circles.length) Sound.play('land');
        return;
      }
      circles.forEach(function (c) { c.textContent = String(1 + Math.floor(Math.random() * (+c.getAttribute('data-max') || 9))); });
      if ((flip++ % 2) === 0) Sound.play('flicker');
    }, 70);
  }

  /* ---------- scoring ---------- */

  function tilesFor(g) {
    var cfg = g.cfg, tiles = [];
    if (isPlain(cfg)) tiles.push({ type: 'plain' });
    else g.levels.forEach(function (l) { tiles.push({ type: 'hit', level: l }); });
    var radio = isRadio(cfg);
    var perLevelMiss = cfg.who === 'class' && cfg.method === 'pick' && cfg.gameEarns === 'level';
    var missEarns = cfg.who === 'class' || hasGameSide(g);
    if (radio || missEarns) {
      if (perLevelMiss) g.levels.forEach(function (l) { tiles.push({ type: 'miss', level: l }); });
      else tiles.push({ type: 'miss', level: 0 });
    }
    return tiles;
  }

  function markCount(m, t) {
    if (t.type === 'plain') return m.plain || 0;
    var bag = t.type === 'hit' ? m.hit : m.miss;
    return bag[t.level] || 0;
  }

  function markTile(i, t, delta) {
    var g = app.game;
    if (!g || g.step !== 'score') return;
    pushHistory();
    var m = g.marks[i];
    var cfg = g.cfg;
    if (delta === -1) {
      if (t.type === 'plain') m.plain = Math.max(0, (m.plain || 0) - 1);
      else { var bag = t.type === 'hit' ? m.hit : m.miss; bag[t.level] = Math.max(0, (bag[t.level] || 0) - 1); }
      Sound.play('untap');
    } else if (isRadio(cfg)) {
      var on = markCount(m, t) > 0;
      g.marks[i] = { hit: {}, miss: {}, plain: 0 };
      if (!on) {
        if (t.type === 'plain') g.marks[i].plain = 1;
        else (t.type === 'hit' ? g.marks[i].hit : g.marks[i].miss)[t.level] = 1;
        // One student from the class: only that student's team scores this round.
        if (cfg.who === 'teams' && classPick(cfg)) g.marks.forEach(function (x, j) { if (j !== i) g.marks[j] = { hit: {}, miss: {}, plain: 0 }; });
        var ents = entities(g), at = ents.indexOf(i);
        if (at >= 0 && at < ents.length - 1 && !(cfg.who === 'teams' && classPick(cfg))) app.ui.focus = at + 1;
        else app.ui.focus = Math.max(0, at);
      }
      Sound.play(on ? 'untap' : (t.type === 'miss' ? 'miss' : 'tap'));
    } else {
      if (t.type === 'plain') m.plain = (m.plain || 0) + 1;
      else { var b = t.type === 'hit' ? m.hit : m.miss; b[t.level] = (b[t.level] || 0) + 1; }
      if (cfg.who === 'teams' && classPick(cfg)) g.marks.forEach(function (x, j) { if (j !== i) g.marks[j] = { hit: {}, miss: {}, plain: 0 }; });
      app.ui.focus = Math.max(0, entities(g).indexOf(i));
      Sound.play(t.type === 'miss' ? 'miss' : 'tap');
    }
    persist();
    renderPlayParts();
  }

  function setPlain(i, n) {
    var g = app.game;
    pushHistory();
    g.marks[i].plain = clamp(Math.round(n), 0, 99);
    persist();
  }

  function classNeed(cfg) {
    var present = Math.max(1, cfg.classSize - absentCount(cfg));
    return { present: present, need: Math.ceil(cfg.classTarget / 100 * present - 1e-9) };
  }

  function computeGains(g) {
    var cfg = g.cfg, gains = g.sides.map(function () { return 0; });
    var pts = function (l) { return cfg.points[l - 1] || 0; };
    if (cfg.who === 'class' && cfg.method === 'count') {
      var c = classNeed(cfg);
      if (g.classCount >= c.need) gains[0] = 1; else gains[1] = 1;
      return gains;
    }
    var gi = gameIndex(g), plain = isPlain(cfg);
    g.marks.forEach(function (m, i) {
      if (!m || g.sides[i].kind === 'game') return;
      var v = 0;
      if (plain) v = (m.plain || 0) * (cfg.who === 'players' ? 1 : cfg.plainPoints);
      else Object.keys(m.hit).forEach(function (l) { v += (m.hit[l] || 0) * pts(+l); });
      gains[i] += v;
      if (gi >= 0) {
        Object.keys(m.miss).forEach(function (l) {
          var k = m.miss[l] || 0;
          gains[gi] += (+l > 0 && cfg.who === 'class' && cfg.gameEarns === 'level') ? k * pts(+l) : k;
        });
      }
    });
    return gains;
  }

  function addPoints(g) {
    var from = {};
    $all('[data-gain-for]').forEach(function (el) { from[el.getAttribute('data-gain-for')] = el.getBoundingClientRect(); });
    var box = $('.panel');
    var fallback = box ? box.getBoundingClientRect() : null;
    pushHistory('barrier');
    var gains = computeGains(g);
    gains.forEach(function (v, i) { g.sides[i].score += v; });
    g.gains = gains;
    g.step = 'points';
    app.ui.pending = { gains: gains, from: from, fallback: fallback };
    app.ui.panelHidden = false;
  }

  /* ---------- steps ---------- */

  function nextLabel(g) {
    var cfg = g.cfg;
    switch (g.step) {
      case 'problems': return cfg.timerOn ? 'Start' : 'Boards up';
      case 'solving': return 'Boards up';
      case 'boardsup': return cfg.reveal === 'one' ? 'Reveal ' + lvName(nextUnrevealed(g) || g.levels[0]) : 'Reveal';
      case 'reveal': return cfg.reveal === 'one' && !allRevealed(g) ? 'Reveal ' + lvName(nextUnrevealed(g)) : 'Score';
      case 'score': return 'Add points';
      case 'points': return canDeal(g) ? (cfg.layout === 'board' ? 'Next board' : 'Next round') : 'Final scores';
    }
    return 'Next';
  }

  function boardsUp(g, timeUp) {
    g.step = 'boardsup';
    showBanner();
    Sound.play(timeUp ? 'end' : 'boards');
  }

  function next() {
    var g = app.game;
    if (!g || app.screen !== 'play') return;
    app.ui.zoom = null;
    $all('.banner').forEach(function (b) { b.remove(); });
    switch (g.step) {
      case 'problems':
        pushHistory('step');
        if (g.cfg.timerOn) { g.step = 'solving'; startTimer(); Sound.play('start'); }
        else boardsUp(g);
        break;
      case 'solving':
        pushHistory('step');
        stopTimer();
        g.timer.left = 0;
        boardsUp(g);
        break;
      case 'boardsup':
        pushHistory('step');
        stopTimer();
        revealNext(g);
        break;
      case 'reveal':
        pushHistory('step');
        if (g.cfg.reveal === 'one' && !allRevealed(g)) revealNext(g);
        else openScoring(g);
        break;
      case 'score':
        addPoints(g);
        break;
      case 'points':
        pushHistory('barrier');
        if (!dealRound(g)) { endGame(); return; }
        if (g.timer.running) startTicking();
        break;
    }
    persist();
    render();
  }

  function canBack() {
    for (var i = app.history.length - 1; i >= 0; i--) {
      if (app.history[i].kind === 'barrier') return false;
      if (app.history[i].kind === 'step') return true;
    }
    return false;
  }

  function back() {
    if (!canBack()) return;
    var e;
    do { e = app.history.pop(); } while (e && e.kind !== 'step');
    if (e) restore(e.state);
  }

  function pushHistory(kind) {
    if (!app.game) return;
    syncTimer();
    app.history.push({ kind: kind || 'act', state: JSON.stringify(app.game) });
    if (app.history.length > 300) app.history.shift();
  }

  function undo() {
    var e = app.history.pop();
    if (e) restore(e.state);
  }

  function restore(json) {
    stopTicking();
    app.game = JSON.parse(json);
    app.ui.panelHidden = false;
    app.ui.pending = null;
    app.ui.minus = null;
    app.ui.pickUntil = 0;
    if (app.game.timer.running) { timerEndsAt = Date.now() + app.game.timer.left; startTicking(); }
    persist();
    render();
  }

  function endGame() {
    var g = app.game;
    if (!g) return;
    stopTicking();
    if (g.timer) g.timer.running = false;
    g.over = true;
    g.step = 'end';
    app.ui = freshUI();
    app.screen = 'end';
    persist();
    render();
  }

  function leaveEnd(to) {
    store.del(KEY.game);
    app.game = null;
    app.history = [];
    if (to === 'again') { askAbsentThen(newGame); return; }
    app.screen = 'start';
    render();
  }

  /* ---------- timer ---------- */

  var timerEndsAt = 0;
  var ticker = null;
  var lastSecond = -1;
  var lastSave = 0;

  function syncTimer() {
    var g = app.game;
    if (g && g.timer && g.timer.running) g.timer.left = timerEndsAt - Date.now();
  }

  function startTimer() {
    var g = app.game;
    if (!g) return;
    g.timer.running = true;
    timerEndsAt = Date.now() + g.timer.left;
    startTicking();
  }

  function stopTimer() {
    var g = app.game;
    if (!g) return;
    syncTimer();
    g.timer.running = false;
    stopTicking();
  }

  function startTicking() {
    if (ticker) return;
    lastSecond = -1;
    ticker = setInterval(tick, 100);
  }
  function stopTicking() { if (ticker) { clearInterval(ticker); ticker = null; } }

  function tick() {
    var g = app.game;
    if (!g || !g.timer.running || app.screen !== 'play') { stopTicking(); return; }
    g.timer.left = timerEndsAt - Date.now();
    if (g.timer.left <= 0 && !g.timer.over && (g.step === 'solving' || g.step === 'problems')) {
      pushHistory('step');
      if (g.cfg.timeUp === 'overtime') g.timer.over = true;
      else { g.timer.running = false; g.timer.left = 0; stopTicking(); }
      boardsUp(g, true);
      persist();
      render();
      return;
    }
    var sec = Math.ceil(g.timer.left / 1000);
    if (sec !== lastSecond) {
      if (lastSecond !== -1 && sec <= 5 && sec > 0 && g.step === 'solving') Sound.play('tick');
      lastSecond = sec;
    }
    if (Date.now() - lastSave > 3000) { lastSave = Date.now(); persist(); }
    updateTimerDom();
  }

  function toggleTimer() {
    var g = app.game;
    if (!g || !g.cfg.timerOn) return;
    if (g.step === 'problems') { next(); return; }
    if (g.step !== 'solving' && !(g.step === 'boardsup' && g.timer.over)) return;
    if (g.timer.running) stopTimer(); else startTimer();
    persist();
    render();
  }

  function addTime() {
    var g = app.game;
    if (!g || !g.cfg.timerOn) return;
    if (['problems', 'solving', 'boardsup'].indexOf(g.step) < 0) return;
    pushHistory();
    syncTimer();
    var t = g.timer;
    if (t.left < 0) t.left = 0;
    t.left += 30000;
    t.total = Math.max(t.total, Math.ceil(t.left / 1000));
    t.over = false;
    if (g.step === 'boardsup') { g.step = 'solving'; t.running = true; }
    if (t.running) { timerEndsAt = Date.now() + t.left; startTicking(); }
    persist();
    render();
  }

  function updateTimerDom() {
    var g = app.game, el = $('.timer');
    if (!g || !el) return;
    var t = g.timer;
    var left = t.running ? timerEndsAt - Date.now() : t.left;
    var num = $('.timer-num', el), bar = $('.timer-bar i', el);
    if (t.over || left < 0) {
      num.textContent = '+' + fmtTime(Math.floor(-left / 1000));
      if (bar) bar.style.transform = 'scaleX(0)';
    } else {
      num.textContent = fmtTime(Math.ceil(left / 1000));
      if (bar) bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / (t.total * 1000))) + ')';
    }
    el.classList.toggle('is-low', !t.over && left > 0 && left <= 10000 && g.step !== 'problems');
    el.classList.toggle('is-over', !!t.over);
    el.classList.toggle('is-paused', !t.running && g.step === 'solving');
  }

  /* ---------- banner, toast, flying points, celebration ---------- */

  function showBanner() {
    $all('.banner').forEach(function (b) { b.remove(); });
    var b = h('div', { class: 'banner', role: 'status', text: 'Boards up' });
    document.body.appendChild(b);
    setTimeout(function () { b.remove(); }, 2000);
  }

  var toastTimer = null;
  function toast(text) {
    var t = $('.toast') || h('div', { class: 'toast', role: 'status' });
    t.textContent = text;
    t.style.cssText = 'position:fixed;left:50%;bottom:4vh;transform:translateX(-50%);z-index:95;padding:1.4vh 2.6vh;background:var(--ink);color:var(--paper);font-size:clamp(15px,2.4vh,30px);font-weight:600;';
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.remove(); }, 2600);
  }

  function flyPoints() {
    var p = app.ui.pending;
    if (!p) return;
    app.ui.pending = null;
    var reduced = app.prefs.motion === 'reduced';
    var any = false;
    p.gains.forEach(function (v, i) {
      var chip = $('.chip[data-i="' + i + '"]');
      if (!chip || !v) return;
      any = true;
      var to = chip.getBoundingClientRect();
      var from = p.from[i] || p.fallback || { left: to.left, top: to.top - 200, width: to.width, height: 0 };
      var el = h('div', { class: 'fly', text: '+' + v });
      document.body.appendChild(el);
      var w = el.offsetWidth, ht = el.offsetHeight;
      var x0 = from.left + from.width / 2 - w / 2, y0 = from.top + from.height / 2 - ht / 2;
      var x1 = to.left + to.width / 2 - w / 2, y1 = to.top + to.height / 2 - ht / 2;
      if (reduced) { x0 = x1; y0 = y1 - ht; }
      el.style.left = '0px';
      el.style.top = '0px';
      el.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)';
      el.getBoundingClientRect();
      requestAnimationFrame(function () {
        el.style.transform = 'translate(' + x1 + 'px,' + y1 + 'px) scale(0.7)';
        el.style.opacity = '0';
      });
      setTimeout(function () {
        el.remove();
        var pts = $('.pts', chip);
        if (pts) pts.textContent = String(app.game ? app.game.sides[i].score : '');
        chip.classList.add('is-bump');
      }, 720);
    });
    if (any) Sound.play('points');
  }

  function celebrate(fromEl) {
    if (!app.settings.celebration || !fromEl) return;
    var layer = h('div', { class: 'confetti', 'aria-hidden': 'true' });
    document.body.appendChild(layer);
    Sound.play('celebrate');
    var r = fromEl.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (app.prefs.motion === 'reduced') {
      for (var k = 0; k < 10; k++) {
        var c = chiliEl(1 + (k % 3));
        c.style.transform = 'translate(' + (cx + Math.cos(k / 10 * 6.28) * r.width * 0.75) + 'px,' + (cy + Math.sin(k / 10 * 6.28) * r.height * 1.4) + 'px)';
        c.classList.add('fade-in');
        layer.appendChild(c);
      }
      setTimeout(function () { layer.remove(); }, 2600);
      return;
    }
    var parts = [], vh = window.innerHeight / 100;
    for (var i = 0; i < 46; i++) {
      var el = chiliEl(1);
      layer.appendChild(el);
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      var sp = (55 + Math.random() * 60) * vh / 60;
      parts.push({ el: el, x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 360, vr: (Math.random() - 0.5) * 16, s: 0.6 + Math.random() * 0.8 });
    }
    var start = performance.now();
    (function frame(now) {
      var t = now - start;
      parts.forEach(function (p) {
        p.vy += 0.045 * vh;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.el.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + p.r + 'deg) scale(' + p.s + ')';
      });
      if (t < 3400 && document.body.contains(layer)) requestAnimationFrame(frame);
      else layer.remove();
    })(start);
  }

  /* ---------- text fitting ---------- */

  // A box overflows if its content is taller or wider than it, or any line in it is wider than its line box
  // (unwrapped text can run into the box's right padding without making the box itself scroll).
  function overflows(el) {
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return true;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (c.scrollWidth > c.clientWidth + 1) return true;
    return false;
  }
  function anyOver(parts) { for (var i = 0; i < parts.length; i++) if (overflows(parts[i])) return true; return false; }

  // Largest size that fits: first without wrapping (down to min), then wrapped (down to floor).
  function fit(box, parts, max, min, floor) {
    box.classList.remove('is-floor');
    box.classList.add('nowrap');
    var s = max;
    box.style.fontSize = s + 'px';
    while (anyOver(parts) && s > min) { s = Math.max(min, s * 0.92); box.style.fontSize = s + 'px'; }
    if (!anyOver(parts)) return;
    box.classList.remove('nowrap');
    s = max;
    box.style.fontSize = s + 'px';
    while (anyOver(parts) && s > floor) { s = Math.max(floor, s * 0.92); box.style.fontSize = s + 'px'; }
    // Still too big at the smallest size: let very long words break rather than be cut off.
    if (anyOver(parts)) box.classList.add('is-floor');
  }

  // A word problem, as opposed to an expression like 1,625 ÷ 22: three or more words, or simply long.
  function isProse(text) {
    var words = text.match(/[A-Za-z]{2,}/g);
    return text.length > 30 || (!!words && words.length >= 3);
  }

  // q: the problem; o: its options; a: its answer (defaults to the option size).
  function setSize(b, q, o, a) { b.style.fontSize = q + 'px'; b.style.setProperty('--o', o + 'px'); b.style.setProperty('--a', (a || o) + 'px'); }

  var MIN_LINE = 16; // a word problem's lines hold at least about this many characters

  // Problem text snaps to a short ladder of sizes (in vh), so rounds look alike and a size only ever
  // changes by one clear step. 4.4, 3 and 2.2 are also the app's heading, name and text sizes (--t-3, --t-2, --t-1).
  var STEPS = [11, 9, 7.2, 5.6, 4.4, 3.6, 3, 2.6, 2.2];
  function stepAtOrBelow(v) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i] <= v + 0.001) return STEPS[i]; return STEPS[STEPS.length - 1]; }
  function stepBelow(v) { return STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(v) + 1)]; }

  // Text sizes for the problems on screen together:
  //  - expressions share one large size and each stays on one line;
  //  - word problems share one smaller reading size and wrap into lines of a comfortable length;
  //  - the two stay in proportion: expressions are never more than twice the reading size;
  //  - answers share one size on every problem; options match it under expressions and follow the text under word problems;
  //  - options that don't fit two to a row go one to a row before anything shrinks.
  // o: { unit: px per vh (with the text-size setting), top / read: largest steps for expressions / word problems,
  //      ans: largest answer step, floor: smallest step }
  function fitGroup(boxes, o) {
    if (!boxes.length) return;
    var steps = STEPS.filter(function (s) { return s <= o.top && s >= o.floor; });
    var floor = steps[steps.length - 1];
    var items = boxes.map(function (b) {
      var q = $('.q', b);
      b.classList.remove('is-tight', 'is-floor', 'nowrap', 'is-prose', 'is-list');
      return { b: b, prose: !!q && isProse(q.textContent.trim()), pairs: !!$('.opts.is-pairs', b) };
    });
    // Does this box fit at these sizes? Options try two to a row first, then one to a row.
    var fits = function (it, q, opt, ans) {
      setSize(it.b, q * o.unit, opt * o.unit, ans * o.unit);
      it.b.classList.remove('is-list');
      if (!overflows(it.b)) return true;
      if (!it.pairs) return false;
      it.b.classList.add('is-list');
      if (!overflows(it.b)) return true;
      it.b.classList.remove('is-list');
      return false;
    };
    var first = function (list, test) { for (var i = 0; i < list.length; i++) if (test(list[i])) return list[i]; return null; };
    var exprs = function () { return items.filter(function (it) { return !it.prose; }); };

    // Expressions: the largest step at which every one fits on its line. Answers are tried at their
    // smallest here, so only the problem itself decides the size.
    var big = steps[0];
    exprs().forEach(function (it) {
      var s = first(steps, function (s) { return fits(it, s, floor, floor); });
      if (s === null) it.prose = true; // too long for one line at any size: wrap it like a word problem
      else big = Math.min(big, s);
    });

    // Answers: one size on every problem, the largest that fits under the expressions.
    var ansSteps = function (cap) {
      var l = STEPS.filter(function (s) { return s <= Math.min(o.ans, cap) && s >= floor; });
      return l.length ? l : [floor];
    };
    var ans = first(ansSteps(stepBelow(big)), function (a) { return exprs().every(function (it) { return fits(it, big, a, a); }); }) || floor;

    // Word problems: the largest step at which every one fits, with lines of a comfortable length.
    var read = Infinity;
    var optFor = function (r, a) { return Math.min(a, stepBelow(r)); };
    items.forEach(function (it) {
      if (!it.prose) return;
      it.b.classList.add('is-prose');
      var cs = getComputedStyle(it.b);
      var w = it.b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var cap = Math.min(o.read, big, w / (MIN_LINE * 0.52) / o.unit);
      var tries = steps.filter(function (s) { return s <= cap + 0.001; });
      if (!tries.length) tries = [floor];
      var s = first(tries, function (s) { return fits(it, s, optFor(s, ans), ans); });
      if (s !== null) { read = Math.min(read, s); return; }
      // Last resort (a very long problem with options on a small screen): go below the smallest step
      // rather than cut anything off. Zoom still shows it full size.
      it.tight = true;
      it.b.classList.add('is-tight');
      if (it.pairs) it.b.classList.add('is-list');
      var px = floor * o.unit, os = optFor(floor, ans) * o.unit, as = ans * o.unit;
      if (it.pairs) { setSize(it.b, px, os, as); if (overflows(it.b)) it.b.classList.remove('is-list'); }
      while (overflows(it.b) && px > 11) { px = Math.max(11, px * 0.94); os = Math.max(11, os * 0.94); as = Math.max(os, as * 0.94); setSize(it.b, px, os, as); }
      if (overflows(it.b)) it.b.classList.add('is-floor');
    });

    if (isFinite(read)) { big = Math.min(big, stepAtOrBelow(read * 2)); ans = Math.min(ans, ansSteps(stepBelow(big))[0]); }
    var anyList = false;
    items.forEach(function (it) {
      if (it.tight) return;
      if (!it.prose) fits(it, big, ans, ans); else fits(it, read, optFor(read, ans), ans);
      if (it.b.classList.contains('is-list')) anyList = true;
    });
    // One option layout on screen: if any level needs one to a row, the others follow where they fit.
    if (anyList) items.forEach(function (it) {
      if (!it.pairs || it.tight || it.b.classList.contains('is-list')) return;
      it.b.classList.add('is-list');
      if (overflows(it.b)) it.b.classList.remove('is-list');
    });
  }

  // The answer key: every answer at one size, the largest step at which they all fit.
  function fitKey(cards, boxes, unit) {
    boxes.forEach(function (b) {
      b.classList.remove('is-tight', 'is-floor', 'is-prose', 'is-list', 'nowrap');
      var a = $('.ans, .opt.is-right', b);
      if (a) a.style.whiteSpace = a.textContent.length <= 16 ? 'nowrap' : '';
    });
    var bodies = $all('.card-body', cards);
    var steps = [5.6, 4.4, 3.6, 3, 2.6];
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i] * unit;
      boxes.forEach(function (b) { setSize(b, s, s, s); });
      // Width is checked on each answer; height on the columns (a fraction may poke past its own line).
      var wide = boxes.some(function (b) { return b.scrollWidth > b.clientWidth + 1; });
      if (!wide && cards.scrollHeight <= cards.clientHeight + 1 && !bodies.some(overflows)) return;
    }
  }

  // Level names never break or get cut off: the whole level pill (chilis and name) shrinks until the name fits.
  function fitNames() {
    $all('.cards').forEach(function (cards) {
      var tags = $all('.lv-tag', cards);
      // Each pill shrinks until its name fits on one line. If one would get too small,
      // every pill in the row stacks its chilis above the name instead, so the row stays matched.
      var shrink = function (floorOf) {
        var low = false;
        tags.forEach(function (tag) {
          var name = $('.lv-name', tag);
          tag.style.fontSize = '';
          var s = parseFloat(getComputedStyle(tag).fontSize), floor = floorOf(s);
          while (name && name.scrollWidth > name.clientWidth + 1 && s > floor) { s *= 0.93; tag.style.fontSize = s + 'px'; }
          if (name && name.scrollWidth > name.clientWidth + 1) low = true;
        });
        return low;
      };
      cards.classList.remove('is-stacked');
      if (shrink(function (s) { return Math.max(14, s * 0.72); })) {
        cards.classList.add('is-stacked');
        shrink(function (s) { return Math.max(12, s * 0.5); });
      }
      // All the pills in a row share the smallest size.
      var least = Math.min.apply(null, tags.map(function (t) { return parseFloat(getComputedStyle(t).fontSize); }));
      if (isFinite(least)) tags.forEach(function (t) { t.style.fontSize = least + 'px'; });
    });
    $all('.zoom .lv-tag').forEach(function (t) { t.style.fontSize = ''; });
  }

  function fitAll() {
    fitNames();
    var vh = window.innerHeight / 100;
    var scale = TEXT_SCALE[app.prefs.textSize] || 1;
    var unit = vh * scale;
    $all('.cards[data-layout="level"]').forEach(function (cards) {
      if (cards.classList.contains('is-key')) { fitKey(cards, $all('.card-body', cards), unit); return; }
      var n = +cards.getAttribute('data-n') || 3;
      fitGroup($all('.card-body', cards), { unit: unit, top: n <= 2 ? 11 : 9, read: n <= 2 ? 7.2 : 5.6, ans: 4.4, floor: 3 });
    });
    $all('.cards[data-layout="board"]').forEach(function (cards) {
      if (cards.classList.contains('is-key')) { fitKey(cards, $all('.prob[data-q]', cards), unit); return; }
      var per = +cards.getAttribute('data-per') || 3, top = BOARD_TOP[per] || 4.4;
      fitGroup($all('.prob', cards), { unit: unit, top: top, read: Math.min(4.4, stepBelow(top)), ans: 4.4, floor: 2.2 });
    });
    $all('.zoom .card-body').forEach(function (b) { fit(b, [b], 20 * vh * scale, 11 * vh, 3 * vh); });
  }

  var fitQueued = false;
  function queueFit() {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(function () { fitQueued = false; fitAll(); });
  }

  /* ---------- rendering ---------- */

  function render() {
    document.documentElement.setAttribute('data-motion', app.prefs.motion === 'reduced' ? 'reduced' : 'full');
    document.documentElement.setAttribute('data-theme', app.theme);
    Sound.setEnabled(app.prefs.sound);
    Sound.setVolume(app.prefs.volume);
    var root = $('#app');
    var old = $('.screen', root);
    var keepScroll = old && old.getAttribute('data-screen') === app.screen ? old.scrollTop : 0;
    var active = document.activeElement;
    var focusKey = active && active.getAttribute ? active.getAttribute('data-fk') : null;
    root.textContent = '';
    var el;
    if (app.screen === 'setup') el = renderSetup();
    else if (app.screen === 'play' && app.game) el = renderPlay();
    else if (app.screen === 'end' && app.game) el = renderEnd();
    else if (app.screen === 'editor') el = renderEditor();
    else { app.screen = 'start'; el = renderStart(); }
    el.setAttribute('data-screen', app.screen);
    root.appendChild(el);
    if (keepScroll) el.scrollTop = keepScroll;
    renderLayer();
    if (focusKey) { var f = $('[data-fk="' + focusKey + '"]'); if (f) f.focus({ preventScroll: true }); }
    if (app.screen === 'play') {
      updateTimerDom();
      fitAll();
      runPickAnimation();
      if (app.ui.pending) flyPoints();
      app.ui.fx = {};
    }
    if (app.screen === 'end' && app.ui.celebrate !== false) {
      app.ui.celebrate = false;
      requestAnimationFrame(function () { celebrate($('.podium .is-win[data-cheer]')); });
    }
  }

  // Re-renders the play screen without replaying entrance effects.
  function renderPlayParts() {
    app.ui.fx = {};
    render();
  }

  function seg(options, value, onPick, opts) {
    opts = opts || {};
    var wrap = h('div', { class: 'seg' + (opts.fit ? ' seg-fit' : ''), role: 'radiogroup', 'aria-label': opts.label || null });
    options.forEach(function (o) {
      var b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(o[0] === value), 'data-fk': opts.key ? opts.key + ':' + o[0] : null,
        onclick: function () { if (o[0] !== value) onPick(o[0]); } }, o[1], o[2] ? h('small', { text: o[2] }) : null);
      wrap.appendChild(b);
    });
    return wrap;
  }

  function stepper(value, list, onChange, opts) {
    opts = opts || {};
    var i = list.indexOf(value);
    if (i < 0) i = 0;
    var fmt = opts.format || String;
    return h('div', { class: 'stepper' + (opts.small ? ' stepper-sm' : ''), role: 'group', 'aria-label': opts.label || null },
      h('button', { type: 'button', 'aria-label': 'Less', disabled: i <= 0, 'data-fk': opts.key ? opts.key + ':-' : null, onclick: function () { onChange(list[i - 1]); } }, '−'),
      h('output', { text: fmt(list[i]) }),
      h('button', { type: 'button', 'aria-label': 'More', disabled: i >= list.length - 1, 'data-fk': opts.key ? opts.key + ':+' : null, onclick: function () { onChange(list[i + 1]); } }, '+'));
  }

  function field(label, control, cls) {
    return h('div', { class: 'field' + (cls ? ' ' + cls : '') }, h('span', { class: 'label', text: label }), control);
  }

  function msgList(msgs, onJump) {
    if (!msgs.length) return null;
    var ul = h('ul', { class: 'msgs', 'aria-label': 'Problems in the set' });
    msgs.forEach(function (m) {
      ul.appendChild(h('li', { class: 'msg msg-' + m.kind },
        m.where && onJump ? h('button', { type: 'button', class: 'where', onclick: function () { onJump(m); } }, m.where) : (m.where ? h('span', { class: 'tag', text: m.where }) : null),
        h('span', { text: m.where ? m.text : m.message })));
    });
    return ul;
  }

  /* ---------- Start screen ---------- */

  function renderStart() {
    var wrap = h('section', { class: 'screen start', 'aria-label': 'Start' });
    wrap.appendChild(h('header', { class: 'start-top' }, h('h1', { class: 'wordmark' }, 'Showdown', chiliEl(3)), helpBtn('sets')));

    var box = h('textarea', {
      class: 'paste', spellcheck: 'false', 'aria-label': 'Question set', 'data-fk': 'paste',
      placeholder: 'Paste a question set here.\n\nText, or cells copied from a spreadsheet.',
      oninput: function () { app.text = box.value; if (!box.value.trim()) app.forcedKind = ''; queueParse(); }
    });
    box.value = app.text;
    var info = h('div', { class: 'start-info' });
    wrap.appendChild(h('div', { class: 'paste-col' }, box, info));

    var fileIn = h('input', { type: 'file', accept: '.txt,.csv,text/plain,text/csv', hidden: true, onchange: function () { openFile(fileIn.files[0]); fileIn.value = ''; } });
    var side = h('div', { class: 'side-col' },
      h('div', { class: 'side-btns' },
        h('button', { type: 'button', class: 'btn', onclick: function () { fileIn.click(); } }, icon('file'), 'Open file'),
        h('button', { type: 'button', class: 'btn', onclick: openEditor }, icon('edit'), 'Open in editor'),
        h('button', { type: 'button', class: 'btn', onclick: openAI }, icon('spark'), 'AI instructions'),
        h('button', { type: 'button', class: 'btn', onclick: function () { app.text = S.EXAMPLE_TEXT; app.forcedKind = ''; parseBox(); render(); } }, icon('example'), 'Load example')),
      fileIn,
      renderRecent());
    wrap.appendChild(side);

    var foot = h('div', { class: 'start-foot' }, h('div', { class: 'set-summary' }),
      h('div', { class: 'foot-actions' },
        app.game && !app.game.over ? h('button', { type: 'button', class: 'btn btn-lg', onclick: resumeGame }, 'Resume game') : null,
        h('button', { type: 'button', class: 'btn btn-primary btn-lg', 'data-fk': 'start-next', onclick: goSetup }, 'Next')));
    wrap.appendChild(foot);
    refreshStartInfo(wrap);
    return wrap;
  }

  function renderRecent() {
    var list = S.recentSets();
    if (!list.length) return null;
    var ul = h('ul', { class: 'recent-list' });
    list.forEach(function (e) {
      ul.appendChild(h('li', { class: 'recent-item' },
        h('button', { type: 'button', class: 'btn', title: e.title || 'Untitled set', onclick: function () { app.text = e.text; app.forcedKind = e.kind === 'csv' ? 'csv' : ''; parseBox(); render(); } },
          h('span', { text: e.title || 'Untitled set' })),
        h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': 'Delete ' + (e.title || 'untitled set') + ' from this list', title: 'Delete from this list',
          onclick: function () { S.forgetSet(e.id); render(); } }, icon('close'))));
    });
    return h('div', { class: 'recent' }, h('span', { class: 'label', text: 'Recent sets' }), ul);
  }

  var parseTimer = null;
  function queueParse() {
    clearTimeout(parseTimer);
    parseTimer = setTimeout(function () { parseBox(); refreshStartInfo($('.start')); }, 180);
  }

  function setSummary(set) {
    var c = S.levelCounts(set);
    return [h('span', { class: 'set-title', text: set.title || 'Untitled set' })].concat(c.levels.map(function (l) { return lvChip(l, c.counts[l]); }));
  }

  function refreshStartInfo(wrap) {
    if (!wrap) return;
    var info = $('.start-info', wrap), sum = $('.set-summary', wrap), nextBtn = $('[data-fk="start-next"]', wrap);
    info.textContent = '';
    sum.textContent = '';
    var p = app.parsed;
    if (p) {
      add(info, msgList(p.errors.concat(p.warnings), function (m) { jumpToLine($('.paste'), m.line); }));
      if (!p.errors.length) add(sum, setSummary(p.set));
    }
    nextBtn.disabled = !p || p.errors.length > 0;
  }

  function jumpToLine(ta, line) {
    if (!ta || !line) return;
    var lines = ta.value.split('\n'), start = 0;
    for (var i = 0; i < line - 1 && i < lines.length; i++) start += lines[i].length + 1;
    var end = start + (lines[line - 1] || '').length;
    ta.focus();
    ta.setSelectionRange(start, end);
    var lh = parseFloat(getComputedStyle(ta).lineHeight) || 24;
    ta.scrollTop = Math.max(0, (line - 3) * lh);
  }

  function openFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      app.text = String(reader.result || '').replace(/^﻿/, '');
      app.forcedKind = /\.csv$/i.test(file.name) ? 'csv' : '';
      parseBox();
      render();
    };
    reader.onerror = function () { toast("That file couldn't be opened."); };
    reader.readAsText(file);
  }

  function goSetup() {
    parseBox();
    var p = app.parsed;
    if (!p || p.errors.length) { render(); return; }
    S.rememberSet(app.text, p.kind, p.set.title);
    app.screen = 'setup';
    render();
  }

  function resumeGame() {
    if (!app.game) return;
    app.ui = freshUI();
    app.screen = 'play';
    if (app.game.timer.running) { timerEndsAt = Date.now() + app.game.timer.left; startTicking(); }
    render();
  }

  /* ---------- Setup screen ---------- */

  function setS(k, v) {
    app.settings[k] = v;
    saveSettings();
    render();
  }

  // One settings row: the label on the left, its control on the right, on one shared grid.
  function row(label, control, cls) {
    return h('div', { class: 'row' + (cls ? ' ' + cls : '') },
      typeof label === 'string' ? h('span', { class: 'row-label', text: label }) : h('div', { class: 'row-label' }, label),
      h('div', { class: 'row-ctl' }, control));
  }

  // A titled group of rows on one white sheet.
  function section(title) {
    var body = h('div', { class: 'sec-body' });
    for (var i = 1; i < arguments.length; i++) add(body, arguments[i]);
    return h('section', { class: 'sec' }, title ? h('h2', { class: 'sec-title', text: title }) : null, body);
  }

  function onOff(value, onPick, key) {
    return seg([[true, 'On'], [false, 'Off']], value, onPick, { key: key });
  }

  function renderSetup() {
    var s = app.settings, set = currentSet();
    if (!set) { app.screen = 'start'; return renderStart(); }
    var counts = S.levelCounts(set);
    var used = usedLevels(set);
    var hasMC = set.questions.some(function (q) { return q.wrong.length; });
    var put = function (k) { return function (v) { setS(k, v); }; };
    var untilFmt = function (v) { return v === 0 ? 'All' : String(v); };
    var wrap = h('section', { class: 'screen setup', 'aria-label': 'Setup' });
    var page = h('div', { class: 'setup-page' });
    wrap.appendChild(page);

    page.appendChild(h('div', { class: 'setup-head' },
      h('h1', { text: 'Setup' }),
      h('span', { class: 'set-name', text: set.title || 'Untitled set' }),
      helpBtn('setup')));

    /* Players */
    var pl = [row("Who's playing", seg([['teams', 'Teams'], ['class', 'Class vs. game'], ['players', 'Players']], s.who, put('who'), { key: 'who', label: "Who's playing" }))];
    if (s.who === 'teams') {
      var seats = seatsFor(s), bySeat = s.method === 'pick' && s.pick === 'seat';
      var tl = h('div', { class: 'team-list' });
      for (var t = 0; t < s.teamCount; t++) tl.appendChild(teamLine(t, seats, bySeat));
      pl.push(row('Teams', stepper(s.teamCount, range(2, 6), put('teamCount'), { key: 'teams', label: 'Teams' })));
      pl.push(row(bySeat ? 'Names and seats' : 'Names', tl));
    } else if (s.who === 'players') {
      var pg = h('div', { class: 'player-grid' });
      for (var p = 0; p < s.playerCount; p++) pg.appendChild(playerInput(p));
      pl.push(row('Players', stepper(s.playerCount, range(1, 12), put('playerCount'), { key: 'players', label: 'Players' })));
      pl.push(row('Names', pg));
      if (s.playerCount === 1) pl.push(row('The game plays too', onOff(s.gameJoins, put('gameJoins'), 'gj')));
    }
    page.appendChild(section('Players', pl));

    /* Levels: tick a level to play it; its points sit beside it. */
    page.appendChild(section('Levels', counts.levels.map(function (l) {
      var on = used.indexOf(l) >= 0;
      return row(
        h('button', { type: 'button', class: 'lv-toggle', role: 'checkbox', 'aria-checked': String(on), 'aria-label': 'Play ' + lvName(l), 'data-fk': 'lv:' + l, onclick: function () { toggleLevel(l); } },
          h('span', { class: 'box', 'aria-hidden': 'true' }), lvChip(l)),
        [stepper(s.points[l - 1], range(0, 10), function (v) { var pts = s.points.slice(); pts[l - 1] = v; setS('points', pts); }, { key: 'pts' + l, label: lvName(l) + ' points' }),
          h('span', { class: 'row-unit', text: s.points[l - 1] === 1 ? 'point' : 'points' }),
          h('span', { class: 'row-note', text: plural(counts.counts[l], 'question') })],
        'row-level' + (on ? '' : ' is-off'));
    })));

    /* Rounds */
    var rd = [row('Layout', seg([['level', 'One per level'], ['board', 'Board']], s.layout, put('layout'), { key: 'layout', label: 'Round layout' }))];
    if (s.layout === 'level') {
      rd.push(row('Rounds', stepper(s.rounds, range(1, 30).concat([0]), put('rounds'), { key: 'rounds', format: untilFmt, label: 'Rounds' })));
    } else {
      rd.push(row('Problems per level', stepper(s.perLevel, range(1, 6), put('perLevel'), { key: 'per', label: 'Problems per level' })));
      rd.push(row('Boards', stepper(s.boards, range(1, 10).concat([0]), put('boards'), { key: 'boards', format: untilFmt, label: 'Boards' })));
      rd.push(row('Number the problems', onOff(s.numbered, put('numbered'), 'num')));
    }
    page.appendChild(section('Rounds', rd));

    /* Scoring */
    var sc = [];
    if (s.who !== 'players') sc.push(row('Method', seg([['pick', 'Random pick'], ['count', 'Count correct']], s.method, put('method'), { key: 'method', label: 'Scoring' })));
    if ((s.who === 'teams' && s.method === 'count') || s.who === 'players') {
      sc.push(row('Count', seg([['heat', 'By heat'], ['plain', 'Plain count']], s.count, put('count'), { key: 'count' })));
      if (s.count === 'plain' && s.who === 'teams') sc.push(row('Points each', stepper(s.plainPoints, range(1, 5), put('plainPoints'), { key: 'pp' })));
    }
    if (s.who === 'class' && s.method === 'count') {
      sc.push(row('Class wins the round at', stepper(s.classTarget, [50, 60, 70, 80, 90, 100], put('classTarget'), { key: 'target', format: function (v) { return v + '%'; } })));
    }
    if (s.who === 'class' && s.method === 'pick') {
      sc.push(row('On a miss, the game earns', seg([['one', '1 point'], ['level', "The level's points"]], s.gameEarns, put('gameEarns'), { key: 'ge' })));
    }
    if (s.who !== 'players' && (s.method === 'pick' || s.who === 'class')) {
      if (s.who === 'teams') sc.push(row('Pick', seg([['seat', 'One seat per team'], ['class', 'One from the class']], s.pick, put('pick'), { key: 'pick' })));
      sc.push(row('Class size', stepper(s.classSize, range(1, 40), put('classSize'), { key: 'size' })));
      var nAbsent = absentTotal(s);
      sc.push(row('Absent today', h('button', { type: 'button', class: 'btn', 'data-fk': 'absent', onclick: openAbsent }, nAbsent ? plural(nAbsent, 'number') : 'None')));
      if (s.method === 'pick') {
        sc.push(row('No repeats', onOff(s.noRepeats, put('noRepeats'), 'nr')));
        sc.push(row('Pick animation', seg([['off', 'Off'], ['short', 'Short'], ['long', 'Long']], s.pickAnim, put('pickAnim'), { key: 'pa' })));
      }
    }
    page.appendChild(section('Scoring', sc));

    /* Timer */
    var tm = [row('Timer', onOff(s.timerOn, put('timerOn'), 'timer'))];
    if (s.timerOn) {
      if (s.layout === 'level') tm.push(row('Round time', stepper(s.roundTime, ROUND_TIMES, put('roundTime'), { key: 'rt', format: fmtTime })));
      else tm.push(row('Board time', stepper(s.boardTime, range(1, 30), put('boardTime'), { key: 'bt', format: function (v) { return v + ' min'; } })));
      tm.push(row('Starts', seg([['next', 'When I press Next'], ['auto', 'Right away']], s.timerStart, put('timerStart'), { key: 'ts' })));
      tm.push(row("When time's up", seg([['stop', 'Stop'], ['overtime', 'Overtime']], s.timeUp, put('timeUp'), { key: 'tu' })));
    }
    page.appendChild(section('Timer', tm));

    /* More settings */
    var more = h('details', { class: 'more', open: !!app.ui.moreOpen, ontoggle: function () { app.ui.moreOpen = more.open; } },
      h('summary', null, h('span', { text: 'More settings' }), icon('down')));
    var names = h('div', { class: 'name-grid' });
    range(1, 5).forEach(function (l) {
      var inp = h('input', { class: 'inp', type: 'text', maxlength: '16', placeholder: L.level(l).name, 'aria-label': 'Name for ' + L.level(l).name, value: app.prefs.names[l] || '',
        oninput: function () { app.prefs.names[l] = inp.value; savePrefs(); },
        onchange: function () { render(); } });
      names.appendChild(inp);
    });
    more.appendChild(section('Game',
      row('Question order', seg([['shuffle', 'Shuffled'], ['inorder', 'In order']], s.order, put('order'), { key: 'order' })),
      row('When a level runs out', seg([['keep', 'Keep playing'], ['end', 'End the game']], s.runOut, put('runOut'), { key: 'ro' })),
      hasMC ? row('Multiple-choice options', seg([[true, 'Show'], [false, 'Hide']], s.showOptions, put('showOptions'), { key: 'so' })) : null,
      row('Reveal', seg([['all', 'All at once'], ['one', 'One level at a time']], s.reveal, put('reveal'), { key: 'rv' })),
      row('Solutions', onOff(s.solutions, put('solutions'), 'sol')),
      row('Common mistake', onOff(s.mistakes, put('mistakes'), 'mis')),
      row('Celebration', onOff(s.celebration, put('celebration'), 'cel'))));
    more.appendChild(section('This computer',
      displayRows(),
      row('Level names', names),
      row('', h('button', { type: 'button', class: 'btn', onclick: restoreDefaults }, 'Restore defaults'))));
    page.appendChild(more);

    /* Footer */
    var warns = (app.parsed ? app.parsed.warnings : []).concat(gameWarnings(set));
    wrap.appendChild(h('div', { class: 'setup-foot' }, h('div', { class: 'setup-foot-in' },
      h('button', { type: 'button', class: 'btn btn-lg btn-quiet', onclick: function () { app.screen = 'start'; render(); } }, icon('back'), 'Back'),
      msgList(warns, function (m) { app.screen = 'start'; render(); jumpToLine($('.paste'), m.line); }),
      h('div', { class: 'foot-actions' },
        app.game && !app.game.over ? h('button', { type: 'button', class: 'btn btn-lg', onclick: resumeGame }, 'Resume game') : null,
        h('button', { type: 'button', class: 'btn btn-primary btn-lg', 'data-fk': 'play', onclick: startPressed }, warns.length ? 'Play anyway' : 'Play')))));
    return wrap;
  }

  // Text size, motion and sound belong to this computer; Setup and the in-game settings share these rows.
  function displayRows() {
    var p = app.prefs;
    return [
      row('Theme', seg([['light', 'Light'], ['paper', 'Paper'], ['dark', 'Dark']], app.theme, setTheme, { key: 'thm', label: 'Theme' })),
      row('Text size', seg([['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']], p.textSize, function (v) { p.textSize = v; savePrefs(); render(); }, { key: 'tsz' })),
      row('Motion', seg([['full', 'Full'], ['reduced', 'Reduced']], p.motion, function (v) { p.motion = v; savePrefs(); render(); }, { key: 'mo' })),
      row('Sound', [
        onOff(p.sound, function (v) { p.sound = v; savePrefs(); render(); if (v) Sound.play('tap'); }, 'snd'),
        p.sound ? h('input', { type: 'range', class: 'range', min: '0', max: '1', step: '0.05', value: String(p.volume), 'aria-label': 'Volume',
          onchange: function (e) { p.volume = +e.target.value; savePrefs(); Sound.setVolume(p.volume); Sound.play('tap'); } }) : null])
    ];
  }

  function teamLine(t, seats, bySeat) {
    var s = app.settings, tm = s.teams[t];
    var inp = h('input', { class: 'inp', type: 'text', maxlength: '14', value: tm.name, placeholder: TEAM_NAMES[t], 'aria-label': 'Team ' + (t + 1) + ' name',
      oninput: function () { s.teams[t].name = inp.value; saveSettings(); } });
    var line = h('div', { class: 'team-line', style: { '--team': TEAM_COLORS[tm.color] } },
      h('button', { type: 'button', class: 'swatch', 'aria-label': 'Change team ' + (t + 1) + ' color', title: 'Change color', 'data-fk': 'sw' + t, onclick: function () { cycleColor(t); } }),
      inp);
    if (bySeat) {
      line.appendChild(stepper(seats[t], range(1, 10), function (v) { var all = seatsFor(s).slice(); all[t] = v; s.seats = all; saveSettings(); render(); },
        { key: 'seat' + t, label: 'Team ' + (t + 1) + ' seats' }));
    }
    return line;
  }

  function cycleColor(t) {
    var s = app.settings, taken = [];
    for (var i = 0; i < s.teamCount; i++) if (i !== t) taken.push(s.teams[i].color);
    var c = s.teams[t].color;
    for (var k = 1; k <= 6; k++) { var n = (c + k) % 6; if (taken.indexOf(n) < 0) { c = n; break; } }
    s.teams[t].color = c;
    saveSettings();
    render();
  }

  function playerInput(p) {
    var s = app.settings;
    var inp = h('input', { class: 'inp', type: 'text', maxlength: '14', value: s.playerNames[p] || '', placeholder: String(p + 1), 'aria-label': 'Player ' + (p + 1) + ' name or number',
      oninput: function () { s.playerNames[p] = inp.value; saveSettings(); } });
    return inp;
  }

  function toggleLevel(l) {
    var set = currentSet(), used = usedLevels(set).slice(), i = used.indexOf(l);
    if (i >= 0) { if (used.length === 1) return; used.splice(i, 1); } else used.push(l);
    app.settings.levels = used.sort();
    saveSettings();
    render();
  }

  function gameWarnings(set) {
    var s = app.settings, c = S.levelCounts(set), short = [];
    var need = s.layout === 'level' ? s.rounds : s.boards * s.perLevel;
    if (!need) return [];
    usedLevels(set).forEach(function (l) { if ((c.counts[l] || 0) < need) short.push(l); });
    if (!short.length) return [];
    var same = short.every(function (l) { return c.counts[l] === c.counts[short[0]]; });
    var text;
    if (short.length === 1) text = lvName(short[0]) + ' has ' + plural(c.counts[short[0]], 'question') + '.';
    else if (same && short.length === usedLevels(set).length) text = 'Each level has ' + plural(c.counts[short[0]], 'question') + '.';
    else if (same) text = listJoin(short.map(lvName)) + ' have ' + plural(c.counts[short[0]], 'question') + ' each.';
    else text = listJoin(short.map(function (l) { return lvName(l) + ' has ' + c.counts[l]; })) + '.';
    return [{ kind: 'warning', line: 0, where: '', text: '', message: text + ' This game needs ' + need + '.' }];
  }

  function absentTotal(s) {
    if (s.who === 'teams' && s.method === 'pick' && s.pick === 'seat') {
      var seats = seatsFor(s), n = 0;
      for (var t = 0; t < s.teamCount; t++) n += (s.absent.seats[t] || []).filter(function (x) { return x <= seats[t]; }).length;
      return n;
    }
    return (s.absent.cls || []).filter(function (x) { return x <= s.classSize; }).length;
  }

  function restoreDefaults() {
    openConfirm('Restore defaults?', 'Every setting on this screen goes back to how it started.', 'Restore', function () {
      app.settings = defaultSettings();
      saveSettings();
      render();
    });
  }

  function startPressed() {
    if (app.game && !app.game.over) {
      openConfirm('Start a new game?', 'The game in progress and its scores will be cleared.', 'New game', function () { askAbsentThen(newGame); });
      return;
    }
    askAbsentThen(newGame);
  }

  // "Absent today" is cleared at the start of each new game, after a confirm.
  function askAbsentThen(fn) {
    var s = app.settings;
    if (s.absent.carried && absentTotal(s) && usesPick(s.who === 'players' ? { who: 'players' } : s) ) {
      openModal(function (close) {
        return [
          h('h2', { text: 'Still absent?' }),
          h('p', { text: 'Absent last game: ' + absentList(s) + '.' }),
          h('div', { class: 'modal-actions' },
            h('button', { type: 'button', class: 'btn btn-lg', onclick: function () { s.absent = { cls: [], seats: [[], [], [], [], [], []], carried: false }; saveSettings(); close(); fn(); } }, 'Clear them'),
            h('button', { type: 'button', class: 'btn btn-primary btn-lg', 'data-autofocus': '1', onclick: function () { close(); fn(); } }, 'Keep them'))
        ];
      });
      return;
    }
    fn();
  }

  function absentList(s) {
    if (s.who === 'teams' && s.method === 'pick' && s.pick === 'seat') {
      var parts = [];
      for (var t = 0; t < s.teamCount; t++) {
        var a = (s.absent.seats[t] || []).slice().sort(function (x, y) { return x - y; });
        if (a.length) parts.push((s.teams[t].name || TEAM_NAMES[t]) + ' seat ' + a.join(', '));
      }
      return parts.join('; ');
    }
    return s.absent.cls.slice().sort(function (x, y) { return x - y; }).join(', ');
  }

  function openAbsent() {
    var s = app.settings;
    openModal(function (close) {
      var body = h('div');
      function toggle(list, n) { var i = list.indexOf(n); if (i >= 0) list.splice(i, 1); else list.push(n); s.absent.carried = false; saveSettings(); }
      function grid(list, max) {
        var g = h('div', { class: 'absent-grid' });
        range(1, max).forEach(function (n) {
          var b = h('button', { type: 'button', 'aria-pressed': String(list.indexOf(n) >= 0), onclick: function () { toggle(list, n); b.setAttribute('aria-pressed', String(list.indexOf(n) >= 0)); } }, String(n));
          g.appendChild(b);
        });
        return g;
      }
      if (s.who === 'teams' && s.method === 'pick' && s.pick === 'seat') {
        var seats = seatsFor(s);
        for (var t = 0; t < s.teamCount; t++) {
          s.absent.seats[t] = s.absent.seats[t] || [];
          body.appendChild(h('div', { class: 'absent-team' }, h('span', { class: 'label', text: (s.teams[t].name || TEAM_NAMES[t]) }), grid(s.absent.seats[t], seats[t])));
        }
      } else {
        body.appendChild(grid(s.absent.cls, s.classSize));
      }
      return [
        h('h2', { text: 'Absent today' }),
        h('p', { text: 'Tap a number to skip it in picks.' }),
        body,
        h('div', { class: 'modal-actions' }, h('button', { type: 'button', class: 'btn btn-primary btn-lg', 'data-autofocus': '1', onclick: function () { close(); render(); } }, 'Done'))
      ];
    }, { wide: true });
  }

  /* ---------- Play screen ---------- */

  // Scoring with more than three problems on screen: there's no room to keep them readable beside the
  // scoring panel, so they step aside for an answer key (each level and its answers, large) until the
  // points are added. Hiding the panel brings the problems back.
  function keyMode(g) {
    if (g.step !== 'score' || app.ui.panelHidden) return false;
    return g.levels.length * (g.cfg.layout === 'board' ? g.cfg.perLevel : 1) >= 4;
  }

  function renderPlay() {
    var g = app.game, cfg = g.cfg;
    var play = h('section', { class: 'screen play' + (keyMode(g) ? ' is-key' : ''), 'aria-label': 'Showdown' });
    play.appendChild(renderStrip(g));
    var stage = h('div', { class: 'stage' }, cfg.layout === 'board' ? renderBoard(g) : renderCards(g));
    play.appendChild(stage);
    if (g.step === 'score' && !app.ui.panelHidden) play.appendChild(renderPanel(g));
    play.appendChild(renderScoreboard(g));
    return play;
  }

  function renderStrip(g) {
    var cfg = g.cfg;
    var limit = cfg.layout === 'board' ? cfg.boards : cfg.rounds;
    var leftBits = h('div', { class: 'strip-left' });
    if (!(cfg.layout === 'board' && limit === 1)) {
      leftBits.appendChild(h('div', { class: 'round-info' }, (cfg.layout === 'board' ? 'Board ' : 'Round ') + g.round, limit ? h('span', { text: ' / ' + limit }) : null));
    }
    leftBits.appendChild(h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': 'Undo', title: 'Undo (Ctrl+Z)', disabled: !app.history.length, onclick: undo }, icon('undo')));
    if (g.step === 'score' && app.ui.panelHidden) leftBits.appendChild(h('button', { type: 'button', class: 'btn', onclick: function () { app.ui.panelHidden = false; renderPlayParts(); } }, 'Scoring'));
    if (g.step === 'score' && usesPick(cfg) && classPick(cfg)) leftBits.appendChild(h('button', { type: 'button', class: 'btn', title: 'Pick again (P)', onclick: function () { pickAgain(); } }, icon('redo'), 'Pick again'));

    var mid = h('div', { class: 'strip-mid' });
    var showTimer = cfg.timerOn && (g.step === 'problems' || g.step === 'solving' || (g.step === 'boardsup' && g.timer.over));
    if (g.step === 'boardsup') mid.appendChild(h('div', { class: 'boards-pill', text: 'Boards up' }));
    if (showTimer) {
      var t = g.timer;
      var controls = [];
      if (g.step === 'solving' || g.timer.over) {
        controls.push(h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': t.running ? 'Pause timer' : 'Resume timer', title: (t.running ? 'Pause' : 'Resume') + ' (T)', onclick: toggleTimer }, icon(t.running ? 'pause' : 'play')));
      }
      if (g.step !== 'boardsup' || t.over) controls.push(h('button', { type: 'button', class: 'btn btn-quiet', title: 'Add 30 seconds (+)', onclick: addTime }, '+0:30'));
      var timer = h('div', { class: 'timer', role: 'timer', 'aria-live': 'off' },
        h('div', { class: 'timer-row' }, controls[0] || null, h('span', { class: 'timer-num', text: fmtTime(t.total) }), controls[1] || null),
        h('div', { class: 'timer-bar' }, h('i')));
      if (g.step === 'boardsup') mid.textContent = '';
      if (g.step === 'boardsup') mid.appendChild(h('div', { class: 'timer-row' }, h('div', { class: 'boards-pill', text: 'Boards up' }), timer));
      else mid.appendChild(timer);
    }

    var right = h('div', { class: 'strip-right' },
      h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': 'Back one step', title: 'Back (←)', disabled: !canBack(), onclick: back }, icon('back')),
      h('button', { type: 'button', class: 'btn btn-primary btn-lg btn-next', 'data-fk': 'next', onclick: next }, nextLabel(g)),
      h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': 'Settings', title: 'Settings (S)', onclick: function () { app.ui.sheet = true; renderLayer(); } }, icon('gear')));
    return h('header', { class: 'strip' }, leftBits, mid, right);
  }

  function cardHead(l) {
    return h('header', { class: 'card-head' },
      h('span', { class: 'lv-tag' }, chiliEl(l), h('span', { class: 'lv-name', text: lvName(l) })));
  }

  function mistakeFor(q) {
    for (var i = 0; i < q.wrong.length; i++) if (q.why && q.why[i]) return { wrong: q.wrong[i], why: q.why[i] };
    return null;
  }

  function problemContent(box, g, id, l, opts) {
    opts = opts || {};
    var q = g.set.questions[id];
    var revealed = !!g.revealed[l];
    box.appendChild(math('div', 'q', q.question));
    if (q.image) {
      var img = h('img', { class: 'q-img', src: q.image, alt: '', onload: queueFit, onerror: function () { img.remove(); } });
      box.appendChild(img);
    }
    var perm = g.opts[id];
    var showOpts = q.wrong.length && g.cfg.showOptions && perm;
    var fresh = revealed && app.ui.fx.revealed && app.ui.fx.revealed[l];
    if (showOpts) {
      // The reveal fills the right option in the level color; no second answer band.
      // Short options always sit two to a row (A B / C D), so every card's options take the same shape.
      var texts = perm.map(function (oi) { return oi === 0 ? q.answer : q.wrong[oi - 1]; });
      var pairs = perm.length >= 2 && texts.every(function (t) { return String(t).length <= 14; });
      var ol = h('ol', { class: 'opts' + (pairs ? ' is-pairs' : '') + (revealed ? ' is-revealed' : '') });
      perm.forEach(function (oi, k) {
        var text = oi === 0 ? q.answer : q.wrong[oi - 1];
        var right = revealed && oi === 0;
        ol.appendChild(h('li', { class: 'opt' + (right ? ' is-right' : '') + (right && fresh ? ' is-new' : '') }, h('b', { text: letter(k) }), math('span', '', text)));
      });
      box.appendChild(ol);
    }
    // Before the reveal the answer is already in place but invisible, so its room is held and nothing moves or resizes when it shows.
    if (!revealed && !showOpts) box.appendChild(h('div', { class: 'ans is-ghost', 'aria-hidden': 'true' }, math('span', '', q.answer)));
    if (revealed) {
      if (!showOpts) box.appendChild(h('div', { class: 'ans' + (fresh ? ' is-new' : '') }, math('span', '', q.answer)));
      if (opts.notes) {
        if (g.open.sol[id] && q.solution) box.appendChild(h('div', { class: 'note' }, math('span', '', q.solution)));
        var mk = mistakeFor(q);
        if (g.open.mis[id] && mk) {
          box.appendChild(h('div', { class: 'note' }, h('b', { html: 'Why might someone answer ' + S.formatMath(mk.wrong) + '?' }), h('br'), math('span', '', mk.why)));
        }
      }
    }
  }

  function toolsFor(g, id, l, inZoom) {
    var q = g.set.questions[id], cfg = g.cfg;
    if (!g.revealed[l]) return null;
    var hasSol = cfg.solutions && q.solution, mk = cfg.mistakes && mistakeFor(q);
    if (!hasSol && !mk) return null;
    var stop = function (e) { e.stopPropagation(); };
    return h('div', { class: 'card-tools', onclick: stop },
      hasSol ? h('button', { type: 'button', class: 'btn', 'aria-pressed': String(!!(inZoom && g.open.sol[id])), title: 'Show solution (O)', onclick: function (e) { e.stopPropagation(); toggleNote('sol', id); } }, 'Solution') : null,
      mk ? h('button', { type: 'button', class: 'btn', 'aria-pressed': String(!!(inZoom && g.open.mis[id])), title: 'Common mistake (M)', onclick: function (e) { e.stopPropagation(); toggleNote('mis', id); } }, 'Mistake') : null);
  }

  // Solutions and common mistakes open in the zoomed card, where there is room for them.
  function toggleNote(kind, id) {
    var g = app.game;
    var zoomed = app.ui.zoom && app.ui.zoom.id === id;
    if (!zoomed) { g.open[kind][id] = true; app.ui.zoom = { id: id }; }
    else g.open[kind][id] = !g.open[kind][id];
    persist();
    render();
  }

  // O and M: show the next solution (or common mistake) on screen; after the last one, close the zoom.
  function toggleAllNotes(kind) {
    var g = app.game;
    if (!g || ['reveal', 'score', 'points'].indexOf(g.step) < 0) return;
    var cfg = g.cfg;
    if (kind === 'sol' && !cfg.solutions) return;
    if (kind === 'mis' && !cfg.mistakes) return;
    var ids = [];
    g.levels.forEach(function (l) { if (g.revealed[l]) (g.deal[l] || []).forEach(function (id) { ids.push(id); }); });
    ids = ids.filter(function (id) { var q = g.set.questions[id]; return kind === 'sol' ? q.solution : mistakeFor(q); });
    if (!ids.length) return;
    var z = app.ui.zoom ? app.ui.zoom.id : null, at = ids.indexOf(z);
    if (at >= 0 && g.open[kind][z]) {
      if (at < ids.length - 1) { app.ui.zoom = { id: ids[at + 1] }; g.open[kind][ids[at + 1]] = true; }
      else app.ui.zoom = null;
    } else if (at >= 0) g.open[kind][z] = true;
    else { app.ui.zoom = { id: ids[0] }; g.open[kind][ids[0]] = true; }
    persist();
    render();
  }

  function renderCards(g) {
    var n = g.levels.length;
    // Four or five levels sit in a grid (2 × 2, or 3 over 2), or line up as an answer key while scoring.
    var key = keyMode(g);
    var wrap = h('div', { class: 'cards' + (key ? ' is-key' : n >= 4 ? ' is-grid' : ''), 'data-layout': 'level', 'data-n': String(n), style: { '--n': String(n) } });
    g.levels.forEach(function (l) {
      var ids = g.deal[l] || [];
      var id = ids[0];
      var card = h('article', { class: 'card lv-' + l, tabindex: '0', 'data-level': String(l), 'data-q': id != null ? String(id) : null, 'aria-label': lvName(l) });
      card.appendChild(cardHead(l));
      var body = h('div', { class: 'card-body' });
      if (id == null) body.appendChild(h('div', { class: 'done', text: 'Done' }));
      else problemContent(body, g, id, l);
      card.appendChild(body);
      if (id != null) {
        var tools = toolsFor(g, id, l, false);
        if (tools) { card.classList.add('has-tools'); card.appendChild(tools); }
        card.addEventListener('click', function () { openZoom(id); });
      }
      wrap.appendChild(card);
    });
    return wrap;
  }

  function renderBoard(g) {
    var cfg = g.cfg, n = g.levels.length, num = 0;
    var wrap = h('div', { class: 'cards board' + (keyMode(g) ? ' is-key' : ''), 'data-layout': 'board', 'data-n': String(n), 'data-per': String(cfg.perLevel), style: { '--n': String(n), '--per': String(cfg.perLevel) } });
    g.levels.forEach(function (l) {
      var ids = g.deal[l] || [];
      var card = h('article', { class: 'card board-col lv-' + l + (cfg.numbered ? ' is-numbered' : ''), 'data-level': String(l), 'aria-label': lvName(l) });
      card.appendChild(cardHead(l));
      var body = h('div', { class: 'card-body' });
      if (!ids.length) body.appendChild(h('div', { class: 'done', text: 'Done' }));
      for (var k = 0; k < (ids.length ? cfg.perLevel : 0); k++) {
        var id = ids[k];
        if (id == null) { body.appendChild(h('div', { class: 'prob', 'aria-hidden': 'true' })); continue; }
        num++;
        var prob = h('div', { class: 'prob', tabindex: '0', 'data-q': String(id) });
        if (cfg.numbered) prob.appendChild(h('span', { class: 'prob-num', text: String(num) }));
        problemContent(prob, g, id, l);
        (function (qid) { prob.addEventListener('click', function () { openZoom(qid); }); })(id);
        var pt = toolsFor(g, id, l, false);
        if (pt) { prob.classList.add('has-tools'); prob.appendChild(pt); }
        body.appendChild(prob);
      }
      card.appendChild(body);
      wrap.appendChild(card);
    });
    return wrap;
  }

  function openZoom(id) {
    app.ui.zoom = app.ui.zoom && app.ui.zoom.id === id ? null : { id: id };
    renderLayer();
  }

  function renderZoom(g) {
    var id = app.ui.zoom.id, q = g.set.questions[id];
    if (!q) return null;
    var l = q.level;
    var card = h('article', { class: 'card lv-' + l });
    card.appendChild(cardHead(l));
    var body = h('div', { class: 'card-body' });
    problemContent(body, g, id, l, { notes: true });
    card.appendChild(body);
    var tools = toolsFor(g, id, l, true);
    if (tools) { card.classList.add('has-tools'); card.appendChild(tools); }
    return h('div', { class: 'zoom', role: 'dialog', 'aria-label': 'Zoomed problem', onclick: function () { app.ui.zoom = null; renderLayer(); } }, card);
  }

  /* Scoring panel */

  function renderPanel(g) {
    var cfg = g.cfg;
    var panel = h('section', { class: 'panel' + (app.ui.fx.panel ? ' is-entering' : ''), 'aria-label': 'Scoring' });
    if (cfg.who === 'class') classPanel(g, panel);
    else if (cfg.who === 'players') playersPanel(g, panel);
    else teamsPanel(g, panel);
    return panel;
  }

  function pickCircle(n, max, big) {
    var flicker = app.ui.pickUntil && Date.now() < app.ui.pickUntil;
    return h('div', { class: 'pick-circle' + (big ? ' is-big' : '') + (flicker ? ' is-flicker' : ''), 'data-final': String(n || '–'), 'data-max': String(max), 'aria-label': 'Number ' + (n || 'none'), role: 'img' },
      flicker ? String(1 + Math.floor(Math.random() * max)) : String(n || '–'));
  }

  function gainBadge(g, i, gains) {
    var v = gains[i] || 0;
    return h('span', { class: 'sp-gain' + (v ? '' : ' is-zero'), 'data-gain-for': String(i), text: '+' + v });
  }

  function sideMarked(m) {
    return Object.keys(m.hit).some(function (k) { return m.hit[k]; }) || Object.keys(m.miss).some(function (k) { return m.miss[k]; });
  }

  function tileEl(g, i, t) {
    var m = g.marks[i], c = markCount(m, t), radio = isRadio(g.cfg);
    var cls = 'tile';
    var label;
    if (t.type === 'hit') { cls += ' lv-' + t.level; label = lvName(t.level); }
    else if (t.type === 'miss') { cls += ' tile-miss' + (t.level ? ' lv-' + t.level : ''); label = t.level ? 'Missed ' + lvName(t.level) : 'Missed'; }
    else { cls += ' tile-plus'; label = 'Correct'; }
    if (c > 0) cls += ' is-on';
    // One choice per side: once something is chosen, the side's other tiles fade.
    else if (radio && sideMarked(m)) cls += ' is-dim';
    // A tile shows its level as color and chilis only: big enough to read from the back of the room.
    var btn = h('button', { type: 'button', class: cls, title: label, 'aria-label': label + (c ? ', ' + c : ''), 'aria-pressed': radio ? String(c > 0) : null, 'data-fk': 'tile:' + i + ':' + t.type + t.level,
      onclick: function () { markTile(i, t); } });
    if (t.type === 'hit') {
      btn.appendChild(chiliEl(t.level));
    } else if (t.type === 'miss') {
      btn.appendChild(h('span', { class: 'x', text: '✗' }));
      if (t.level) btn.appendChild(chiliEl(t.level));
    } else {
      btn.appendChild(h('span', { class: 'x', text: g.cfg.who === 'players' ? '✓' : '+' }));
    }
    var wrap = btn;
    if (!radio && c > 0) {
      var key = i + ':' + t.type + (t.level || 0);
      var minus = app.ui.minus === key;
      wrap = h('div', { class: 'tile-wrap' + (t.type === 'miss' && !t.level ? ' miss-wrap' : ''), style: { position: 'relative', display: 'grid' } }, btn,
        h('button', { type: 'button', class: 'badge' + (minus ? ' is-minus' : ''), 'aria-label': minus ? 'Take one away' : c + '. Tap to fix',
          onclick: function (e) {
            e.stopPropagation();
            if (minus) { app.ui.minus = null; markTile(i, t, -1); }
            else { app.ui.minus = key; renderPlayParts(); }
          } }, minus ? '−' : '×' + c));
    }
    return wrap;
  }

  function teamsPanel(g, panel) {
    var cfg = g.cfg, gains = computeGains(g), tiles = tilesFor(g), focus = entities(g)[app.ui.focus];
    var cPick = classPick(cfg), sPick = seatPick(cfg);
    if (cPick) {
      panel.appendChild(h('div', { class: 'panel-top' }, h('span', { class: 'pick-label', text: 'Number' }), pickCircle(g.pick && g.pick.cls, cfg.classSize, true)));
    }
    var grid = h('div', { class: 'sp-grid', style: { '--cols': String(g.sides.length) } });
    var someone = cPick && g.marks.some(function (m) { return Object.keys(m.hit).some(function (k) { return m.hit[k]; }) || Object.keys(m.miss).some(function (k) { return m.miss[k]; }); });
    g.sides.forEach(function (side, i) {
      var m = g.marks[i];
      var mine = Object.keys(m.hit).some(function (k) { return m.hit[k]; }) || Object.keys(m.miss).some(function (k) { return m.miss[k]; });
      var col = h('div', { class: 'sp-col' + (focus === i ? ' is-focus' : '') + (someone && !mine ? ' is-off' : ''), style: { '--team': side.color }, 'data-i': String(i),
        onclick: function () { if (app.ui.focus !== i) { app.ui.focus = i; } } },
        h('div', { class: 'sp-head' }, h('span', { class: 'sp-team' }, h('span', { class: 'dot' }), h('span', { class: 'nm', text: side.name })), gainBadge(g, i, gains)));
      if (sPick) {
        var seat = g.pick && g.pick.seats ? g.pick.seats[i] : 0;
        var flickerThis = app.ui.pickTeam == null || app.ui.pickTeam === i;
        var circle = pickCircle(seat, cfg.seatsList[i] || 1, false);
        if (!flickerThis) { circle.classList.remove('is-flicker'); circle.textContent = String(seat || '–'); }
        col.appendChild(h('div', { class: 'sp-seat' }, h('span', { class: 'pick-label', text: 'Seat' }), circle,
          h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': 'Pick again for ' + side.name, title: 'Pick again (P)', onclick: function () { pickAgain(i); } }, icon('redo'))));
      }
      if (isPlain(cfg)) col.appendChild(plainCounter(g, i));
      else {
        var tg = h('div', { class: 'sp-tiles' });
        tiles.forEach(function (t) { tg.appendChild(tileEl(g, i, t)); });
        col.appendChild(tg);
      }
      grid.appendChild(col);
    });
    panel.appendChild(grid);
  }

  function plainCounter(g, i) {
    var m = g.marks[i];
    var inp = h('input', { class: 'inp', type: 'number', min: '0', max: '99', inputmode: 'numeric', value: String(m.plain || 0), 'aria-label': g.sides[i].name + ' correct boards',
      onchange: function () { setPlain(i, +inp.value || 0); renderPlayParts(); },
      onfocus: function () { inp.select(); } });
    return h('div', { class: 'count-box' },
      h('button', { type: 'button', class: 'btn', 'aria-label': 'One fewer', disabled: !(m.plain > 0), onclick: function () { markTile(i, { type: 'plain' }, -1); } }, '−'),
      inp,
      h('button', { type: 'button', class: 'btn btn-primary', 'aria-label': 'One more', 'data-fk': 'plus:' + i, onclick: function () { markTile(i, { type: 'plain' }); } }, '+'));
  }

  function classPanel(g, panel) {
    var cfg = g.cfg;
    if (cfg.method === 'count') {
      var c = classNeed(cfg);
      var met = g.classCount >= c.need;
      var inp = h('input', { class: 'inp', type: 'number', min: '0', max: String(c.present), inputmode: 'numeric', value: String(g.classCount), 'aria-label': 'Boards that were right', 'data-fk': 'classcount',
        onchange: function () { pushHistory(); g.classCount = clamp(Math.round(+inp.value || 0), 0, c.present); persist(); renderPlayParts(); },
        onfocus: function () { inp.select(); } });
      var setCount = function (d) { pushHistory(); g.classCount = clamp(g.classCount + d, 0, c.present); Sound.play(d > 0 ? 'tap' : 'untap'); persist(); renderPlayParts(); };
      panel.appendChild(h('div', { class: 'panel-top' },
        h('span', { class: 'pick-label', text: 'Boards right' }),
        h('div', { class: 'count-box' },
          h('button', { type: 'button', class: 'btn', 'aria-label': 'One fewer', disabled: g.classCount <= 0, onclick: function () { setCount(-1); } }, '−'),
          inp,
          h('button', { type: 'button', class: 'btn btn-primary', 'aria-label': 'One more', 'data-fk': 'classplus', disabled: g.classCount >= c.present, onclick: function () { setCount(1); } }, '+')),
        h('div', { class: 'goal' + (met ? ' is-met' : '') }, h('span', { text: 'of ' + c.present + ' · goal' }), h('b', { text: String(c.need) })),
        h('span', { class: 'sp-gain', 'data-gain-for': met ? '0' : '1', text: met ? 'Class +1' : 'Game +1' })));
      return;
    }
    var gains = computeGains(g);
    var top = h('div', { class: 'panel-top' }, h('span', { class: 'pick-label', text: 'Number' }), pickCircle(g.pick && g.pick.cls, cfg.classSize, true));
    var tg = h('div', { class: 'sp-tiles', style: { 'flex': '1', 'max-width': '120vh' } });
    tilesFor(g).forEach(function (t) { tg.appendChild(tileEl(g, 0, t)); });
    top.appendChild(tg);
    top.appendChild(h('div', { class: 'goal' }, h('span', { 'data-gain-for': '0', text: 'Class +' + gains[0] }), h('span', { 'data-gain-for': '1', text: 'Game +' + gains[1] })));
    panel.appendChild(top);
  }

  function playersPanel(g, panel) {
    var cfg = g.cfg, gains = computeGains(g), tiles = tilesFor(g), ents = entities(g);
    var per = ents.length > 8 ? 4 : (ents.length > 4 ? 4 : ents.length);
    var groups = Math.ceil(ents.length / per);
    var grid = h('div', { class: 'pl-grid', style: { '--groups': String(groups) } });
    for (var gi = 0; gi < groups; gi++) {
      var grp = h('div', { class: 'pl-group', style: { '--tiles': String(tiles.length) } });
      grp.appendChild(h('span'));
      tiles.forEach(function (t) {
        if (t.type === 'hit') grp.appendChild(h('span', { class: 'pl-head' }, chiliEl(t.level), lvName(t.level)));
        else if (t.type === 'miss') grp.appendChild(h('span', { class: 'pl-head', text: t.level ? '✗ ' + lvName(t.level) : 'Missed' }));
        else grp.appendChild(h('span', { class: 'pl-head', text: 'Right' }));
      });
      grp.appendChild(h('span'));
      ents.slice(gi * per, gi * per + per).forEach(function (i, k) {
        var focused = ents[app.ui.focus] === i;
        grp.appendChild(h('div', { class: 'pl-name' + (focused ? ' pl-row-focus' : '') }, h('span', { text: playerLabel(g.sides[i]) })));
        tiles.forEach(function (t) { grp.appendChild(tileEl(g, i, t)); });
        grp.appendChild(gainBadge(g, i, gains));
        void k;
      });
      grid.appendChild(grp);
    }
    panel.appendChild(grid);
    var gIdx = gameIndex(g);
    if (gIdx >= 0) panel.appendChild(h('div', { class: 'panel-top' }, h('span', { class: 'goal' }, h('span', { 'data-gain-for': String(gIdx), text: 'Game +' + gains[gIdx] }))));
  }

  function playerLabel(side) { return side.kind === 'game' ? 'Game' : side.name; }

  /* Scoreboard */

  function renderScoreboard(g) {
    var cfg = g.cfg, pending = app.ui.pending ? app.ui.pending.gains : null;
    var max = Math.max.apply(null, g.sides.map(function (s) { return s.score; }));
    var shown = function (i) { return g.sides[i].score - (pending ? pending[i] || 0 : 0); };
    if (cfg.who === 'class') {
      return h('footer', { class: 'scoreboard vs' },
        chipEl(g, 0, shown(0), max), h('span', { class: 'vs-sep', text: 'vs.' }), chipEl(g, 1, shown(1), max));
    }
    var board = h('footer', { class: 'scoreboard' + (g.sides.length > 6 ? ' is-dense' : ''), style: { '--cols': String(g.sides.length) } });
    g.sides.forEach(function (s, i) { board.appendChild(chipEl(g, i, shown(i), max)); });
    return board;
  }

  function chipEl(g, i, score, max) {
    var side = g.sides[i];
    var style = {};
    if (side.color) { style['--team'] = side.color; style['--team-text'] = textOn(side.color); }
    else if (side.kind === 'game') { style['--team'] = 'var(--ink)'; style['--team-text'] = 'var(--paper)'; }
    var lead = max > 0 && side.score === max;
    return h('button', { type: 'button', class: 'chip' + (side.color ? ' has-dot' : '') + (lead ? ' is-lead' : ''), style: style, 'data-i': String(i), 'aria-label': playerLabel(side) + ', ' + side.score + ' points. Rename or fix the score.',
      onclick: function () { editSide(i); } },
      h('span', { class: 'nm', text: playerLabel(side) }),
      h('span', { class: 'pts', text: String(score) }));
  }

  function editSide(i) {
    var g = app.game, side = g.sides[i];
    openModal(function (close) {
      var name = h('input', { class: 'inp', type: 'text', maxlength: '14', value: side.name, 'aria-label': 'Name', 'data-autofocus': '1' });
      var score = h('input', { class: 'inp inp-short', type: 'number', value: String(side.score), 'aria-label': 'Score', inputmode: 'numeric' });
      function save() {
        pushHistory();
        side.name = name.value.trim() || side.name;
        side.numbered = side.numbered && !name.value.trim();
        var v = Math.round(+score.value);
        if (!isNaN(v)) side.score = clamp(v, -999, 9999);
        persist();
        close();
        renderPlayParts();
      }
      name.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
      score.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
      return [
        h('h2', { text: playerLabel(side) }),
        section(null, row('Name', name), row('Score', score)),
        h('div', { class: 'modal-actions' },
          h('button', { type: 'button', class: 'btn btn-lg', onclick: close }, 'Cancel'),
          h('button', { type: 'button', class: 'btn btn-primary btn-lg', onclick: save }, 'Save'))
      ];
    });
  }

  /* ---------- Settings sheet ---------- */

  function renderSheet() {
    var g = app.game, s = app.settings;
    var setBoth = function (k, v) { s[k] = v; saveSettings(); if (g) g.cfg[k] = v; persist(); render(); };
    var timerSet = function (v) {
      s.timerOn = v; saveSettings();
      if (g) {
        g.cfg.timerOn = v;
        if (!v && g.timer.running) stopTimer();
      }
      persist();
      render();
    };
    var isFull = !!document.fullscreenElement;
    var sheet = h('aside', { class: 'sheet', role: 'dialog', 'aria-label': 'Settings', 'aria-modal': 'true' },
      h('div', { class: 'sheet-head' }, h('h2', { text: 'Settings' }),
        h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'Close settings', 'data-autofocus': '1', onclick: closeSheet }, icon('close'))),
      section(null,
        row('Timer', onOff(g ? g.cfg.timerOn : s.timerOn, timerSet, 'sh-timer')),
        row('Reveal', seg([['all', 'All at once'], ['one', 'One level at a time']], g ? g.cfg.reveal : s.reveal, function (v) { setBoth('reveal', v); }, { key: 'sh-rv' })),
        row('Solutions', onOff(g ? g.cfg.solutions : s.solutions, function (v) { setBoth('solutions', v); }, 'sh-sol')),
        row('Common mistake', onOff(g ? g.cfg.mistakes : s.mistakes, function (v) { setBoth('mistakes', v); }, 'sh-mis')),
        displayRows()),
      h('div', { class: 'sheet-actions' },
        h('button', { type: 'button', class: 'btn', onclick: toggleFull }, icon('full'), isFull ? 'Leave full screen' : 'Full screen'),
        helpBtn('play'),
        h('button', { type: 'button', class: 'btn', onclick: function () { closeSheet(); stopTimer(); persist(); app.screen = 'setup'; render(); } }, 'Back to Setup'),
        h('button', { type: 'button', class: 'btn btn-danger', onclick: function () {
          openConfirm('End the game?', 'Go to the final scores now.', 'End game', function () { app.ui.sheet = false; endGame(); });
        } }, 'End game')));
    return [h('div', { class: 'scrim', onclick: closeSheet }), sheet];
  }

  function closeSheet() { app.ui.sheet = false; renderLayer(); }

  function toggleFull() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (e) { /* not allowed here */ }
    setTimeout(function () { if (app.ui.sheet) renderLayer(); queueFit(); }, 300);
  }

  /* ---------- Help ----------
   * A full page over whatever is on screen, so closing it returns to the same spot (a game included).
   * The words are in js/help.js. The round timer keeps running: the class is still working. */
  function helpBtn(tab) {
    return h('button', { class: 'btn btn-help', type: 'button', title: 'Help (?)', onclick: function () { openHelp(tab); } }, icon('help'), 'Help');
  }
  function openHelp(tab) {
    if (app.help || app.ui.cover) return;
    if (app.ui.modal) closeModal();
    app.help = { tab: tab || (app.screen === 'setup' ? 'setup' : app.screen === 'play' || app.screen === 'end' ? 'play' : 'sets'), back: document.activeElement };
    renderLayer();
  }
  function closeHelp() {
    if (!app.help) return;
    var back = app.help.back;
    app.help = null;
    renderLayer();
    if (back && document.contains(back) && back.focus) back.focus();
  }
  // "**Name**" is a button or setting as it reads on screen; "`text`" is something to type.
  function helpText(text) {
    return String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map(function (part) {
      if (part.slice(0, 2) === '**') return h('strong', { text: part.slice(2, -2) });
      if (part.charAt(0) === '`') return h('code', { text: part.slice(1, -1) });
      return part;
    });
  }
  function helpBlock(b) {
    var kind = b[0], v = b[1];
    if (kind === 'p') return h('p', null, helpText(v));
    if (kind === 'list' || kind === 'steps') return h(kind === 'steps' ? 'ol' : 'ul', null, v.map(function (t) { return h('li', null, helpText(t)); }));
    if (kind === 'code') return h('pre', { class: 'help-code', text: v });
    if (kind === 'keys') return h('dl', { class: 'help-keys' }, v.map(function (k) { return [h('dt', null, h('kbd', { text: k[0] })), h('dd', null, helpText(k[1]))]; }));
    if (kind === 'table') {
      return h('table', { class: 'help-table' },
        h('thead', null, h('tr', null, v.head.map(function (t) { return h('th', { scope: 'col', text: t }); }))),
        h('tbody', null, v.rows.map(function (r) { return h('tr', null, r.map(function (t) { return h('td', null, helpText(t)); })); })));
    }
    return null;
  }
  function renderHelp() {
    var tab = HELP.tabs.filter(function (t) { return t.id === app.help.tab; })[0] || HELP.tabs[0];
    var body = h('div', { class: 'help-body', tabindex: '-1' }, tab.sections.map(function (sec, i) {
      return h('section', { class: 'help-sec', id: 'help-' + tab.id + '-' + i }, h('h2', { text: sec.title }), h('div', { class: 'help-sheet' }, sec.blocks.map(helpBlock)));
    }));
    var reduced = document.documentElement.getAttribute('data-motion') === 'reduced';
    var nav = h('nav', { class: 'help-nav', 'aria-label': tab.title }, tab.sections.map(function (sec, i) {
      return h('button', { type: 'button', class: 'help-link', onclick: function () {
        var el = $('#help-' + tab.id + '-' + i);
        body.scrollTo({ top: el.offsetTop - $('.help-sec', body).offsetTop, behavior: reduced ? 'auto' : 'smooth' });
      } }, sec.title);
    }));
    var tabs = seg(HELP.tabs.map(function (t) { return [t.id, t.title]; }), tab.id, function (v) { app.help.tab = v; renderLayer(); }, { label: 'Help' });
    var fresh = !app.help.shown;
    app.help.shown = true;
    return h('div', { class: 'help' + (fresh ? ' is-new' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Help' },
      h('header', { class: 'help-top' },
        h('button', { class: 'btn btn-icon', type: 'button', title: 'Close (Esc)', 'aria-label': 'Close Help', onclick: closeHelp }, icon('back')),
        h('h1', { text: 'Help' }),
        tabs),
      h('div', { class: 'help-cols' }, nav, body));
  }

  /* ---------- layer: sheet, modal, zoom, cover ---------- */

  var modalFn = null, modalOpts = null;

  function openModal(fn, opts) {
    modalFn = fn;
    modalOpts = opts || {};
    app.ui.modal = true;
    renderLayer();
  }

  function closeModal() {
    modalFn = null;
    app.ui.modal = null;
    renderLayer();
  }

  function openConfirm(title, text, ok, fn) {
    openModal(function (close) {
      return [
        h('h2', { text: title }),
        text ? h('p', { text: text }) : null,
        h('div', { class: 'modal-actions' },
          h('button', { type: 'button', class: 'btn btn-lg', 'data-autofocus': '1', onclick: close }, 'Cancel'),
          h('button', { type: 'button', class: 'btn btn-primary btn-lg', onclick: function () { close(); fn(); } }, ok))
      ];
    });
  }

  function renderLayer() {
    var layer = $('#layer');
    var hadFocusInLayer = layer.contains(document.activeElement);
    layer.textContent = '';
    var g = app.game;
    if (app.screen === 'play' && g && app.ui.zoom) { add(layer, renderZoom(g)); }
    if (app.ui.sheet && app.screen === 'play') add(layer, renderSheet());
    if (app.ui.modal && modalFn) {
      var box = h('div', { class: 'modal' + (modalOpts && modalOpts.wide ? ' is-wide' : ''), role: 'dialog', 'aria-modal': 'true' });
      add(box, modalFn(closeModal));
      layer.appendChild(h('div', { class: 'scrim', onclick: closeModal }));
      layer.appendChild(box);
    }
    if (app.ui.cover) layer.appendChild(h('div', { class: 'cover', 'aria-label': 'Screen covered. Press B to come back.', onclick: function () { app.ui.cover = false; renderLayer(); } }));
    if (app.help) layer.appendChild(renderHelp());
    var auto = $('[data-autofocus]', layer);
    if (app.help) $('.help .seg [aria-checked="true"]', layer).focus();
    else if (auto && (app.ui.modal || app.ui.sheet)) auto.focus();
    else if (hadFocusInLayer) { var nb = $('[data-fk="next"]'); if (nb) nb.focus({ preventScroll: true }); }
    if (app.ui.zoom) queueFit();
  }

  /* ---------- End screen ---------- */

  function renderEnd() {
    var g = app.game;
    var order = g.sides.map(function (s, i) { return i; }).sort(function (a, b) { return g.sides[b].score - g.sides[a].score; });
    var top = g.sides[order[0]].score;
    var winners = order.filter(function (i) { return g.sides[i].score === top; });
    var title;
    if (winners.length > 1) title = "It's a tie!";
    else {
      var w = g.sides[winners[0]];
      if (w.kind === 'game') title = 'The game wins';
      else if (w.kind === 'class') title = 'The class wins!';
      else title = (w.numbered ? 'Player ' + w.name : w.name) + ' wins!';
    }
    var podium = h('div', { class: 'podium' });
    order.forEach(function (i) {
      var side = g.sides[i], style = {};
      if (side.color) { style['--team'] = side.color; style['--team-text'] = textOn(side.color); }
      else if (side.kind === 'game') { style['--team'] = 'var(--ink)'; style['--team-text'] = 'var(--paper)'; }
      podium.appendChild(h('div', { class: 'chip' + (winners.indexOf(i) >= 0 ? ' is-win' : ''), style: style, 'data-cheer': winners.length === 1 && side.kind !== 'game' ? '1' : null },
        h('span', { class: 'nm', text: playerLabel(side) }), h('span', { class: 'pts', text: String(side.score) })));
    });
    return h('section', { class: 'screen end', 'aria-label': 'Final scores' },
      h('span', { class: 'end-kicker', text: g.set.title || 'Final scores' }),
      h('h1', { class: 'end-title', text: title }),
      podium,
      h('div', { class: 'end-actions' },
        h('button', { type: 'button', class: 'btn btn-lg', onclick: function () { leaveEnd('start'); } }, 'New set'),
        h('button', { type: 'button', class: 'btn btn-primary btn-lg', 'data-fk': 'again', onclick: function () { leaveEnd('again'); } }, 'Play again')));
  }

  /* ---------- Editor ---------- */

  function blankQ(level) { return { level: level, question: '', answer: '', wrong: [], why: [], hint: '', solution: '', image: '', time: 0, fixed: false, open: false }; }

  function openEditor() {
    parseBox();
    var p = app.parsed, draft;
    if (p && p.set.questions.length) {
      draft = { title: p.set.title, shuffle: p.set.shuffle, questions: p.set.questions.map(function (q) { var c = clone(q); c.open = !!(c.wrong.length || c.hint || c.solution || c.image || c.time); return c; }) };
      if (p.errors.length) toast('Lines with mistakes were left out. Fix them here.');
    } else {
      draft = { title: '', shuffle: true, questions: [blankQ(1), blankQ(2), blankQ(3)] };
    }
    app.editor = draft;
    app.screen = 'editor';
    render();
  }

  var lastField = null;

  function editorText(draft) {
    var keep = [], map = [];
    draft.questions.forEach(function (q, i) {
      if (!q.question.trim() && !q.answer.trim()) return;
      var c = clone(q);
      c.wrong = (c.wrong || []).map(function (w) { return w.trim(); });
      var why = (c.why || []).slice();
      // Keep each WHY next to its wrong option when empty options are left out.
      var wrong = [], whyOut = [];
      c.wrong.forEach(function (w, k) { if (w) { wrong.push(w); whyOut.push((why[k] || '').trim()); } });
      c.wrong = wrong.slice(0, 5);
      c.why = whyOut.slice(0, 5);
      c.question = c.question.trim() || ' ';
      keep.push(c);
      map.push(i);
    });
    var out = S.toText({ title: draft.title.trim(), shuffle: draft.shuffle, questions: keep });
    return { text: out.text, lines: out.lines, map: map };
  }

  function editorCheck(draft) {
    var t = editorText(draft);
    var p = S.parseSet(t.text, { kind: 'text' });
    var byQ = {};
    var msgs = p.errors.concat(p.warnings).map(function (m) {
      var qi = m.line ? t.lines[m.line - 1] : -1;
      var di = qi >= 0 ? t.map[qi] : -1;
      if (di >= 0 && m.kind === 'error') byQ[di] = true;
      var where = '';
      if (di >= 0) {
        var q = draft.questions[di];
        var nth = draft.questions.slice(0, di + 1).filter(function (x) { return x.level === q.level; }).length;
        where = lvName(q.level) + ' ' + nth;
      }
      return { kind: m.kind, where: where, text: m.text, message: m.message, di: di };
    });
    return { text: t.text, parsed: p, msgs: msgs, byQ: byQ };
  }

  function renderEditor() {
    var d = app.editor;
    if (!d) { app.screen = 'start'; return renderStart(); }
    var check = editorCheck(d);
    var wrap = h('section', { class: 'screen editor', 'aria-label': 'Editor' });

    var title = h('input', { class: 'inp', type: 'text', placeholder: 'Title', 'aria-label': 'Set title', value: d.title, 'data-fk': 'ed-title',
      oninput: function () { d.title = title.value; } });
    var sym = h('div', { class: 'sym-btns', role: 'group', 'aria-label': 'Insert a symbol' });
    [['×', '×'], ['÷', '÷'], ['−', '−'], ['≤', '≤'], ['≥', '≥'], ['≠', '≠'], ['°', '°'], ['{/}', 'Fraction']].forEach(function (s) {
      sym.appendChild(h('button', { type: 'button', title: s[1], 'aria-label': s[1], onmousedown: function (e) { e.preventDefault(); }, onclick: function () { insertSymbol(s[0]); } },
        s[0] === '{/}' ? h('span', { html: '<span class="frac" style="font-size:0.8em"><span class="frac-n">a</span><span class="frac-d">b</span></span>' }) : s[0]));
    });
    wrap.appendChild(h('div', { class: 'ed-bar' },
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: function () { app.screen = 'start'; render(); } }, icon('back'), 'Back'),
      title, sym));
    wrap.appendChild(h('div', { class: 'ed-bar' },
      field('Shuffle options', seg([[true, 'Yes'], [false, 'No']], d.shuffle, function (v) { d.shuffle = v; render(); }, { key: 'ed-sh' })),
      h('span', { style: { flex: '1' } }),
      helpBtn('sets'),
      h('button', { type: 'button', class: 'btn', onclick: function () { download(fileName(d, 'txt'), editorText(d).text, 'text/plain'); } }, icon('download'), 'Download .txt'),
      h('button', { type: 'button', class: 'btn', onclick: function () { var c = editorCheck(d); download(fileName(d, 'csv'), S.toCSV(c.parsed.set), 'text/csv'); } }, icon('download'), 'Download .csv'),
      h('button', { type: 'button', class: 'btn btn-primary btn-lg', disabled: check.parsed.errors.length > 0, onclick: playFromEditor }, 'Play this set')));

    add(wrap, msgList(check.msgs.filter(function (m) { return m.di >= 0 || m.kind === 'error'; }), function (m) { var el = $('[data-fk="edq:' + m.di + ':question"]'); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }));

    var levelsShown = [];
    d.questions.forEach(function (q) { if (levelsShown.indexOf(q.level) < 0) levelsShown.push(q.level); });
    levelsShown.sort();
    levelsShown.forEach(function (l) { wrap.appendChild(editorLevel(d, l, check.byQ)); });

    var addLv = h('div', { class: 'ed-add' });
    range(1, 5).forEach(function (l) {
      if (levelsShown.indexOf(l) >= 0) return;
      addLv.appendChild(h('button', { type: 'button', class: 'lv-chip lv-' + l, style: { cursor: 'pointer' }, onclick: function () { d.questions.push(blankQ(l)); render(); } }, '+ ', chiliEl(l), lvName(l)));
    });
    if (addLv.childNodes.length) wrap.appendChild(addLv);
    return wrap;
  }

  function editorLevel(d, l, bad) {
    var box = h('section', { class: 'ed-level lv-' + l, 'aria-label': lvName(l) },
      h('div', { class: 'ed-head' }, lvChip(l)));
    var list = h('div', { class: 'ed-list' });
    var n = 0;
    d.questions.forEach(function (q, i) {
      if (q.level !== l) return;
      n++;
      list.appendChild(editorQuestion(d, q, i, n, bad[i]));
    });
    list.appendChild(h('div', null, h('button', { type: 'button', class: 'btn', onclick: function () {
      var at = -1;
      d.questions.forEach(function (q, i) { if (q.level === l) at = i; });
      d.questions.splice(at + 1, 0, blankQ(l));
      render();
      var f = $('[data-fk="edq:' + (at + 1) + ':question"]'); if (f) f.focus();
    } }, icon('plus'), 'Add question')));
    box.appendChild(list);
    return box;
  }

  function edInput(q, i, key, label, opts) {
    opts = opts || {};
    var el = h(opts.area ? 'textarea' : 'input', { class: 'inp', type: opts.area ? null : 'text', rows: opts.area ? '2' : null, placeholder: label, 'aria-label': label, 'data-fk': 'edq:' + i + ':' + key + (opts.k != null ? ':' + opts.k : ''),
      onfocus: function () { lastField = el; },
      oninput: function () {
        var v = el.value;
        if (opts.k != null) { q[key][opts.k] = v; }
        else if (key === 'time') q.time = /^\d+$/.test(v.trim()) ? +v.trim() : (v.trim() ? v.trim() : 0);
        else q[key] = v;
      },
      onchange: function () { render(); } });
    var v = opts.k != null ? (q[key][opts.k] || '') : (key === 'time' ? (q.time || '') : (q[key] || ''));
    el.value = String(v);
    return el;
  }

  function editorQuestion(d, q, i, n, bad) {
    q.wrong = q.wrong || [];
    q.why = q.why || [];
    var box = h('div', { class: 'ed-q' + (bad ? ' has-error' : '') });
    box.appendChild(h('div', { class: 'ed-row' },
      h('span', { class: 'ed-num', text: String(n) }),
      edInput(q, i, 'question', 'Question'),
      edInput(q, i, 'answer', 'Answer'),
      h('button', { type: 'button', class: 'btn', 'aria-expanded': String(!!q.open), onclick: function () { q.open = !q.open; render(); } }, q.open ? 'Less' : 'More'),
      h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': 'Delete question', title: 'Delete', onclick: function () { d.questions.splice(i, 1); render(); } }, icon('trash'))));
    if (q.open) {
      var more = h('div', { class: 'ed-more' });
      var wrongs = q.wrong.length ? q.wrong.length : 0;
      for (var k = 0; k < wrongs; k++) {
        more.appendChild(h('div', { class: 'ed-wrong wide' }, edInput(q, i, 'wrong', 'Wrong option ' + (k + 1), { k: k }), edInput(q, i, 'why', 'Why someone might pick it', { k: k })));
      }
      if (wrongs < 5) {
        more.appendChild(h('div', { class: 'wide' }, h('button', { type: 'button', class: 'btn', onclick: function () { q.wrong.push(''); q.why.push(''); render(); var f = $('[data-fk="edq:' + i + ':wrong:' + (q.wrong.length - 1) + '"]'); if (f) f.focus(); } },
          icon('plus'), wrongs ? 'Wrong option' : 'Make it multiple choice')));
      }
      more.appendChild(h('div', { class: 'ed-field wide' }, h('span', { class: 'label', text: 'Solution' }), edInput(q, i, 'solution', 'A worked answer, shown after the reveal', { area: true })));
      more.appendChild(h('div', { class: 'ed-field' }, h('span', { class: 'label', text: 'Hint' }), edInput(q, i, 'hint', 'A nudge (used in Climb the Ladder)')));
      more.appendChild(h('div', { class: 'ed-field' }, h('span', { class: 'label', text: 'Picture' }), edInput(q, i, 'image', 'images/picture.png or https://…')));
      more.appendChild(h('div', { class: 'ed-field' }, h('span', { class: 'label', text: 'Seconds' }), edInput(q, i, 'time', 'Usual timer')));
      if (q.wrong.length) {
        more.appendChild(h('div', { class: 'ed-field' }, h('span', { class: 'label', text: 'Option order' }),
          seg([[false, 'Shuffle'], [true, 'As written']], !!q.fixed, function (v) { q.fixed = v; render(); }, { key: 'edfix' + i })));
      }
      box.appendChild(more);
    }
    return box;
  }

  function insertSymbol(sym) {
    var el = lastField;
    if (!el || !document.body.contains(el)) { toast('Click in a box first.'); return; }
    var start = el.selectionStart || 0, end = el.selectionEnd || 0, v = el.value;
    var text = sym === '{/}' ? '{' + v.slice(start, end) + '/}' : sym;
    el.value = v.slice(0, start) + text + v.slice(end);
    var caret = sym === '{/}' ? start + text.length - 1 - (end > start ? 0 : 1) : start + text.length;
    if (sym === '{/}' && end === start) caret = start + 1;
    el.focus();
    el.setSelectionRange(caret, caret);
    el.dispatchEvent(new Event('input'));
  }

  function fileName(d, ext) {
    var base = S.plainMath(d.title || 'question set').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'question-set';
    return base + '.' + ext;
  }

  function download(name, text, type) {
    try {
      var blob = new Blob([text], { type: type + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = h('a', { href: url, download: name, style: { display: 'none' } });
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    } catch (e) {
      toast("This browser couldn't save the file.");
    }
  }

  function playFromEditor() {
    var c = editorCheck(app.editor);
    if (c.parsed.errors.length) return;
    app.text = c.text;
    app.forcedKind = '';
    parseBox();
    goSetup();
  }

  /* ---------- AI instructions ---------- */

  function buildPrompt(f) {
    var grade = (f.grade || '').trim() || '5th';
    var gradeTxt = /grade/i.test(grade) ? grade : grade + ' grade';
    var levels = (f.levels && f.levels.length ? f.levels : [1, 2, 3]).slice().sort();
    var names = levels.map(function (n) { return L.level(n).name; });
    var n = clamp(f.count, 1, 30);
    var type = f.type || 'open';
    var mc = type !== 'open';
    var lines = [
      'Write a question set for a review game called Showdown, for a ' + gradeTxt + ' class. Every question has a heat level. Each student picks a level, works the problem on a mini whiteboard, and the whole class shows their boards at once.',
      '',
      'Rules:',
      '- Start with a short TITLE line.',
      '- Use ' + (levels.length === 1 ? 'one level: ' + names[0] : 'these levels, in this order: ' + listJoin(names)) + '. Write exactly ' + n + (n === 1 ? ' question' : ' questions') + ' under each LEVEL line.'
    ];
    if (levels.length > 1) lines.push('- Every level practices the same skill. Each level is one clear step harder than the level before it: bigger numbers, more steps, or a trickier form. A level is not a grade level.');
    lines.push('- Every question must fit the topic or text at the end of this message and have one clear correct answer.');
    lines.push('- Keep each question short, so it can be read from the back of a classroom. Use words a ' + gradeTxt + ' student can read.');
    if (type === 'open') lines.push('- Every question is open answer: the question, then |, then the answer.');
    else if (type === 'mc') lines.push('- Every question is multiple choice: the question, then | and the correct answer, then | and each of 3 wrong options.');
    else lines.push('- Make about half the questions open answer (question | answer) and half multiple choice (question | correct answer | wrong option | wrong option | wrong option).');
    if (mc) lines.push('- Build every wrong option on a real mistake students make with this skill, never a random number.');
    if (mc && f.why) lines.push('- Under each multiple-choice question, add a WHY line that names the mistake behind each wrong option, in the same order, separated by |.');
    if (f.hints) lines.push('- Under each question, add a HINT line: a short nudge that does not give the answer away.');
    if (f.solutions) lines.push('- Under each question, add a SOLUTION line: a short worked answer.');
    lines.push('- Write math with plain symbols: × ÷ − ≤ ≥ ≠. Write a fraction as {3/4}, a mixed number as 2{1/2} and an exponent as 10^3.');
    lines.push('- Never use the | character inside a question, answer or note. Do not number the questions.');
    lines.push('- Reply with ONLY the set, in the exact format below, inside one code block, with nothing before or after it.');
    lines.push('', 'Format (a small example on a different topic):', '```', 'TITLE: Long division', '', 'LEVEL: Mild', '63 ÷ 9 | 7');
    if (f.hints) lines.push('  HINT: Think 9 × ? = 63.');
    if (f.solutions) lines.push('  SOLUTION: 9 × 7 = 63.');
    lines.push('', 'LEVEL: Medium');
    lines.push(mc ? '852 ÷ 8 | 106 R4 | 16 R4 | 106 | 105 R12' : '852 ÷ 8 | 106 R4');
    if (mc && f.why) lines.push('  WHY: Left out the 0 in the tens place. | Left out the remainder. | The remainder is bigger than 8.');
    if (f.hints) lines.push('  HINT: How many 8s are in 85?');
    if (f.solutions) lines.push('  SOLUTION: 8 × 106 = 848, and 852 − 848 = 4.');
    lines.push('```', '', 'Topic or text:', '"""', (f.topic || '').trim() || '[Type the topic here, or paste the text the class read.]', '"""');
    return lines.join('\n');
  }

  function openAI() {
    var saved = app.prefs.ai || {};
    var f = {
      topic: saved.topic || '', grade: saved.grade != null ? saved.grade : '5th',
      levels: Array.isArray(saved.levels) && saved.levels.length ? saved.levels : [1, 2, 3],
      count: saved.count || 5, type: saved.type || 'mix',
      hints: saved.hints != null ? !!saved.hints : false, solutions: saved.solutions != null ? !!saved.solutions : true, why: saved.why != null ? !!saved.why : true
    };
    openModal(function (close) {
      var out = h('textarea', { class: 'inp prompt-out', readonly: true, spellcheck: 'false', 'aria-label': 'Prompt to copy' });
      var msg = h('span', { class: 'copy-msg', role: 'status', 'aria-live': 'polite' });
      function update() { out.value = buildPrompt(f); msg.textContent = ''; app.prefs.ai = clone(f); savePrefs(); }
      var topic = h('textarea', { class: 'inp', rows: '3', placeholder: 'For example: long division with 2-digit divisors. Or paste a reading passage.', 'data-autofocus': '1',
        oninput: function () { f.topic = topic.value; update(); } });
      topic.value = f.topic;
      var grade = h('input', { class: 'inp', type: 'text', value: f.grade, 'aria-label': 'Grade', oninput: function () { f.grade = grade.value; update(); } });
      var lvBox = h('div', { class: 'lv-toggles' });
      range(1, 5).forEach(function (l) {
        var b = h('button', { type: 'button', class: 'lv-chip lv-' + l, 'aria-pressed': String(f.levels.indexOf(l) >= 0), onclick: function () {
          var i = f.levels.indexOf(l);
          if (i >= 0) { if (f.levels.length > 1) f.levels.splice(i, 1); } else f.levels.push(l);
          f.levels.sort();
          lvBox.querySelectorAll('button').forEach(function (x, k) { x.setAttribute('aria-pressed', String(f.levels.indexOf(k + 1) >= 0)); });
          update();
        } }, chiliEl(l), L.level(l).name);
        lvBox.appendChild(b);
      });
      var countSel = h('select', { class: 'inp', 'aria-label': 'Questions per level', onchange: function () { f.count = +countSel.value; update(); } });
      [3, 4, 5, 6, 8, 10, 12, 15, 20].forEach(function (n) { countSel.appendChild(h('option', { value: String(n), selected: n === f.count }, String(n))); });
      var typeSeg, checks;
      function redrawToggles() {
        var nt = seg([['open', 'Open answer'], ['mc', 'Multiple choice'], ['mix', 'A mix']], f.type, function (v) { f.type = v; redrawToggles(); update(); }, { key: 'ai-type' });
        typeSeg.replaceWith(nt);
        typeSeg = nt;
        var nc = toggles();
        checks.replaceWith(nc);
        checks = nc;
      }
      function toggles() {
        var yn = function (k, key) { return seg([[true, 'Yes'], [false, 'No']], f[k], function (v) { f[k] = v; redrawToggles(); update(); }, { key: key }); };
        return h('div', { class: 'ai-toggles' },
          row('Solutions', yn('solutions', 'ai-sol')),
          row('Hints', yn('hints', 'ai-hint')),
          f.type !== 'open' ? row('WHY notes', yn('why', 'ai-why')) : null);
      }
      typeSeg = h('div');
      checks = h('div');
      grade.classList.add('inp-short');
      countSel.classList.add('inp-short');
      var grid = section(null,
        row('Topic or text', topic),
        row('Grade', grade),
        row('Questions per level', countSel),
        row('Levels', lvBox),
        row('Answers', typeSeg),
        checks,
        row('Prompt', out));
      setTimeout(function () { redrawToggles(); update(); }, 0);
      return [
        h('h2', { text: 'AI instructions' }),
        h('p', { text: 'Fill in the blanks, copy the prompt into any AI chatbot, then paste its set into the big box.' }),
        grid,
        h('div', { class: 'modal-actions' },
          msg,
          h('button', { type: 'button', class: 'btn btn-lg', onclick: close }, 'Close'),
          h('button', { type: 'button', class: 'btn btn-primary btn-lg', onclick: function () { copyText(out, msg); } }, 'Copy prompt'))
      ];
    }, { wide: true });
  }

  function copyText(ta, msg) {
    var done = function () { msg.textContent = 'Copied'; };
    var fallback = function () {
      try { ta.focus(); ta.select(); document.execCommand('copy'); done(); } catch (e) { msg.textContent = 'Select the prompt and copy it.'; }
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(done, fallback);
    else fallback();
  }

  /* ---------- keys ---------- */

  function focusEntity(d) {
    var g = app.game, n = entities(g).length;
    if (!n) return;
    app.ui.focus = (app.ui.focus + d + n) % n;
    renderPlayParts();
  }

  function scoreKey(item) {
    var g = app.game;
    if (!g || g.step !== 'score' || (g.cfg.who === 'class' && g.cfg.method === 'count')) return;
    var ents = entities(g), i = ents[app.ui.focus];
    if (i == null) return;
    var tiles = tilesFor(g), t = null;
    tiles.forEach(function (x) {
      if (item.type === 'hit' && ((x.type === 'hit' && x.level === item.level) || (x.type === 'plain'))) t = t || x;
      if (item.type === 'miss' && x.type === 'miss' && x.level === 0) t = x;
    });
    if (t) markTile(i, t);
  }

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    var t = e.target;
    var typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    var k = e.key;

    if (app.help) { if (k === 'Escape' || k === '?') { e.preventDefault(); closeHelp(); } return; }
    if (k === '?' && !typing && !app.ui.modal) { e.preventDefault(); openHelp(); return; }
    if (app.ui.modal) { if (k === 'Escape') { e.preventDefault(); closeModal(); } return; }
    if (typing) { if (k === 'Escape') t.blur(); return; }
    if (app.screen !== 'play' || !app.game) return;
    if (e.altKey) return;
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey) return;

    if (app.ui.cover) {
      if (k === 'b' || k === 'B' || k === '.' || k === 'Escape') { e.preventDefault(); app.ui.cover = false; renderLayer(); }
      return;
    }
    if (app.ui.sheet) {
      if (k === 'Escape' || k === 's' || k === 'S') { e.preventDefault(); closeSheet(); }
      return;
    }
    var g = app.game, scoring = g.step === 'score';
    var onButton = t && t.tagName === 'BUTTON' && t.matches && t.matches(':focus-visible');
    switch (k) {
      case ' ':
      case 'Enter':
        if (onButton) return;
        e.preventDefault(); next(); return;
      case 'ArrowRight': case 'PageDown': e.preventDefault(); next(); return;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); back(); return;
      case 't': case 'T': e.preventDefault(); toggleTimer(); return;
      case '+': case '=': e.preventDefault(); addTime(); return;
      case 'p': case 'P': e.preventDefault(); pickAgain(); return;
      case 'o': case 'O': e.preventDefault(); toggleAllNotes('sol'); return;
      case 'm': case 'M': e.preventDefault(); toggleAllNotes('mis'); return;
      case 'b': case 'B': case '.': e.preventDefault(); app.ui.cover = true; renderLayer(); return;
      case 'f': case 'F': e.preventDefault(); toggleFull(); return;
      case 's': case 'S': e.preventDefault(); app.ui.sheet = true; renderLayer(); return;
      case 'z': case 'Z': {
        e.preventDefault();
        if (app.ui.zoom) { app.ui.zoom = null; renderLayer(); return; }
        var el = document.activeElement && document.activeElement.closest ? document.activeElement.closest('[data-q]') : null;
        var id = el ? +el.getAttribute('data-q') : (g.deal[g.levels[0]] || [])[0];
        if (id != null && !isNaN(id)) openZoom(id);
        return;
      }
      case 'Escape':
        e.preventDefault();
        if (app.ui.zoom) { app.ui.zoom = null; renderLayer(); return; }
        if (scoring) { app.ui.panelHidden = !app.ui.panelHidden; renderPlayParts(); }
        return;
      case 'Tab':
        if (scoring && !app.ui.panelHidden) { e.preventDefault(); focusEntity(e.shiftKey ? -1 : 1); }
        return;
      case 'ArrowDown': if (scoring) { e.preventDefault(); focusEntity(1); } return;
      case 'ArrowUp': if (scoring) { e.preventDefault(); focusEntity(-1); } return;
      case '0': case 'x': case 'X': if (scoring) { e.preventDefault(); scoreKey({ type: 'miss' }); } return;
    }
    if (/^[1-5]$/.test(k) && scoring) { e.preventDefault(); scoreKey({ type: 'hit', level: +k }); }
  });

  /* ---------- start up ---------- */

  function init() {
    var last = S.lastSet();
    if (last) { app.text = last.text; app.forcedKind = last.kind === 'csv' ? 'csv' : ''; }
    parseBox();
    var saved = store.get(KEY.game);
    if (saved && saved.v === 1 && !saved.over && Array.isArray(saved.sides) && saved.set && saved.cfg) {
      saved.timer.running = false;
      app.game = saved;
    } else if (saved) {
      store.del(KEY.game);
    }
    document.addEventListener('pointerdown', function () { Sound.unlock(); }, { once: true });
    document.addEventListener('keydown', function () { Sound.unlock(); }, { once: true });
    // The theme changed in another tab (or in Climb the Ladder): follow it.
    window.addEventListener('storage', function (e) {
      if (e.key !== KEY.theme) return;
      app.theme = loadTheme();
      document.documentElement.setAttribute('data-theme', app.theme);
    });
    var rt = null;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitAll, 120); });
    document.addEventListener('fullscreenchange', function () { setTimeout(fitAll, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitAll(); });
    render();
  }

  init();
})();
