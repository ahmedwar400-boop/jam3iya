'use strict';

(function () {

  /* ================= constants ================= */

  const STORE_KEY = 'jam3iya.v1';
  const LOCK_KEY = 'jam3iya.lock.v1';
  const GUARD_KEY = 'jam3iya.lock.guard.v1';
  const DEFAULT_COLOR = '#e6f2ef';
  const PALETTE = ['#e6f2ef', '#e3eefc', '#f8efdf', '#fbe8ec', '#efeafb', '#e9f1e4', '#0e7c66', '#16324f'];
  const MAX_MONTHS = 240;
  const MONTHS_PER_YEAR = 12;
  const MAX_YEARS = Math.ceil(MAX_MONTHS / MONTHS_PER_YEAR);
  const PIN_LEN = 4;
  const PATTERN_MIN = 4;
  const LOCK_ITER = 120000;

  const METHODS = [
    { key: 'cash', label: 'نقدي' },
    { key: 'transfer', label: 'تحويل' },
    { key: 'vodafone', label: 'فودافون كاش' },
    { key: 'other', label: 'أخرى' }
  ];
  const METHOD_LABEL = {};
  METHODS.forEach(function (m) { METHOD_LABEL[m.key] = m.label; });

  function methodLabel(key) {
    return METHOD_LABEL[key] || 'غير محدد';
  }

  const ICONS = ['', '🎓', '✈️', '🕋', '📈', '💍', '🏠', '🚗', '🎁'];

  function isIcon(v) {
    return typeof v === 'string' && ICONS.indexOf(v) >= 0;
  }

  const numberFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const monthFmt = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' });
  const dayFmt = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' });
  const weekFmt = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', timeZone: 'UTC' });

  /* ================= small helpers ================= */

  const $ = (sel, root) => (root || document).querySelector(sel);

  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function fmt(n) { return numberFmt.format(r2(n)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function uid() { return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function isISO(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function isHex(s) { return typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s); }

  /* ================= dates (all UTC, no DST drift) ================= */

  function parseISO(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function isoDate(y, m, d) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function addMonthsISO(startISO, k) {
    const p = parseISO(startISO);
    if (!p) return '';
    let y = p.y, m = p.m - 1 + k;
    y += Math.floor(m / 12);
    m = ((m % 12) + 12) % 12;
    const d = Math.min(p.d, daysInMonth(y, m + 1));
    return isoDate(y, m + 1, d);
  }
  function addDaysISO(startISO, k) {
    const p = parseISO(startISO);
    if (!p) return '';
    const d = new Date(Date.UTC(p.y, p.m - 1, p.d + k));
    return isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  function toDate(iso) {
    const p = parseISO(iso);
    return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)) : null;
  }
  function fmtMonthYear(iso) { const d = toDate(iso); return d ? monthFmt.format(d) : '—'; }
  function fmtFullDate(iso) { const d = toDate(iso); return d ? dayFmt.format(d) : '—'; }
  // a payment date always carries its weekday: "الاثنين 14 ديسمبر 2026"
  function fmtWeekday(iso) { const d = toDate(iso); return d ? weekFmt.format(d) : ''; }
  function fmtWeekdayDate(iso) { const d = toDate(iso); return d ? weekFmt.format(d) + ' ' + dayFmt.format(d) : '—'; }
  function fmtWeekdayShort(iso) {
    const p = parseISO(iso), d = toDate(iso);
    return (p && d) ? weekFmt.format(d) + ' ' + p.d + '/' + p.m + '/' + p.y : '—';
  }
  function todayISO() {
    const now = new Date();
    return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  /* ================= colour / theme ================= */

  const BASE_THEME = {
    '--bg': '#f3f6f5',
    '--appbar-bg': 'rgba(243,246,245,.92)',
    '--card': '#ffffff',
    '--card-2': '#f7faf9',
    '--chip-bg': '#f1f4f3',
    '--bar-track': '#edf2f0',
    '--text': '#12211d',
    '--muted': '#6b7c77',
    '--line': '#e4eae8',
    '--accent': '#0e7c66',
    '--accent-dark': '#0a5f4f',
    '--accent-soft': '#e6f2ef',
    '--on-accent': '#ffffff',
    '--warn': '#a86a12',
    '--warn-soft': '#fbf0dd',
    '--danger': '#b3261e',
    '--danger-soft': '#fdf3f2',
    '--danger-line': '#f0d5d2',
    '--sheet-bg': '#ffffff',
    '--hand': '#c98d5b',
    '--shadow': '0 1px 2px rgba(16,40,34,.06), 0 6px 18px rgba(16,40,34,.05)'
  };

  const DARK_THEME = {
    '--card': 'rgba(255,255,255,.08)',
    '--card-2': 'rgba(255,255,255,.12)',
    '--chip-bg': 'rgba(255,255,255,.13)',
    '--bar-track': 'rgba(255,255,255,.18)',
    '--text': '#f4f8f6',
    '--muted': 'rgba(244,248,246,.72)',
    '--line': 'rgba(255,255,255,.18)',
    '--accent': '#7ad6bd',
    '--accent-dark': '#a9e8d5',
    '--accent-soft': 'rgba(122,214,189,.18)',
    '--on-accent': '#08251f',
    '--warn': '#f2c983',
    '--warn-soft': 'rgba(242,201,131,.16)',
    '--danger': '#ffa79d',
    '--danger-soft': 'rgba(255,167,157,.14)',
    '--danger-line': 'rgba(255,167,157,.34)',
    '--hand': '#d9a479',
    '--shadow': '0 1px 2px rgba(0,0,0,.28), 0 8px 22px rgba(0,0,0,.20)'
  };

  const THEME_KEY = 'jam3iya.theme.v1';
  const THEME_LABEL = { auto: 'تلقائي', light: 'فاتح', dark: 'غامق' };
  let themeMode = (function () {
    try {
      const v = localStorage.getItem(THEME_KEY);
      return (v === 'light' || v === 'dark') ? v : 'auto';
    } catch (e) { return 'auto'; }
  })();

  function setThemeMode(m) {
    themeMode = (m === 'light' || m === 'dark') ? m : 'auto';
    try {
      if (themeMode === 'auto') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, themeMode);
    } catch (e) {}
    reapplyTheme();
    refreshThemeUI();
  }

  function reapplyTheme() {
    const rg = currentId ? getRoster(currentId) : null;
    if (rg) { applyTheme(rg.color); return; }
    const g = currentId ? getGroup(currentId) : null;
    applyTheme(g ? g.color : null);
  }

  function refreshThemeUI() {
    const el = $('#themeState');
    if (el) el.textContent = THEME_LABEL[themeMode] || THEME_LABEL.auto;
    Array.prototype.forEach.call(document.querySelectorAll('#themeSeg button'), function (b) {
      const on = b.getAttribute('data-theme') === themeMode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function hexToRgb(hex) {
    const h = String(hex || '').replace('#', '');
    return {
      r: parseInt(h.slice(0, 2), 16) || 0,
      g: parseInt(h.slice(2, 4), 16) || 0,
      b: parseInt(h.slice(4, 6), 16) || 0
    };
  }
  function rgba(hex, a) {
    const c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
  }
  function relLuminance(hex) {
    const c = hexToRgb(hex);
    const ch = [c.r, c.g, c.b].map(function (v) {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function mixHex(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    const f = function (x, y) { return Math.round(x + (y - x) * t); };
    const to2 = function (v) {
      const n = Math.max(0, Math.min(255, Math.round(v)));
      return n.toString(16).padStart(2, '0');
    };
    return '#' + to2(f(A.r, B.r)) + to2(f(A.g, B.g)) + to2(f(A.b, B.b));
  }

  const themeMeta = $('meta[name="theme-color"]');

  function setThemeVars(root, vars) {
    Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });
  }

  function applyTheme(color) {
    applyRows();
    const root = document.documentElement;
    const base = Object.assign({}, BASE_THEME);

    if (themeMode === 'dark') {
      root.classList.add('dark');
      setThemeVars(root, Object.assign({}, base, DARK_THEME, {
        '--bg': '#0b0f0e',
        '--appbar-bg': 'rgba(11,15,14,.92)',
        '--sheet-bg': '#121917'
      }));
      if (themeMeta) themeMeta.setAttribute('content', '#0b0f0e');
      return;
    }

    if (themeMode === 'light') {
      root.classList.remove('dark');
      setThemeVars(root, Object.assign({}, base, {
        '--bg': '#f6f8f7',
        '--appbar-bg': 'rgba(246,248,247,.92)',
        '--sheet-bg': '#ffffff'
      }));
      if (themeMeta) themeMeta.setAttribute('content', '#0e7c66');
      return;
    }

    if (!isHex(color)) {
      setThemeVars(root, base);
      root.classList.remove('dark');
      if (themeMeta) themeMeta.setAttribute('content', '#0e7c66');
      return;
    }

    const dark = relLuminance(color) < 0.36;
    root.classList.toggle('dark', dark);
    const vars = Object.assign({}, base, dark ? DARK_THEME : {}, {
      '--bg': color,
      '--appbar-bg': rgba(color, 0.92),
      '--sheet-bg': dark ? mixHex(color, '#0b1512', 0.62) : '#ffffff'
    });

    if (!dark) {
      // a strong light colour still needs a card that separates from the page
      vars['--card'] = '#ffffff';
    }

    Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });
    if (themeMeta) themeMeta.setAttribute('content', color);
  }

  /* ================= data ================= */

  let state = { groups: [], roster: [], role: '' };
  let currentId = null;
  let saveTimer = null;

  function normalizeGroup(raw) {
    const g = raw && typeof raw === 'object' ? raw : {};
    const payments = {};
    if (g.payments && typeof g.payments === 'object') {
      Object.keys(g.payments).forEach(function (k) {
        const idx = parseInt(k, 10);
        const v = Number(g.payments[k]);
        if (idx >= 1 && idx <= MAX_MONTHS && isFinite(v) && v > 0) payments[String(idx)] = r2(v);
      });
    }
    const months = Math.min(MAX_MONTHS, Math.max(1, parseInt(g.months, 10) || 1));
    let payout = parseInt(g.payout, 10);
    if (!(payout >= 1 && payout <= months)) payout = 0;
    let remindDay = parseInt(g.remindDay, 10);
    if (!(remindDay >= 1 && remindDay <= 28)) remindDay = 1;

    const methods = {};
    if (g.methods && typeof g.methods === 'object') {
      Object.keys(g.methods).forEach(function (k) {
        const idx = parseInt(k, 10);
        if (idx >= 1 && idx <= MAX_MONTHS && METHOD_LABEL[g.methods[k]]) methods[String(idx)] = g.methods[k];
      });
    }
    const lastMethod = METHOD_LABEL[g.lastMethod] ? g.lastMethod : 'cash';
    const icon = isIcon(g.icon) ? g.icon : '';

    const notes = {};
    if (g.notes && typeof g.notes === 'object') {
      Object.keys(g.notes).forEach(function (k) {
        const idx = parseInt(k, 10);
        const v = String(g.notes[k] == null ? '' : g.notes[k]).slice(0, 200).trim();
        if (idx >= 1 && idx <= MAX_MONTHS && v) notes[String(idx)] = v;
      });
    }

    const mode = g.mode === 'yearly' || g.mode === 'custom' ? g.mode : 'fixed';
    const incRaw = g.increase && typeof g.increase === 'object' ? g.increase : {};
    const incType = incRaw.type === 'amt' ? 'amt' : 'pct';
    let incValue = Math.max(0, r2(incRaw.value));
    if (incType === 'pct' && incValue > 100) incValue = 100;

    const years = {};
    if (g.years && typeof g.years === 'object') {
      Object.keys(g.years).forEach(function (k) {
        const idx = parseInt(k, 10);
        const v = Number(g.years[k]);
        if (idx >= 1 && idx <= MAX_YEARS && isFinite(v) && v > 0) years[String(idx)] = r2(v);
      });
    }

    return {
      id: typeof g.id === 'string' && g.id ? g.id : uid(),
      name: String(g.name || 'جمعية').slice(0, 40),
      icon: icon,
      color: isHex(g.color) ? g.color.toLowerCase() : DEFAULT_COLOR,
      start: isISO(g.start) ? g.start : todayISO(),
      amount: Math.max(0, r2(g.amount)),
      months: months,
      payout: payout,
      mode: mode,
      increase: { type: incType, value: incValue },
      years: years,
      remindOn: !!g.remindOn,
      remindDay: remindDay,
      visual: g.visual === 'gold' ? 'gold' : 'plant',
      note: String(g.note || '').slice(0, 200),
      createdAt: Number(g.createdAt) || Date.now(),
      payments: payments,
      methods: methods,
      lastMethod: lastMethod,
      notes: notes
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      const list = data && Array.isArray(data.groups) ? data.groups : [];
      state.groups = list.map(normalizeGroup);
      const roster = data && Array.isArray(data.roster) ? data.roster : [];
      state.roster = roster.map(normalizeRoster);
      state.role = data && (data.role === 'manager' || data.role === 'member') ? data.role : '';
    } catch (e) {
      state.groups = [];
      state.roster = [];
      state.role = '';
    }
  }

  function saveNow() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        app: 'jam3iya',
        version: 2,
        role: state.role || '',
        groups: state.groups,
        roster: state.roster
      }));
    } catch (e) {
      alert('مش قادر أحفظ البيانات على الجهاز. المساحة ممكن تكون مليانة.');
    }
  }
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 250);
  }

  function getGroup(id) {
    for (let i = 0; i < state.groups.length; i++) if (state.groups[i].id === id) return state.groups[i];
    return null;
  }

  /* ================= calculations ================= */

  function monthsWord(n) {
    if (n === 1) return 'شهر';
    if (n === 2) return 'شهرين';
    if (n <= 10) return n + ' شهور';
    return n + ' شهر';
  }

  function yearIndex(i) { return Math.floor((i - 1) / MONTHS_PER_YEAR) + 1; }

  function amountForMonth(g, i) {
    const y = yearIndex(i);
    if (g.mode === 'yearly') {
      const base = r2(g.amount);
      const inc = g.increase || { type: 'pct', value: 0 };
      if (!(inc.value > 0)) return base;
      if (inc.type === 'amt') return Math.max(0, r2(base + inc.value * (y - 1)));
      return Math.max(0, r2(base * Math.pow(1 + inc.value / 100, y - 1)));
    }
    if (g.mode === 'custom') {
      const v = Number(g.years && g.years[String(y)]);
      if (isFinite(v) && v > 0) return r2(v);
      return r2(g.amount);
    }
    return r2(g.amount);
  }

  function yearAmounts(g) {
    const n = Math.min(MAX_YEARS, Math.ceil(g.months / MONTHS_PER_YEAR));
    const out = [];
    for (let y = 1; y <= n; y++) {
      out.push({
        year: y,
        amount: amountForMonth(g, (y - 1) * MONTHS_PER_YEAR + 1),
        months: Math.min(MONTHS_PER_YEAR, g.months - (y - 1) * MONTHS_PER_YEAR)
      });
    }
    return out;
  }

  function stats(g) {
    let paid = 0, paidMonths = 0, nextMonth = 0, total = 0, minAmt = Infinity, maxAmt = 0;
    for (let i = 1; i <= g.months; i++) {
      const amt = amountForMonth(g, i);
      total += amt;
      if (amt > 0) {
        if (amt < minAmt) minAmt = amt;
        if (amt > maxAmt) maxAmt = amt;
      }
      const p = r2(g.payments[String(i)] || 0);
      paid += p;
      if (amt > 0 && p >= amt - 0.005) paidMonths++;
      else if (!nextMonth) nextMonth = i;
    }
    paid = r2(paid);
    total = r2(total);
    if (!isFinite(minAmt)) minAmt = 0;
    return {
      total: total,
      paid: paid,
      remaining: Math.max(0, r2(total - paid)),
      paidMonths: paidMonths,
      monthsLeft: g.months - paidMonths,
      payoutDate: g.payout ? addMonthsISO(g.start, g.payout - 1) : '',
      nextMonth: nextMonth,
      nextDate: nextMonth ? addMonthsISO(g.start, nextMonth - 1) : '',
      nextAmount: nextMonth ? amountForMonth(g, nextMonth) : 0,
      minAmount: minAmt,
      maxAmount: maxAmt,
      varies: r2(maxAmt - minAmt) > 0.005,
      pct: total > 0 ? Math.max(0, Math.min(100, (paid / total) * 100)) : 0
    };
  }

  function monthStatus(g, i) {
    const amt = amountForMonth(g, i);
    const p = r2(g.payments[String(i)] || 0);
    if (amt > 0 && p >= amt - 0.005) return { key: 'paid', label: 'مدفوع' };
    if (p > 0) return { key: 'partial', label: 'ناقص' };
    return { key: 'unpaid', label: 'لم يُسدد' };
  }

  /* ================= routing ================= */

  function route() {
    const h = (location.hash || '').replace(/^#/, '');
    const m = /^\/g\/([A-Za-z0-9_-]+)$/.exec(h);
    if (m) return { view: 'detail', id: m[1] };
    if (h === '/cal') return { view: 'cal' };
    const mm = /^\/m\/([A-Za-z0-9_-]+)$/.exec(h);
    if (mm) return { view: 'mgrDetail', id: mm[1] };
    return { view: 'home' };
  }

  function render() {
    if (!roleNow()) { showRole(); return; }
    const r = route();
    if (roleNow() === 'manager') {
      if (r.view === 'mgrDetail') {
        const g = getRoster(r.id);
        if (!g) { location.hash = '#/'; return; }
        showMgrDetail(g);
        return;
      }
      showMgrHome();
      return;
    }
    if (r.view === 'detail') {
      const g = getGroup(r.id);
      if (!g) { location.hash = '#/'; return; }
      showDetail(g);
    } else if (r.view === 'cal') {
      showCal();
    } else {
      showHome();
    }
  }

  function showHome() {
    currentId = null;
    $('#viewDetail').hidden = true;
    $('#viewCal').hidden = true;
    $('#viewHome').hidden = false;
    applyTheme(null);
    document.title = 'جمعية الخير';
    renderList();
    renderGarden();
    renderBanner();
    window.scrollTo(0, 0);
  }

  function showDetail(g) {
    currentId = g.id;
    $('#viewHome').hidden = true;
    $('#viewCal').hidden = true;
    $('#viewDetail').hidden = false;
    applyTheme(g.color);
    document.title = g.name + ' — جمعية الخير';
    renderDetail(g);
    window.scrollTo(0, 0);
  }

  function showCal() {
    currentId = null;
    $('#viewHome').hidden = true;
    $('#viewDetail').hidden = true;
    $('#viewCal').hidden = false;
    applyTheme(null);
    document.title = 'التقويم — جمعية الخير';
    if (!calInit) {
      const n = new Date();
      calY = n.getFullYear();
      calM = n.getMonth() + 1;
      calInit = true;
    }
    renderCalendar();
    window.scrollTo(0, 0);
  }

  /* ================= home ================= */

  function countLabel(n) {
    if (n === 1) return 'جمعية واحدة';
    if (n === 2) return 'جمعيتان';
    if (n >= 3 && n <= 10) return n + ' جمعيات';
    return n + ' جمعية';
  }

  const PIN_KEY = 'jam3iya.pin.v1';
  const ROW_KEY = 'jam3iya.rows.v1';

  function readPin() {
    try { return localStorage.getItem(PIN_KEY) || ''; } catch (e) { return ''; }
  }
  function writePin(id) {
    try {
      if (id) localStorage.setItem(PIN_KEY, id);
      else localStorage.removeItem(PIN_KEY);
    } catch (e) {}
  }

  function visibleGroups() {
    const pin = readPin();
    if (pin) {
      const g = getGroup(pin);
      if (g) return [g];
      writePin('');
    }
    return state.groups;
  }

  function renderGarden() {
    const box = $('#garden');
    const list = visibleGroups();
    if (list.length < 2 && !readPin()) { box.hidden = true; box.innerHTML = ''; return; }
    let best = null;
    list.forEach(function (g) {
      const s = stats(g);
      if (!best || s.pct > best.pct) best = { id: g.id, pct: s.pct };
    });
    box.innerHTML = list.map(function (g) {
      const s = stats(g);
      const pct = Math.round(s.pct);
      return '<button type="button" class="garden-item' + (g.id === best.id && pct > 0 ? ' lead' : '') + '" data-id="' + esc(g.id) + '">' +
        '<span class="gi-top"><span class="gi-icon">' + esc(g.icon || '•') + '</span><span class="gi-pct">' + pct + '%</span></span>' +
        '<span class="gi-plant' + (visualOf(g) === 'gold' ? ' gi-gold' : '') + '">' + (visualOf(g) === 'gold' ? jarSVG(pct) : plantSVG(pct)) + '</span>' +
        '<span class="gi-name">' + esc(g.name) + '</span>' +
        '<span class="gi-line" style="background:' + esc(g.color) + '"></span>' +
        '</button>';
    }).join('');
    box.hidden = false;
    Array.prototype.forEach.call(box.querySelectorAll('.garden-item'), function (b) {
      b.addEventListener('click', function () { location.hash = '#/g/' + b.getAttribute('data-id'); });
    });
  }

  function renderList() {
    const list = $('#list');
    const empty = $('#empty');
    list.innerHTML = '';
    const pinned = !!readPin();
    $('#homeCount').textContent = pinned ? 'مثبّتة' : (state.groups.length ? countLabel(state.groups.length) : '');
    if (pinned) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'show-all';
      chip.textContent = 'عرض كل الجمعيات';
      chip.addEventListener('click', function () { writePin(''); render(); });
      list.appendChild(chip);
    }
    empty.hidden = state.groups.length > 0;

    visibleGroups().forEach(function (g) {
      const s = stats(g);
      const pct = s.total > 0 ? Math.min(100, Math.round((s.paid / s.total) * 100)) : 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.setAttribute('data-id', g.id);

      const nextLine = s.nextMonth
        ? 'القسط الجاي: ' + fmtFullDate(s.nextDate)
        : 'كل الأقساط مدفوعة';

      card.innerHTML =
        '<div class="card-top">' +
          '<span class="card-title">' +
            '<span class="dot" style="background:' + esc(g.color) + '"></span>' +
            '<span class="card-name">' + (g.icon ? '<span class="card-icon">' + esc(g.icon) + '</span>' : '') + esc(g.name) + '</span>' +
          '</span>' +
          (g.payout ? '<span class="card-payout">الاستلام ' + esc(fmtMonthYear(s.payoutDate)) + '</span>' : '') +
        '</div>' +
        '<div class="card-meta">' + (s.varies
          ? 'من ' + esc(fmt(s.minAmount)) + ' لـ ' + esc(fmt(s.maxAmount)) + ' × ' + g.months + ' شهر'
          : esc(fmt(g.amount)) + ' × ' + g.months + ' شهر') + '</div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="card-row"><span>المدفوع <b>' + esc(fmt(s.paid)) + '</b> من <b>' + esc(fmt(s.total)) + '</b></span></div>' +
        '<div class="card-next' + (s.nextMonth ? '' : ' done') + '">' + esc(nextLine) + '</div>';

      const pin = document.createElement('span');
      pin.className = 'card-pin' + (readPin() === g.id ? ' on' : '');
      pin.setAttribute('role', 'button');
      pin.setAttribute('aria-label', readPin() === g.id ? 'شيل التثبيت' : 'ثبّت الجمعية دي في الرئيسية');
      pin.textContent = '📌';
      pin.addEventListener('click', function (e) {
        e.stopPropagation();
        writePin(readPin() === g.id ? '' : g.id);
        render();
      });
      card.appendChild(pin);

      card.addEventListener('click', function () { location.hash = '#/g/' + g.id; });
      list.appendChild(card);
    });
  }

  /* ================= reminders ================= */

  function reminderItems(today) {
    const t = parseISO(today);
    if (!t) return [];
    const todayTime = Date.UTC(t.y, t.m - 1, t.d);
    const out = [];
    state.groups.forEach(function (g) {
      if (!g.remindOn) return;
      for (let i = 1; i <= g.months; i++) {
        const amt = amountForMonth(g, i);
        const paid = r2(g.payments[String(i)] || 0);
        if (!(amt > 0) || paid >= amt - 0.005) continue;
        const due = addMonthsISO(g.start, i - 1);
        const p = parseISO(due);
        if (!p) continue;
        const dim = daysInMonth(p.y, p.m);
        const remindTime = Date.UTC(p.y, p.m - 1, Math.min(g.remindDay, dim));
        const dueTime = Date.UTC(p.y, p.m - 1, p.d);
        const sinceRemind = Math.round((todayTime - remindTime) / 86400000);
        const untilDue = Math.round((dueTime - todayTime) / 86400000);
        const dueNow = sinceRemind >= 0 && sinceRemind <= 10;
        const soon = untilDue >= 0 && untilDue <= 7;
        if (dueNow || soon) {
          out.push({ g: g, i: i, amount: amt, paid: paid, due: due, late: untilDue < 0 });
          break;
        }
      }
    });
    return out;
  }

  function renderBanner() {
    const box = $('#reminderBanner');
    const list = reminderItems(todayISO());
    if (!list.length) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    let html = '<div class="bn-head">تذكير السداد</div>';
    list.slice(0, 3).forEach(function (it) {
      html += '<button type="button" class="bn-item" data-g="' + esc(it.g.id) + '">' +
        '<span class="dot" style="background:' + esc(it.g.color) + '"></span>' +
        '<span class="bn-text"><b>' + esc(it.g.name) + '</b> — الشهر ' + it.i + ' · ' + esc(fmt(it.amount)) + '</span>' +
        '<span class="chip ' + (it.late ? 'partial' : 'unpaid') + '">' + (it.late ? 'متأخر' : 'مستحق') + '</span>' +
        '</button>';
    });
    if (list.length > 3) html += '<div class="bn-more">و ' + (list.length - 3) + ' كمان</div>';
    box.innerHTML = html;
    box.hidden = false;
    Array.prototype.forEach.call(box.querySelectorAll('.bn-item'), function (b) {
      b.addEventListener('click', function () { location.hash = '#/g/' + b.getAttribute('data-g'); });
    });
  }

  function notifyDue() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const list = reminderItems(todayISO());
    if (!list.length) return;
    const sig = list.map(function (x) { return x.g.id + ':' + x.i; }).join(',');
    const key = 'jam3iya.notify.v1';
    let prev = {};
    try { prev = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
    if (prev.sig === sig && prev.date === todayISO()) return;
    try {
      new Notification('جمعية الخير — تذكير سداد', {
        body: list.slice(0, 3).map(function (x) { return x.g.name + ': ' + fmt(x.amount); }).join(' • '),
        tag: 'jam3iya-due',
        icon: 'icons/icon-192.png'
      });
      localStorage.setItem(key, JSON.stringify({ sig: sig, date: todayISO() }));
    } catch (e) {}
  }

  function askNotifyPermission() {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'default') return;
    try {
      const p = Notification.requestPermission();
      if (p && p.then) p.then(function () {}).catch(function () {});
    } catch (e) {}
  }

  /* ================= calendar ================= */

  let calY = 0, calM = 0, calInit = false, calSel = '';
  const CAL_WEEK = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];

  function monthItems(y, m) {
    const map = {};
    state.groups.forEach(function (g) {
      for (let i = 1; i <= g.months; i++) {
        const iso = addMonthsISO(g.start, i - 1);
        const p = parseISO(iso);
        if (!p || p.y !== y || p.m !== m) continue;
        const amt = amountForMonth(g, i);
        const paid = r2(g.payments[String(i)] || 0);
        (map[iso] = map[iso] || []).push({
          g: g,
          i: i,
          amount: amt,
          paid: paid,
          st: monthStatus(g, i),
          payout: g.payout === i
        });
      }
    });
    return map;
  }

  function renderCalendar() {
    $('#calWeek').innerHTML = CAL_WEEK.map(function (d) { return '<span>' + d + '</span>'; }).join('');
    $('#calTitle').textContent = monthFmt.format(new Date(Date.UTC(calY, calM - 1, 1)));

    const dim = daysInMonth(calY, calM);
    const offset = (new Date(Date.UTC(calY, calM - 1, 1)).getUTCDay() + 1) % 7;
    const items = monthItems(calY, calM);
    const today = todayISO();

    let html = '';
    for (let k = 0; k < offset; k++) html += '<span class="cal-cell blank"></span>';
    for (let d = 1; d <= dim; d++) {
      const iso = isoDate(calY, calM, d);
      const list = items[iso] || [];
      const allPaid = list.length > 0 && list.every(function (x) { return x.st.key === 'paid'; });
      const isPayout = list.some(function (x) { return x.payout; });
      const cls = ['cal-cell'];
      if (list.length) cls.push(allPaid ? 'paid' : 'due');
      if (isPayout) cls.push('payout');
      if (iso === today) cls.push('today');
      if (iso === calSel) cls.push('sel');
      let dots = '';
      if (list.length) {
        dots = '<span class="cal-dots">' + list.slice(0, 3).map(function (x) {
          return '<i class="' + (x.st.key === 'paid' ? 'paid' : (x.payout ? 'payout' : 'due')) + '"></i>';
        }).join('') + '</span>';
      }
      html += '<button type="button" class="' + cls.join(' ') + '" data-date="' + iso + '">' +
        '<span class="cal-num">' + d + '</span>' + dots + '</button>';
    }
    $('#calGrid').innerHTML = html;

    Array.prototype.forEach.call($('#calGrid').querySelectorAll('button[data-date]'), function (b) {
      b.addEventListener('click', function () {
        calSel = b.getAttribute('data-date');
        renderCalendar();
      });
    });

    renderCalDay(items);
  }

  function renderCalDay(items) {
    const box = $('#calDay');
    if (!calSel) { box.hidden = true; box.innerHTML = ''; return; }
    const p = parseISO(calSel);
    if (!p) { box.hidden = true; return; }
    const list = items[calSel] || [];
    let html = '<div class="cal-day-head">' + esc(dayFmt.format(new Date(Date.UTC(p.y, p.m - 1, p.d)))) + '</div>';
    if (!list.length) {
      html += '<p class="cal-empty">مفيش أقساط في اليوم ده.</p>';
    } else {
      list.forEach(function (x) {
        html += '<div class="cal-item">' +
          '<span class="dot" style="background:' + esc(x.g.color) + '"></span>' +
          '<span class="ci-text"><b>' + esc(x.g.name) + '</b> · الشهر ' + x.i +
            (x.payout ? ' · <em>شهر الاستلام</em>' : '') + '</span>' +
          '<span class="ci-amt">' + esc(fmt(x.amount)) + '</span>' +
          '<span class="chip ' + x.st.key + '">' + x.st.label + '</span>' +
          '</div>';
      });
    }
    box.innerHTML = html;
    box.hidden = false;
  }

  /* ================= progress visual: growing plant / gold ingot ================= */

  const MILESTONE_TEXT = ['بذرة في الأرض', 'برعم صغير', 'نبتة صغيرة', 'نمت كويس', 'قربت تثمر', 'ثمرت 🪙'];
  const JAR_TEXT = ['البرطمان فاضي', 'بدأنا نحوش', 'ربع البرطمان', 'نص البرطمان', 'قرب يمتلى', 'البرطمان كامل'];

  let lastPct = 0;

  function milestoneOf(pct) {
    if (pct >= 100) return 5;
    if (pct >= 75) return 4;
    if (pct >= 50) return 3;
    if (pct >= 25) return 2;
    if (pct > 0) return 1;
    return 0;
  }

  function methodSelect(g, i, paid) {
    const stored = g.methods[String(i)];
    const fallback = g.lastMethod || 'cash';
    let opts = '';
    if (!stored && paid > 0) opts += '<option value="" selected>غير محدد</option>';
    METHODS.forEach(function (m) {
      const sel = stored ? m.key === stored : (!stored && paid <= 0 && m.key === fallback);
      opts += '<option value="' + m.key + '"' + (sel ? ' selected' : '') + '>' + m.label + '</option>';
    });
    return '<select data-method="' + i + '" aria-label="طريقة سداد الشهر ' + i + '">' + opts + '</select>';
  }

  function onMethodChange(e) {
    const sel = e.target;
    if (!sel || sel.tagName !== 'SELECT' || !sel.hasAttribute('data-method')) return;
    const g = getGroup(currentId);
    if (!g) return;
    const i = sel.getAttribute('data-method');
    const v = sel.value;
    if (v && METHOD_LABEL[v]) {
      g.methods[i] = v;
      g.lastMethod = v;
    } else {
      delete g.methods[i];
    }
    saveNow();
  }

  function onNoteInput(e) {
    const el = e.target;
    if (!el || el.tagName !== 'TEXTAREA' || !el.hasAttribute('data-note')) return;
    const g = getGroup(currentId);
    if (!g) return;
    const i = el.getAttribute('data-note');
    const v = String(el.value || '').slice(0, 200).trim();
    if (v) g.notes[i] = v;
    else delete g.notes[i];
    autoGrow(el);
    saveSoon();
  }

  function autoGrow(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(120, el.scrollHeight) + 'px';
  }

  function overdueDays(g) {
    const t = parseISO(todayISO());
    if (!t) return 0;
    const todayTime = Date.UTC(t.y, t.m - 1, t.d);
    for (let i = 1; i <= g.months; i++) {
      const amt = amountForMonth(g, i);
      const paid = r2(g.payments[String(i)] || 0);
      if (!(amt > 0) || paid >= amt - 0.005) continue;
      const p = parseISO(addMonthsISO(g.start, i - 1));
      if (!p) return 0;
      const days = Math.floor((todayTime - Date.UTC(p.y, p.m - 1, p.d)) / 86400000);
      return days > 0 ? days : 0;
    }
    return 0;
  }

  function wiltLevel(days) {
    if (days <= 0) return 0;
    if (days <= 7) return 1;
    if (days <= 20) return 2;
    return 3;
  }

  function visualOf(g) { return g && g.visual === 'gold' ? 'gold' : 'plant'; }
  function labelsOf(visual) { return visual === 'gold' ? JAR_TEXT : MILESTONE_TEXT; }

  /* ---------- the stem: one smooth cubic curve, drawn as a tapered shape ---------- */

  const STEM = { x0: 150, y0: 286, x1: 159, y1: 230, x2: 138, y2: 164, x3: 151, y3: 78 };

  function stemPoint(t) {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return {
      x: a * STEM.x0 + b * STEM.x1 + c * STEM.x2 + d * STEM.x3,
      y: a * STEM.y0 + b * STEM.y1 + c * STEM.y2 + d * STEM.y3
    };
  }

  function stemWidth(t) { return 2.0 + 8.6 * Math.pow(1 - t, 1.35); }

  function stemPath(frac) {
    const f = Math.max(0.02, Math.min(1, frac));
    const N = 20, left = [], right = [];
    for (let i = 0; i <= N; i++) {
      const t = f * i / N;
      const p = stemPoint(t);
      const a = stemPoint(Math.max(0, t - 0.008));
      const b = stemPoint(Math.min(1, t + 0.008));
      let dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const w = stemWidth(t) / 2;
      left.push((p.x + nx * w).toFixed(2) + ' ' + (p.y + ny * w).toFixed(2));
      right.push((p.x - nx * w).toFixed(2) + ' ' + (p.y - ny * w).toFixed(2));
    }
    return 'M' + left.join(' L') + ' L' + right.reverse().join(' L') + ' Z';
  }

  /* ---------- leaves: soft blades on a gentle arc ---------- */

  const LEAVES = [
    { t: 0.26, dir: 1, len: 54, wid: 21, tilt: -16, at: 0.12, fill: '#1fae8d' },
    { t: 0.44, dir: -1, len: 58, wid: 22, tilt: -11, at: 0.33, fill: '#16967c' },
    { t: 0.62, dir: 1, len: 50, wid: 19, tilt: -19, at: 0.55, fill: '#1fae8d' },
    { t: 0.80, dir: -1, len: 43, wid: 16, tilt: -14, at: 0.76, fill: '#16967c' }
  ];

  function leafBody(len, w, fill) {
    const tipY = -len * 0.10;
    return '<path class="leaf-fill" style="fill:' + fill + '" d="M0 0' +
      ' C' + (len * 0.16).toFixed(1) + ' ' + (-w * 1.05).toFixed(1) + ' ' + (len * 0.58).toFixed(1) + ' ' + (-w * 1.12).toFixed(1) + ' ' + len.toFixed(1) + ' ' + tipY.toFixed(1) +
      ' C' + (len * 0.58).toFixed(1) + ' ' + (w * 0.86).toFixed(1) + ' ' + (len * 0.18).toFixed(1) + ' ' + (w * 0.95).toFixed(1) + ' 0 0 Z"/>' +
      '<path class="leaf-rib" d="M4 -2 Q ' + (len * 0.5).toFixed(1) + ' ' + (-w * 0.5).toFixed(1) + ' ' + (len * 0.86).toFixed(1) + ' ' + (tipY + 2).toFixed(1) + '"/>';
  }

  function coinSVG(cx, cy, r) {
    const id = 'coin' + (++svgSeq);
    return '<defs><clipPath id="' + id + '"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/></clipPath></defs>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#goldGrad)"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#7a5510" stroke-opacity=".38" stroke-width="' + (r * 0.12).toFixed(2) + '"/>' +
      '<circle class="coin-rim" cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.63).toFixed(2) + '" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="' + (r * 0.12).toFixed(2) + '"/>' +
      '<g clip-path="url(#' + id + ')">' +
        '<ellipse class="coin-glint" cx="' + (cx - r * 0.18).toFixed(2) + '" cy="' + (cy - r * 0.62).toFixed(2) + '" rx="' + (r * 0.26).toFixed(2) + '" ry="' + (r * 0.8).toFixed(2) + '" fill="#fff" opacity="0" transform="rotate(-26 ' + cx + ' ' + cy + ')"/>' +
      '</g>' +
      '<ellipse cx="' + (cx - r * 0.34).toFixed(2) + '" cy="' + (cy - r * 0.4).toFixed(2) + '" rx="' + (r * 0.3).toFixed(2) + '" ry="' + (r * 0.17).toFixed(2) + '" fill="#fff" opacity=".45"/>';
  }

  function plantSVG(pct) {
    const g01 = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
    const frac = 0.16 + 0.84 * g01;
    let leaves = '';
    LEAVES.forEach(function (L) {
      const p = stemPoint(L.t);
      leaves += '<g class="leaf-pos" transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + L.tilt + ')' + (L.dir < 0 ? ' scale(-1 1)' : '') + '">' +
        '<g class="plant-leaf" data-leaf="' + L.at + '" style="opacity:' + (g01 >= L.at ? 1 : 0) + '">' +
        leafBody(L.len, L.wid, L.fill) + '</g></g>';
    });
    const bud = Math.max(0, Math.min(1, (g01 - 0.9) / 0.1));
    return '<svg class="plant-svg" viewBox="0 0 300 300" aria-hidden="true">' +
        '<defs>' + GOLD_DEFS + '</defs>' +
        '<ellipse cx="150" cy="291" rx="64" ry="10" fill="#c9d3ce" opacity=".5"/>' +
        '<g class="plant-sway">' +
          '<path class="plant-stem" data-stem d="' + stemPath(frac) + '"/>' +
          leaves +
          '<g class="plant-bud" data-bud style="opacity:' + bud.toFixed(2) + '">' +
            '<path d="M151 80 C143 74 142 64 149 58 C157 62 159 72 151 80 Z" fill="#2fae8f"/>' +
            '<path d="M151 80 C159 75 161 65 155 58 C147 62 145 72 151 80 Z" fill="#e8b93a"/>' +
          '</g>' +
          '<g class="plant-coin" data-coin style="opacity:' + (g01 >= 1 ? 1 : 0) + '">' + coinSVG(151, 56, 25) + '</g>' +
          '<g class="plant-spark">' +
            '<circle cx="96" cy="66" r="4" fill="#eec24b"/>' +
            '<circle cx="212" cy="88" r="3" fill="#22b394"/>' +
            '<circle cx="198" cy="38" r="3.4" fill="#eec24b"/>' +
            '<circle cx="102" cy="116" r="2.6" fill="#22b394"/>' +
          '</g>' +
          '<g class="plant-drop">' + coinSVG(206, 26, 10) + '</g>' +
        '</g>' +
      '</svg>';
  }

  /* ---------- the glass coin jar: coins drop in through the slot in the lid ---------- */

  let svgSeq = 0;

  const GOLD_DEFS = '<linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#ffe9a8"/><stop offset=".45" stop-color="#eec24b"/>' +
    '<stop offset=".75" stop-color="#d9a521"/><stop offset="1" stop-color="#f3d36b"/></linearGradient>';

  /* the jar: wide glass body, short neck, lid with the coin slot on top */
  const JAR_BODY = 'M116 88 L184 88 L184 112 C206 120 234 130 234 158 L234 220 Q234 250 204 250 L96 250 Q66 250 66 220 L66 158 C66 130 94 120 116 112 Z';
  const JAR_BASE = 248;       /* the coins rest on the bottom */
  const JAR_FULL_TOP = 126;   /* surface of the coins when the jar is full */
  const JAR_PILE_H = JAR_BASE - JAR_FULL_TOP;

  /* how far the pile sits below its full position: all the way down at 0% */
  function jarRise(g01) {
    return ((1 - g01) * (JAR_PILE_H + 22)).toFixed(2);
  }

  function handSVG() {
    const skin = '#f3cdad';
    const line = '#dda887';
    return '<g class="hand-shape">' +
        '<g fill="' + skin + '" stroke="' + line + '" stroke-width=".9" stroke-linejoin="round">' +
          '<rect x="-11" y="-34" width="22" height="22" rx="9"/>' +
          '<rect x="-16" y="-22" width="32" height="30" rx="13"/>' +
          '<rect x="-15" y="2" width="7.2" height="20" rx="3.6"/>' +
          '<rect x="-6.8" y="4" width="7.2" height="24" rx="3.6"/>' +
          '<rect x="1.4" y="4" width="7.2" height="22" rx="3.6"/>' +
          '<rect x="9.6" y="1" width="6.6" height="17" rx="3.3"/>' +
          '<rect x="-25" y="-14" width="8" height="17" rx="4" transform="rotate(-28 -21 -5)"/>' +
        '</g>' +
        '<path d="M-15 8 Q-4 12 6 9" fill="none" stroke="' + line + '" stroke-width=".9" stroke-opacity=".7"/>' +
      '</g>' +
      '<g class="bar-coin">' + coinSVG(0, 38, 8.6) + '</g>';
  }

  /* one coin, flat on the pile */
  function jarCoin(cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#goldGrad)" stroke="#7a5510" stroke-opacity=".42" stroke-width="1"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.58).toFixed(2) + '" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="1"/>';
  }

  /* the top row of coins: what the pile looks like from above */
  function jarSurface() {
    let out = '';
    for (let i = 0; i < 9; i++) {
      const x = 74 + i * 19;
      out += jarCoin(x, JAR_FULL_TOP, 9.2) +
        '<ellipse cx="' + (x - 2.4) + '" cy="' + (JAR_FULL_TOP - 3.6) + '" rx="3.6" ry="1.7" fill="#fff" opacity=".42"/>';
    }
    return out;
  }

  function jarSVG(pct) {
    const g01 = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
    const id = 'jar' + (++svgSeq);
    const full = g01 >= 1;
    const pileTop = JAR_FULL_TOP;
    const pileH = JAR_BASE - JAR_FULL_TOP + 12;
    return '<svg class="plant-svg jar-svg" viewBox="0 0 300 300" aria-hidden="true">' +
        '<defs>' + GOLD_DEFS +
          '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#dff0f3" stop-opacity=".42"/>' +
            '<stop offset=".45" stop-color="#cfe3e8" stop-opacity=".14"/>' +
            '<stop offset="1" stop-color="#e8f5f7" stop-opacity=".3"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#ffffff" stop-opacity=".2"/>' +
            '<stop offset=".45" stop-color="#ffffff" stop-opacity=".02"/>' +
            '<stop offset="1" stop-color="#ffffff" stop-opacity=".16"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + 'e" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#0b1a16" stop-opacity=".22"/>' +
            '<stop offset=".16" stop-color="#0b1a16" stop-opacity="0"/>' +
            '<stop offset=".84" stop-color="#0b1a16" stop-opacity="0"/>' +
            '<stop offset="1" stop-color="#0b1a16" stop-opacity=".22"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#fbfefe"/><stop offset=".6" stop-color="#ccd9dc"/><stop offset="1" stop-color="#eef4f5"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + 't" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#e3ecee"/><stop offset=".45" stop-color="#fdfefe"/><stop offset="1" stop-color="#dbe6e8"/>' +
          '</linearGradient>' +
          '<pattern id="' + id + 'c" patternUnits="userSpaceOnUse" width="34" height="16.6">' +
            jarCoin(8.5, 8.3, 8.4) + jarCoin(25.5, 8.3, 8.4) +
          '</pattern>' +
          '<clipPath id="' + id + 'k"><path d="' + JAR_BODY + '"/></clipPath>' +
        '</defs>' +
        '<ellipse class="jar-shadow" cx="150" cy="258" rx="88" ry="7"/>' +
        '<g class="jar-glow" style="opacity:' + (full ? 1 : 0) + '">' +
          '<ellipse cx="150" cy="180" rx="104" ry="94" fill="url(#goldGrad)" opacity=".16"/>' +
        '</g>' +
        /* the glass behind the coins */
        '<path d="' + JAR_BODY + '" fill="url(#' + id + 'b)"/>' +
        /* the coins, rising from the bottom of the jar */
        '<g clip-path="url(#' + id + 'k)">' +
          '<g class="jar-pile" data-jar-pile transform="translate(0 ' + jarRise(g01) + ')">' +
            '<rect x="56" y="' + pileTop + '" width="188" height="' + pileH + '" fill="url(#' + id + 'c)"/>' +
            jarSurface() +
            '<rect x="56" y="' + pileTop + '" width="188" height="' + pileH + '" fill="#2a1c00" opacity=".07"/>' +
          '</g>' +
        '</g>' +
        /* the coin on its way in, seen through the glass */
        '<g class="jar-drop" transform="translate(150 62)">' + coinSVG(0, 0, 8.4) + '</g>' +
        /* the glass itself: sheen, edge shade, edge light, moving gleam */
        '<g clip-path="url(#' + id + 'k)">' +
          '<rect x="56" y="40" width="188" height="230" fill="url(#' + id + 's)"/>' +
          '<rect x="56" y="40" width="188" height="230" fill="url(#' + id + 'e)"/>' +
          '<path class="jar-gloss" d="M92 146 C83 178 83 214 93 244" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="8" stroke-linecap="round"/>' +
          '<path d="M216 152 C224 178 224 208 215 240" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="5" stroke-linecap="round"/>' +
          '<g class="jar-gleam"><rect x="-34" y="50" width="26" height="210" fill="#fff" opacity=".28"/></g>' +
        '</g>' +
        '<path class="jar-outline" d="' + JAR_BODY + '"/>' +
        '<path d="M116 112 C136 119 164 119 184 112" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6"/>' +
        /* the lid, with the slot the coins go through */
        '<ellipse cx="150" cy="66" rx="44" ry="8" fill="url(#' + id + 't)" stroke="#9fb3b8" stroke-opacity=".45" stroke-width="1"/>' +
        '<path d="M106 66 L194 66 L194 78 Q194 86 186 86 L114 86 Q106 86 106 78 Z" fill="url(#' + id + 'l)" stroke="#9fb3b8" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M107 78 L193 78" stroke="#fff" stroke-opacity=".42" stroke-width="1.2"/>' +
        '<ellipse cx="150" cy="66" rx="16" ry="3.2" fill="#15211e" opacity=".9"/>' +
        '<ellipse cx="150" cy="65.2" rx="16" ry="2.6" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1"/>' +
        /* the hand dropping a coin into the slot */
        '<g class="bar-hand" transform="translate(188 55) rotate(96) scale(.9)">' + handSVG() + '</g>' +
        '<g class="jar-spark" style="opacity:' + (full ? 1 : 0) + '">' +
          '<circle cx="62" cy="136" r="4" fill="#eec24b"/>' +
          '<circle cx="240" cy="160" r="3.2" fill="#f6d873"/>' +
          '<circle cx="56" cy="204" r="2.8" fill="#eec24b"/>' +
          '<circle cx="244" cy="222" r="2.6" fill="#f6d873"/>' +
        '</g>' +
      '</svg>';
  }

  /* ---------- the card around either visual ---------- */

  function goldCardHTML(g, s) {
    const pct = Math.round(s.pct);
    const visual = visualOf(g);
    const stage = labelsOf(visual)[milestoneOf(pct)];
    const wilt = wiltLevel(overdueDays(g));
    return '<section class="gold-card v-' + visual + (pct >= 100 ? ' full' : '') + (wilt ? ' wilt wilt-' + wilt : '') + '" id="goldCard" data-pct="' + pct + '" data-visual="' + visual + '">' +
        '<div class="gold-head">' +
          '<span class="gold-label">' + (visual === 'gold' ? 'برطمانك بيمتلى مع كل قسط' : 'نبتتك بتكبر مع كل قسط') + '</span>' +
          '<b class="gold-pct" data-gold-pct>' + pct + '%</b>' +
        '</div>' +
        '<div class="gold-stage" id="goldStage">' + (visual === 'gold' ? jarSVG(pct) : plantSVG(pct)) + '</div>' +
        '<div class="gold-foot">' +
          '<span data-gold-paid>' + esc(fmt(s.paid)) + ' من ' + esc(fmt(s.total)) + '</span>' +
          '<span class="gold-badge" data-gold-badge>' + esc(stage) + '</span>' +
        '</div>' +
        (wilt ? '<p class="gold-wilt">' + (visual === 'gold' ? 'البرطمان مستني قسطه' : 'النبتة عايزة قسطها') + '</p>' : '') +
      '</section>';
  }

  function paintCard(card, pct) {
    const g01 = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
    if (card.getAttribute('data-visual') === 'gold') {
      const pile = $('[data-jar-pile]', card);
      if (pile) pile.setAttribute('transform', 'translate(0 ' + jarRise(g01) + ')');
      const spark = $('.jar-spark', card);
      if (spark) spark.style.opacity = g01 >= 1 ? '1' : '0';
      const glow = $('.jar-glow', card);
      if (glow) glow.style.opacity = g01 >= 1 ? '1' : '0';
      return;
    }
    const stem = $('[data-stem]', card);
    if (stem) stem.setAttribute('d', stemPath(0.16 + 0.84 * g01));
    Array.prototype.forEach.call(card.querySelectorAll('[data-leaf]'), function (lv) {
      const at = Number(lv.getAttribute('data-leaf')) || 0;
      lv.style.opacity = g01 >= at ? '1' : '0';
    });
    const bud = $('[data-bud]', card);
    if (bud) bud.style.opacity = Math.max(0, Math.min(1, (g01 - 0.9) / 0.1)).toFixed(2);
    const coin = $('[data-coin]', card);
    if (coin) coin.style.opacity = g01 >= 1 ? '1' : '0';
  }

  let growRaf = 0;

  function paintSmooth(card, target) {
    const shown = Number(card.getAttribute('data-shown'));
    const set = function (v) { card.setAttribute('data-shown', v.toFixed(2)); paintCard(card, v); };
    if (!isFinite(shown) || Math.abs(target - shown) < 0.4 || prefersReduced()) {
      set(target);
      return;
    }
    const now = (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const from = shown;
    const dur = Math.min(900, 300 + Math.abs(target - from) * 16);
    if (growRaf) cancelAnimationFrame(growRaf);
    function step(t) {
      const k = Math.min(1, (t - now) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      set(from + (target - from) * e);
      if (k < 1) growRaf = requestAnimationFrame(step);
      else { growRaf = 0; set(target); }
    }
    step(now);
  }

  function prefersReduced() {
    try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }

  function updateGold(g, s, opts) {
    const card = $('#goldCard');
    if (!card) return;
    const visual = visualOf(g);
    const pct = Math.max(0, Math.min(100, s.pct));
    const pctInt = Math.round(pct);
    const before = Number(card.getAttribute('data-pct')) || 0;
    card.setAttribute('data-pct', String(pctInt));
    card.classList.toggle('full', pctInt >= 100);

    const pctEl = $('[data-gold-pct]', card);
    if (pctEl) pctEl.textContent = pctInt + '%';
    const paidEl = $('[data-gold-paid]', card);
    if (paidEl) paidEl.textContent = fmt(s.paid) + ' من ' + fmt(s.total);
    const badge = $('[data-gold-badge]', card);
    if (badge) badge.textContent = labelsOf(visual)[milestoneOf(pctInt)];

    const wilt = wiltLevel(overdueDays(g));
    card.classList.remove('wilt', 'wilt-1', 'wilt-2', 'wilt-3');
    if (wilt) card.classList.add('wilt', 'wilt-' + wilt);
    let wiltLine = $('.gold-wilt', card);
    if (wilt && !wiltLine) {
      wiltLine = document.createElement('p');
      wiltLine.className = 'gold-wilt';
      wiltLine.textContent = visual === 'gold' ? 'البرطمان مستني قسطه' : 'النبتة عايزة قسطها';
      card.appendChild(wiltLine);
    } else if (!wilt && wiltLine) {
      wiltLine.remove();
    }

    paintSmooth(card, pct);

    if (opts && opts.drop) {
      const stageEl = $('#goldStage');
      if (stageEl) {
        stageEl.classList.remove('drop');
        void stageEl.offsetWidth;
        stageEl.classList.add('drop');
        setTimeout(function () { stageEl.classList.remove('drop'); }, 1000);
      }
      if (opts.levelUp) {
        card.classList.remove('levelup');
        void card.offsetWidth;
        card.classList.add('levelup');
        setTimeout(function () { card.classList.remove('levelup'); }, 1300);
        toast(pctInt >= 100 ? (visual === 'gold' ? 'مبروك! البرطمان اتملى 🪙' : 'مبروك! النبتة ثمرت 🪙') : 'تم ✓ ' + labelsOf(visual)[milestoneOf(pctInt)]);
      }
    }
  }


  /* ================= month row colours ================= */

  const PAID_PRESETS = [
    { key: 'green', label: 'أخضر', bg: '#e4f2ee', ink: '#0e7c66' },
    { key: 'gold', label: 'ذهبي', bg: '#fdf2cf', ink: '#8a6210' },
    { key: 'blue', label: 'أزرق', bg: '#e7eefb', ink: '#2f5aa8' }
  ];
  const PAYOUT_PRESETS = [
    { key: 'violet', label: 'بنفسجي', bg: '#f0eafa', ink: '#6b3fa0' },
    { key: 'amber', label: 'برتقالي', bg: '#fbeede', ink: '#a05c12' },
    { key: 'teal', label: 'تركواز', bg: '#e2f3f4', ink: '#0f6e74' },
    { key: 'rose', label: 'وردي', bg: '#fbe8ed', ink: '#a83a55' }
  ];

  function toneFrom(key, presets, fallback) {
    for (let i = 0; i < presets.length; i++) if (presets[i].key === key) return presets[i];
    if (isHex(key)) {
      const dark = relLuminance(key) > 0.62;
      return { key: key, label: 'لوني', bg: mixHex(key, '#ffffff', 0.86), ink: dark ? mixHex(key, '#000000', 0.42) : key };
    }
    return presets[fallback];
  }

  function readRows() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(ROW_KEY) || 'null'); } catch (e) { raw = null; }
    const o = raw && typeof raw === 'object' ? raw : {};
    return {
      paid: typeof o.paid === 'string' && o.paid ? o.paid : 'green',
      payout: typeof o.payout === 'string' && o.payout ? o.payout : 'violet'
    };
  }

  function writeRows(t) {
    try { localStorage.setItem(ROW_KEY, JSON.stringify(t)); } catch (e) {}
  }

  function applyRows() {
    const t = readRows();
    const paid = toneFrom(t.paid, PAID_PRESETS, 0);
    const pay = toneFrom(t.payout, PAYOUT_PRESETS, 0);
    const root = document.documentElement;
    root.style.setProperty('--row-paid-bg', paid.bg);
    root.style.setProperty('--row-paid-ink', paid.ink);
    root.style.setProperty('--row-paid-line', mixHex(paid.ink, '#ffffff', 0.8));
    root.style.setProperty('--row-partial-bg', mixHex(paid.bg, '#ffffff', 0.6));
    root.style.setProperty('--row-partial-line', mixHex(paid.ink, '#ffffff', 0.9));
    root.style.setProperty('--row-payout-bg', pay.bg);
    root.style.setProperty('--row-payout-ink', pay.ink);
    root.style.setProperty('--row-payout-line', mixHex(pay.ink, '#ffffff', 0.82));
  }

  function buildRowPicks() {
    const t = readRows();
    const paidTone = toneFrom(t.paid, PAID_PRESETS, 0);
    const payTone = toneFrom(t.payout, PAYOUT_PRESETS, 0);

    const mk = function (box, list, current, onPick, customKey) {
      box.innerHTML = '';
      list.forEach(function (p) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'row-pick' + (p.key === current.key ? ' on' : '');
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', p.key === current.key ? 'true' : 'false');
        b.innerHTML = '<i style="background:' + p.bg + ';border-color:' + p.ink + '"></i><span>' + p.label + '</span>';
        b.addEventListener('click', function () { onPick(p.key); });
        box.appendChild(b);
      });
      const lab = document.createElement('label');
      lab.className = 'row-pick' + (current.label === 'لوني' ? ' on' : '');
      lab.innerHTML = '<i style="background:' + current.bg + ';border-color:' + current.ink + '"></i><span>لون تاني</span>' +
        '<input type="color" value="' + esc(current.label === 'لوني' ? current.ink : '#0e7c66') + '" aria-label="لون مخصص">';
      const inp = lab.querySelector('input');
      inp.addEventListener('input', function () { onPick(inp.value); });
      box.appendChild(lab);
    };

    mk($('#rowPaidPicks'), PAID_PRESETS, paidTone, function (key) {
      const cur = readRows(); cur.paid = key; writeRows(cur); applyRows(); buildRowPicks();
    });
    mk($('#rowPayoutPicks'), PAYOUT_PRESETS, payTone, function (key) {
      const cur = readRows(); cur.payout = key; writeRows(cur); applyRows(); buildRowPicks();
    });
  }

  /* ================= detail ================= */

  function renderDetail(g) {
    const s = stats(g);
    lastPct = Math.round(s.pct);
    $('#detailTitle').textContent = (g.icon ? g.icon + ' ' : '') + g.name;

    let html = '<section class="summary">' +
      '<div class="sum-item"><span class="sum-label">إجمالي المطلوب</span><span class="sum-value" data-sum="total">' + esc(fmt(s.total)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">المدفوع</span><span class="sum-value accent" data-sum="paid">' + esc(fmt(s.paid)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">المتبقي</span><span class="sum-value" data-sum="remaining">' + esc(fmt(s.remaining)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">شهور مدفوعة</span><span class="sum-value" data-sum="paidMonths">' + s.paidMonths + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">شهور متبقية</span><span class="sum-value" data-sum="monthsLeft">' + s.monthsLeft + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">تاريخ الاستلام</span><span class="sum-value" data-sum="payout">' + esc(s.payoutDate ? fmtWeekdayDate(s.payoutDate) : 'لم يُحدد') + '</span></div>' +
      '</section>';

    if (s.varies) {
      html += '<p class="sum-hint">القسط مش ثابت: بيبدأ من ' + esc(fmt(s.minAmount)) + ' ويوصل لـ ' + esc(fmt(s.maxAmount)) + ' في الشهر. الإجمالي فوق محسوب على كل شهر بقسطه.</p>';
    }

    html += goldCardHTML(g, s);

    if (g.note) html += '<div class="note">' + esc(g.note) + '</div>';

    html += '<div class="list-head"><h2>الأقساط</h2>' +
      '<button type="button" class="link-btn" id="csvOne">تصدير CSV</button></div>' +
      '<div class="months" id="months"></div>' +
      '<div class="tools-row" style="margin-top:18px">' +
      '<button type="button" class="btn soft" id="editFromBody">تعديل بيانات الجمعية</button></div>';

    const body = $('#detailBody');
    body.innerHTML = html;

    const months = $('#months');
    const frag = document.createDocumentFragment();

    for (let i = 1; i <= g.months; i++) {
      const date = addMonthsISO(g.start, i - 1);
      const paid = r2(g.payments[String(i)] || 0);
      const st = monthStatus(g, i);
      const isPayout = g.payout === i;
      const amt = amountForMonth(g, i);

      const row = document.createElement('div');
      row.className = 'mrow' + (st.key === 'paid' ? ' paid' : (st.key === 'partial' ? ' partial' : '')) + (isPayout ? ' is-payout' : '');
      row.setAttribute('data-m', String(i));
      row.innerHTML =
        '<div class="mrow-head">' +
          '<div class="mrow-titles">' +
            '<span class="mrow-title">الشهر ' + i + '</span>' +
            '<span class="mrow-date">' + esc(fmtWeekdayDate(date)) + '</span>' +
          '</div>' +
          '<div class="chips">' +
            (isPayout ? '<span class="chip payout">شهر الاستلام</span>' : '') +
            '<span class="chip ' + st.key + '">' + st.label + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="mrow-bottom">' +
          '<div class="stat"><span>القسط</span><b>' + esc(fmt(amt)) + '</b></div>' +
          '<label class="paid-box"><span>المدفوع</span>' +
            '<input type="number" inputmode="decimal" min="0" step="any" value="' + (paid ? paid : '') + '" placeholder="0" data-month="' + i + '" aria-label="المدفوع في الشهر ' + i + '">' +
          '</label>' +
          '<div class="stat end"><span>المتبقي</span><b>' + esc(fmt(Math.max(0, r2(amt - paid)))) + '</b></div>' +
        '</div>' +
        '<div class="mrow-method' + (paid > 0 ? '' : ' off') + '">' +
          '<span>طريقة السداد</span>' + methodSelect(g, i, paid) +
        '</div>' +
        '<textarea class="mrow-note" data-note="' + i + '" rows="1" maxlength="200" placeholder="ملاحظة (اختياري)" aria-label="ملاحظة الشهر ' + i + '">' + esc(g.notes[String(i)] || '') + '</textarea>';

      frag.appendChild(row);
    }

    months.appendChild(frag);

    body.addEventListener('input', onPaidInput);
    body.addEventListener('input', onNoteInput);
    body.addEventListener('change', onPaidChange);
    body.addEventListener('change', onMethodChange);
    Array.prototype.forEach.call(document.querySelectorAll('#months textarea[data-note]'), function (el) {
      if (el.value) autoGrow(el);
    });
    $('#csvOne').addEventListener('click', function () { exportCSV([g], 'jam3iya'); });
    $('#editFromBody').addEventListener('click', function () { openSheet(g.id); });
  }

  function onPaidInput(e) {
    const input = e.target;
    if (!input || input.tagName !== 'INPUT' || !input.hasAttribute('data-month')) return;
    const g = getGroup(currentId);
    if (!g) return;

    const i = parseInt(input.getAttribute('data-month'), 10);
    const raw = input.value.trim();
    const v = raw === '' ? 0 : Number(raw);

    if (!isFinite(v) || v < 0) return;

    if (v <= 0) delete g.payments[String(i)];
    else g.payments[String(i)] = r2(v);

    updateRow(g, i);
    updateSummary(g);
    saveSoon();
  }

  function onPaidChange(e) {
    const input = e.target;
    if (!input || input.tagName !== 'INPUT' || !input.hasAttribute('data-month')) return;
    saveNow();

    const g = getGroup(currentId);
    if (!g) return;
    const i = parseInt(input.getAttribute('data-month'), 10);
    const paid = r2(g.payments[String(i)] || 0);
    if (paid > 0 && !g.methods[String(i)]) {
      g.methods[String(i)] = g.lastMethod || 'cash';
      saveSoon();
    }
    const s = stats(g);
    const nowPct = Math.round(s.pct);
    const levelUp = milestoneOf(nowPct) > milestoneOf(lastPct);
    lastPct = nowPct;
    updateGold(g, s, { drop: true, levelUp: levelUp });
  }

  function updateRow(g, i) {
    const row = $('#detailBody .mrow[data-m="' + i + '"]');
    if (!row) return;
    const paid = r2(g.payments[String(i)] || 0);
    const st = monthStatus(g, i);

    const rem = $('.stat.end b', row);
    if (rem) rem.textContent = fmt(Math.max(0, r2(amountForMonth(g, i) - paid)));

    const methodRow = $('.mrow-method', row);
    if (methodRow) methodRow.classList.toggle('off', !(paid > 0));

    const chip = $('.chip:not(.payout)', row);
    if (chip) {
      chip.className = 'chip ' + st.key;
      chip.textContent = st.label;
    }
    row.classList.toggle('paid', st.key === 'paid');
    row.classList.toggle('partial', st.key === 'partial');
  }

  function updateSummary(g) {
    const s = stats(g);
    const set = function (key, value) {
      const el = $('#detailBody [data-sum="' + key + '"]');
      if (el) el.textContent = value;
    };
    set('total', fmt(s.total));
    set('paid', fmt(s.paid));
    set('remaining', fmt(s.remaining));
    set('paidMonths', String(s.paidMonths));
    set('monthsLeft', String(s.monthsLeft));
    set('payout', s.payoutDate ? fmtMonthYear(s.payoutDate) : 'لم يُحدد');
    updateGold(g, s, null);
  }

  /* ================= sheet / form ================= */

  let editingId = null;
  let draftColor = DEFAULT_COLOR;

  function buildIcons() {
    const box = $('#fIcons');
    box.innerHTML = '';
    ICONS.forEach(function (c) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'icon-chip' + (c === draftIcon ? ' on' : '');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', c === draftIcon ? 'true' : 'false');
      b.setAttribute('aria-label', c ? 'رمز ' + c : 'بدون رمز');
      b.textContent = c || '✕';
      b.addEventListener('click', function () {
        draftIcon = c;
        buildIcons();
      });
      box.appendChild(b);
    });
  }

  function buildSwatches() {
    const box = $('#fColors');
    box.innerHTML = '';
    PALETTE.forEach(function (c) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (c.toLowerCase() === draftColor.toLowerCase() ? ' on' : '');
      b.style.background = c;
      b.setAttribute('data-color', c);
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', c.toLowerCase() === draftColor.toLowerCase() ? 'true' : 'false');
      b.setAttribute('aria-label', 'لون ' + c);
      b.addEventListener('click', function () {
        draftColor = c;
        buildSwatches();
      });
      box.appendChild(b);
    });

    const custom = document.createElement('label');
    custom.className = 'swatch-custom' + (PALETTE.indexOf(draftColor) === -1 ? ' on' : '');
    custom.innerHTML = '<span>لون تاني</span>' +
      '<input type="color" id="fColorCustom" value="' + esc(draftColor) + '" aria-label="لون مخصص">';
    box.appendChild(custom);

    const picker = $('#fColorCustom');
    picker.addEventListener('input', function () {
      draftColor = picker.value;
      Array.prototype.forEach.call(box.querySelectorAll('.swatch'), function (s) {
        s.classList.remove('on');
        s.setAttribute('aria-checked', 'false');
      });
      custom.classList.add('on');
    });
  }

  function payoutOptions(startISO, months, selected) {
    let html = '<option value="">لم يُحدد</option>';
    for (let i = 1; i <= months; i++) {
      const d = addMonthsISO(startISO, i - 1);
      html += '<option value="' + i + '"' + (String(selected) === String(i) ? ' selected' : '') + '>' +
        'الشهر ' + i + ' — ' + esc(fmtMonthYear(d)) + '</option>';
    }
    return html;
  }

  function openSheet(id) {
    editingId = id || null;
    const g = id ? getGroup(id) : null;

    $('#sheetTitle').textContent = g ? 'تعديل الجمعية' : 'جمعية جديدة';
    $('#fName').value = g ? g.name : '';
    $('#fStart').value = g ? g.start : todayISO();
    $('#fAmount').value = g ? (g.amount || '') : '';
    $('#fMonths').value = g ? g.months : '';
    $('#fNote').value = g ? g.note : '';
    draftColor = g ? g.color : PALETTE[state.groups.length % PALETTE.length];
    buildSwatches();
    draftIcon = g ? (g.icon || '') : '';
    buildIcons();
    draftVisual = g ? visualOf(g) : 'plant';
    renderVisualUI();

    draftMode = g ? g.mode : 'fixed';
    draftInc = g && g.increase ? { type: g.increase.type, value: g.increase.value } : { type: 'pct', value: 0 };
    draftYears = {};
    if (g && g.mode === 'custom') {
      yearAmounts(g).forEach(function (y) { draftYears[String(y.year)] = y.amount; });
    }
    $('#fIncValue').value = draftInc.value ? draftInc.value : '';
    draftRemind = g ? !!g.remindOn : false;
    $('#fRemindDay').value = String(g && g.remindDay ? g.remindDay : 1);
    renderRemindUI();
    renderModeUI();
    $('#fPayout').innerHTML = payoutOptions($('#fStart').value, Math.max(1, parseInt($('#fMonths').value, 10) || 1), g ? g.payout : 0);
    $('#deleteBtn').hidden = !g;
    $('#formError').hidden = true;

    $('#sheetBackdrop').hidden = false;
    $('#sheet').hidden = false;
    requestAnimationFrame(function () {
      $('#sheetBackdrop').classList.add('show');
      $('#sheet').classList.add('show');
      $('#sheet').scrollTop = 0;
    });
  }

  function closeSheet() {
    $('#sheet').classList.remove('show');
    $('#sheetBackdrop').classList.remove('show');
    setTimeout(function () {
      $('#sheet').hidden = true;
      $('#sheetBackdrop').hidden = true;
    }, 220);
    editingId = null;
  }

  function refreshPayoutSelect() {
    const months = Math.min(MAX_MONTHS, Math.max(1, parseInt($('#fMonths').value, 10) || 1));
    const start = isISO($('#fStart').value) ? $('#fStart').value : todayISO();
    let prev = parseInt($('#fPayout').value, 10) || 0;
    if (prev > months) prev = months;
    $('#fPayout').innerHTML = payoutOptions(start, months, prev);
  }

  /* ---------- installment mode (fixed / yearly / custom) ---------- */

  let draftMode = 'fixed';
  let draftInc = { type: 'pct', value: 0 };
  let draftYears = {};
  let draftRemind = false;
  let draftIcon = '';
  let draftVisual = 'plant';

  function renderVisualUI() {
    Array.prototype.forEach.call(document.querySelectorAll('#fVisual button'), function (b) {
      const on = b.getAttribute('data-visual') === draftVisual;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function renderRemindUI() {
    const sw = $('#remindToggle');
    sw.setAttribute('aria-checked', draftRemind ? 'true' : 'false');
    sw.classList.toggle('on', draftRemind);
    $('#remindState').textContent = draftRemind ? 'مفعّل' : 'مقفول';
    $('#remindDayWrap').hidden = !draftRemind;
  }

  function monthsFromForm() {
    const m = parseInt($('#fMonths').value, 10);
    return Math.min(MAX_MONTHS, Math.max(1, isFinite(m) ? m : 1));
  }

  function captureYears() {
    Array.prototype.forEach.call(document.querySelectorAll('#fYearInputs input[data-year]'), function (inp) {
      const v = Number(inp.value);
      if (isFinite(v) && v > 0) draftYears[inp.getAttribute('data-year')] = r2(v);
    });
  }

  function renderModeUI() {
    Array.prototype.forEach.call(document.querySelectorAll('#fMode button'), function (b) {
      const on = b.getAttribute('data-mode') === draftMode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#fIncType button'), function (b) {
      const on = b.getAttribute('data-inc') === draftInc.type;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });

    $('#fYearlyBox').hidden = draftMode !== 'yearly';
    $('#fCustomBox').hidden = draftMode !== 'custom';
    $('#fAmountLabel').textContent = draftMode === 'custom'
      ? 'القسط الافتراضي'
      : (draftMode === 'yearly' ? 'قسط أول سنة' : 'القسط الشهري');
    $('#fIncLabel').textContent = draftInc.type === 'pct' ? 'الزيادة كل سنة (%)' : 'الزيادة كل سنة (مبلغ)';
    if (draftMode === 'custom') renderYearInputs();
    renderPreview();
  }

  function renderYearInputs() {
    const box = $('#fYearInputs');
    const months = monthsFromForm();
    const years = Math.min(MAX_YEARS, Math.ceil(months / MONTHS_PER_YEAR));
    const base = Number($('#fAmount').value) || 0;
    const kept = {};
    Array.prototype.forEach.call(box.querySelectorAll('input[data-year]'), function (inp) {
      if (inp.value !== '') kept[inp.getAttribute('data-year')] = inp.value;
    });
    let html = '';
    for (let y = 1; y <= years; y++) {
      let val = kept[String(y)];
      if (val === undefined) val = draftYears[String(y)] !== undefined ? draftYears[String(y)] : (base || '');
      const from = (y - 1) * MONTHS_PER_YEAR + 1;
      const to = Math.min(y * MONTHS_PER_YEAR, months);
      html += '<label class="year-row">' +
        '<span>السنة ' + y + ' <i>شهر ' + from + '–' + to + '</i></span>' +
        '<input type="number" inputmode="decimal" min="0" step="any" data-year="' + y + '" value="' + val + '" placeholder="625">' +
        '</label>';
    }
    box.innerHTML = html;
  }

  function formSnapshot() {
    const years = {};
    Array.prototype.forEach.call(document.querySelectorAll('#fYearInputs input[data-year]'), function (inp) {
      const v = Number(inp.value);
      if (isFinite(v) && v > 0) years[inp.getAttribute('data-year')] = r2(v);
    });
    return {
      mode: draftMode,
      months: monthsFromForm(),
      amount: Math.max(0, Number($('#fAmount').value) || 0),
      increase: { type: draftInc.type, value: Math.max(0, Number($('#fIncValue').value) || 0) },
      years: years
    };
  }

  function renderPreview() {
    const box = $('#fPreview');
    const t = formSnapshot();
    if (!(t.amount > 0) && t.mode !== 'custom') { box.hidden = true; box.innerHTML = ''; return; }

    const years = Math.min(MAX_YEARS, Math.ceil(t.months / MONTHS_PER_YEAR));
    let total = 0;
    let rows = '';

    if (t.mode === 'fixed') {
      total = r2(t.amount * t.months);
      rows = '<div class="pv-row"><span>' + esc(fmt(t.amount)) + ' × ' + t.months + ' شهر</span><b>' + esc(fmt(total)) + '</b></div>';
      box.innerHTML = '<div class="pv-head">هيتحسب كده</div>' + rows;
      box.hidden = false;
      return;
    } else {
      for (let y = 1; y <= years; y++) {
        const from = (y - 1) * MONTHS_PER_YEAR + 1;
        const to = Math.min(y * MONTHS_PER_YEAR, t.months);
        const amt = amountForMonth(t, from);
        const n = to - from + 1;
        total += amt * n;
        rows += '<div class="pv-row"><span>السنة ' + y + ' <i>(' + monthsWord(n) + ')</i></span><b>' + esc(fmt(amt)) + '</b></div>';
      }
      total = r2(total);
    }

    box.innerHTML = '<div class="pv-head">هيتحسب كده</div>' + rows +
      '<div class="pv-total"><span>الإجمالي</span><b>' + esc(fmt(total)) + '</b></div>';
    box.hidden = false;
  }

  function showFormError(msg) {
    const box = $('#formError');
    box.textContent = msg;
    box.hidden = false;
  }

  function submitForm(e) {
    e.preventDefault();

    const name = $('#fName').value.trim();
    const start = $('#fStart').value;
    const months = parseInt($('#fMonths').value, 10);
    const payout = parseInt($('#fPayout').value, 10) || 0;
    const note = $('#fNote').value.trim();
    const t = formSnapshot();
    const amount = t.amount;

    if (!name) { showFormError('اكتب اسم الجمعية.'); return; }
    if (!isISO(start)) { showFormError('اختار تاريخ أول قسط.'); return; }
    if (!isFinite(months) || months < 1 || months > MAX_MONTHS) { showFormError('عدد الشهور لازم يكون بين 1 و ' + MAX_MONTHS + '.'); return; }
    if (!isFinite(amount) || amount <= 0) {
      showFormError(draftMode === 'custom' ? 'اكتب القسط الافتراضي.' : (draftMode === 'yearly' ? 'اكتب قسط أول سنة.' : 'القسط الشهري لازم يكون أكبر من صفر.'));
      return;
    }
    if (draftMode === 'yearly') {
      if (!(t.increase.value > 0)) { showFormError('اكتب نسبة الزيادة أو مبلغ الزيادة كل سنة.'); return; }
      if (t.increase.type === 'pct' && t.increase.value > 100) { showFormError('النسبة لازم تكون 100% أو أقل.'); return; }
    }

    const nYears = Math.min(MAX_YEARS, Math.ceil(months / MONTHS_PER_YEAR));
    const years = {};
    if (draftMode === 'custom') {
      for (let y = 1; y <= nYears; y++) {
        const v = Number(t.years[String(y)]);
        if (!isFinite(v) || v <= 0) { showFormError('اكتب القسط بتاع السنة ' + y + '.'); return; }
        years[String(y)] = r2(v);
      }
    }

    const mode = draftMode;
    const increase = mode === 'yearly' ? t.increase : { type: 'pct', value: 0 };
    const remindOn = draftRemind;
    const remindDay = parseInt($('#fRemindDay').value, 10) || 1;

    let saved;
    if (editingId) {
      saved = getGroup(editingId);
      saved.name = name;
      saved.color = draftColor;
      saved.start = start;
      saved.amount = r2(amount);
      saved.months = months;
      saved.payout = payout >= 1 && payout <= months ? payout : 0;
      saved.note = note;
      saved.mode = mode;
      saved.increase = increase;
      saved.years = years;
      saved.remindOn = remindOn;
      saved.remindDay = remindDay;
      saved.icon = draftIcon;
      saved.visual = draftVisual;
    } else {
      saved = normalizeGroup({
        id: uid(),
        name: name,
        icon: draftIcon,
        color: draftColor,
        start: start,
        amount: amount,
        months: months,
        payout: payout,
        note: note,
        mode: mode,
        increase: increase,
        years: years,
        remindOn: remindOn,
        remindDay: remindDay,
        visual: draftVisual,
        createdAt: Date.now(),
        payments: {}
      });
      state.groups.unshift(saved);
    }

    saveNow();
    const wasNew = !editingId;
    closeSheet();

    if (wasNew) location.hash = '#/g/' + saved.id;
    else {
      if (currentId === saved.id) showDetail(saved);
      else render();
    }
  }

  function deleteCurrent() {
    if (!editingId) return;
    const g = getGroup(editingId);
    if (!g) return;
    if (!confirm('تحذف جمعية "' + g.name + '" وكل أقساطها؟')) return;
    state.groups = state.groups.filter(function (x) { return x.id !== g.id; });
    saveNow();
    closeSheet();
    if (location.hash !== '#/') location.hash = '#/';
    else render();
  }

  /* ================= export / import ================= */

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportCSV(groups, namePrefix) {
    const rows = [];
    rows.push(['الجمعية', 'الرمز', 'الشهر', 'تاريخ الاستحقاق', 'القسط', 'المدفوع', 'طريقة السداد', 'المتبقي', 'الحالة', 'ملاحظة']);

    groups.forEach(function (g) {
      for (let i = 1; i <= g.months; i++) {
        const paid = r2(g.payments[String(i)] || 0);
        const st = monthStatus(g, i);
        const label = (g.payout === i ? 'شهر الاستلام - ' : '') + st.label;
        rows.push([
          g.name,
          g.icon || '',
          i,
          addMonthsISO(g.start, i - 1),
          amountForMonth(g, i),
          paid,
          methodLabel(g.methods[String(i)]),
          Math.max(0, r2(amountForMonth(g, i) - paid)),
          label,
          g.notes[String(i)] || ''
        ]);
      }
    });

    const csv = '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    download((namePrefix || 'jam3iya') + '-' + todayISO() + '.csv', csv, 'text/csv');
  }

  function exportJSON() {
    const payload = {
      app: 'jam3iya',
      version: 2,
      exportedAt: new Date().toISOString(),
      role: state.role || '',
      groups: state.groups,
      roster: state.roster
    };
    download('jam3iya-backup-' + todayISO() + '.json', JSON.stringify(payload, null, 2), 'application/json');
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = function () {
      let data;
      try {
        data = JSON.parse(String(reader.result));
      } catch (err) {
        alert('الملف مش مقروء. اتأكد إنه ملف نسخة احتياطية JSON.');
        return;
      }
      const list = Array.isArray(data) ? data : (data && Array.isArray(data.groups) ? data.groups : null);
      const rawRoster = (!Array.isArray(data) && data && Array.isArray(data.roster)) ? data.roster : null;
      if (!list && !rawRoster) {
        alert('الملف مش فيه بيانات جمعيات.');
        return;
      }
      const cleaned = (list || []).map(normalizeGroup);
      const cleanedRoster = rawRoster ? rawRoster.map(normalizeRoster).filter(function (g) { return g.members.length > 0; }) : null;
      if (!cleaned.length && !(cleanedRoster && cleanedRoster.length)) {
        alert('الملف فاضي.');
        return;
      }
      let msg = 'هيتم استبدال البيانات الحالية بـ ' + cleaned.length + ' جمعية';
      if (cleanedRoster) msg += ' و ' + cleanedRoster.length + ' جمعية بتديرها';
      msg += ' من الملف. نكمل؟';
      if (!confirm(msg)) return;
      state.groups = cleaned;
      if (cleanedRoster) state.roster = cleanedRoster;
      if (!Array.isArray(data) && data && (data.role === 'manager' || data.role === 'member') && !roleNow()) state.role = data.role;
      saveNow();
      if (location.hash !== '#/') location.hash = '#/';
      else render();
    };
    reader.onerror = function () { alert('مش قادر أقرأ الملف.'); };
    reader.readAsText(file);
  }

  /* ================= app lock ================= */

  const lockState = {
    rec: null,
    active: false,
    type: 'pin',
    pin: '',
    seq: [],
    drawing: false,
    onSecret: null,
    onCancel: null,
    busy: false,
    tick: null
  };

  let lastActive = Date.now();
  let hiddenAt = 0;
  let typeResolve = null;
  let toastTimer = null;

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.hidden = true; }, 250);
    }, 2400);
  }

  function readLock() {
    try {
      const raw = localStorage.getItem(LOCK_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (o && o.enabled && typeof o.hash === 'string' && o.hash && typeof o.salt === 'string') return o;
    } catch (e) {}
    return null;
  }
  function writeLock(rec) {
    try { localStorage.setItem(LOCK_KEY, JSON.stringify(rec)); } catch (e) {}
  }
  function clearLock() {
    try {
      localStorage.removeItem(LOCK_KEY);
      localStorage.removeItem(GUARD_KEY);
    } catch (e) {}
  }

  function readGuard() {
    try {
      const o = JSON.parse(localStorage.getItem(GUARD_KEY) || '{}');
      return { fails: Number(o.fails) || 0, until: Number(o.until) || 0 };
    } catch (e) { return { fails: 0, until: 0 }; }
  }
  function writeGuard(o) {
    try { localStorage.setItem(GUARD_KEY, JSON.stringify(o)); } catch (e) {}
  }

  function hasSubtle() {
    return !!(window.crypto && window.crypto.subtle && window.crypto.getRandomValues && window.TextEncoder);
  }
  function toHex(buf) {
    const b = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2);
    return s;
  }
  function fromHex(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }
  function deriveHash(secret, saltHex, iter) {
    const enc = new TextEncoder();
    return window.crypto.subtle
      .importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits'])
      .then(function (key) {
        return window.crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: fromHex(saltHex), iterations: iter, hash: 'SHA-256' },
          key,
          256
        );
      })
      .then(toHex);
  }
  function makeRecord(type, secret, grace) {
    const saltBytes = new Uint8Array(16);
    window.crypto.getRandomValues(saltBytes);
    const salt = toHex(saltBytes.buffer);
    return deriveHash(secret, salt, LOCK_ITER).then(function (hash) {
      return {
        v: 1,
        enabled: true,
        type: type,
        salt: salt,
        iter: LOCK_ITER,
        hash: hash,
        grace: grace,
        createdAt: Date.now()
      };
    });
  }
  function sameHash(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }
  function verifySecret(rec, secret) {
    return deriveHash(secret, rec.salt, rec.iter || LOCK_ITER).then(function (h) {
      return sameHash(h, rec.hash);
    });
  }

  /* ---------- lock screen UI ---------- */

  const PAT_DOTS = [];
  (function () {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) PAT_DOTS.push({ i: r * 3 + c, x: 60 + c * 100, y: 60 + r * 100 });
    }
  })();
  const PAT_R = 46;

  function lockMessage(msg) {
    const el = $('#lockMsg');
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  function pinDots(n) {
    Array.prototype.forEach.call(document.querySelectorAll('#pinDots i'), function (d, idx) {
      d.classList.toggle('on', idx < n);
    });
  }

  function drawPattern() {
    const svg = $('#patSvg');
    let lines = '';
    for (let k = 1; k < lockState.seq.length; k++) {
      const a = PAT_DOTS[lockState.seq[k - 1]];
      const b = PAT_DOTS[lockState.seq[k]];
      lines += '<line class="pat-line" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
    }
    let dots = '';
    PAT_DOTS.forEach(function (d) {
      const on = lockState.seq.indexOf(d.i) >= 0;
      dots += '<circle class="pat-dot' + (on ? ' on' : '') + '" cx="' + d.x + '" cy="' + d.y + '" r="' + (on ? 13 : 9) + '"/>';
    });
    svg.innerHTML = '<g class="pat-lines">' + lines + '</g>' + dots;
  }

  function openLockUI(cfg) {
    lockState.type = cfg.type === 'pattern' ? 'pattern' : 'pin';
    lockState.pin = '';
    lockState.seq = [];
    lockState.drawing = false;
    lockState.onSecret = cfg.onSecret || null;
    lockState.onCancel = cfg.onCancel || null;
    lockState.active = true;
    lockState.busy = false;
    if (lockState.tick) { clearInterval(lockState.tick); lockState.tick = null; }

    $('#lockTitle').textContent = cfg.title || 'جمعياتي مقفولة';
    $('#lockSub').textContent = cfg.sub || '';
    $('#pinBox').hidden = lockState.type !== 'pin';
    $('#patBox').hidden = lockState.type !== 'pattern';
    $('#lockCancel').hidden = !cfg.cancellable;
    $('#forgotBtn').hidden = !cfg.forgot;
    $('#forgotPanel').hidden = true;
    $('#lockCard').hidden = false;
    $('#lockCard').classList.remove('shake');
    lockMessage('');
    pinDots(0);
    if (lockState.type === 'pattern') drawPattern();

    $('#lock').hidden = false;
    document.documentElement.classList.add('locked');
    applyTheme(null);
  }

  function closeLockUI() {
    lockState.active = false;
    lockState.drawing = false;
    lockState.onSecret = null;
    lockState.onCancel = null;
    lockState.busy = false;
    if (lockState.tick) { clearInterval(lockState.tick); lockState.tick = null; }
    $('#lock').hidden = true;
    $('#forgotPanel').hidden = true;
    $('#lockCard').hidden = false;
    document.documentElement.classList.remove('locked');

    const r = route();
    if (r.view === 'detail') {
      const g = getGroup(r.id);
      applyTheme(g ? g.color : null);
    } else {
      applyTheme(null);
    }
  }

  function resetLockInput() {
    lockState.pin = '';
    lockState.seq = [];
    pinDots(0);
    if (lockState.type === 'pattern') drawPattern();
  }

  function pinPress(k) {
    if (!lockState.active || lockState.busy || lockState.type !== 'pin') return;
    if (k === 'back') {
      lockState.pin = lockState.pin.slice(0, -1);
      pinDots(lockState.pin.length);
      return;
    }
    if (!/^[0-9]$/.test(k)) return;
    if (lockState.pin.length >= PIN_LEN) return;
    lockState.pin += k;
    pinDots(lockState.pin.length);
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
    if (lockState.pin.length === PIN_LEN && lockState.onSecret) {
      const cb = lockState.onSecret;
      cb('n:' + lockState.pin);
    }
  }

  function svgPoint(svg, evt) {
    const r = svg.getBoundingClientRect();
    return {
      x: (evt.clientX - r.left) / r.width * 320,
      y: (evt.clientY - r.top) / r.height * 320
    };
  }

  function hitDot(p) {
    for (let k = 0; k < PAT_DOTS.length; k++) {
      const d = PAT_DOTS[k];
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      if (dx * dx + dy * dy <= PAT_R * PAT_R) return d.i;
    }
    return -1;
  }

  function patternAdd(i) {
    if (i < 0) return;
    const seq = lockState.seq;
    if (seq.indexOf(i) >= 0) return;
    if (seq.length) {
      const a = PAT_DOTS[seq[seq.length - 1]];
      const b = PAT_DOTS[i];
      const straight = (a.x === b.x || a.y === b.y || Math.abs(a.x - b.x) === Math.abs(a.y - b.y));
      if (straight) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        for (let k = 0; k < PAT_DOTS.length; k++) {
          if (PAT_DOTS[k].x === mx && PAT_DOTS[k].y === my && seq.indexOf(PAT_DOTS[k].i) < 0) {
            patternAdd(PAT_DOTS[k].i);
            break;
          }
        }
      }
    }
    seq.push(i);
    drawPattern();
    if (navigator.vibrate) { try { navigator.vibrate(7); } catch (e) {} }
  }

  function patternFinish() {
    if (!lockState.drawing) return;
    lockState.drawing = false;
    const seq = lockState.seq.slice();
    if (seq.length < PATTERN_MIN) {
      lockMessage('ارسم ' + PATTERN_MIN + ' نقط على الأقل.');
      setTimeout(function () { lockState.seq = []; drawPattern(); }, 500);
      return;
    }
    if (lockState.onSecret) lockState.onSecret('p:' + seq.join('-'));
  }

  /* ---------- unlock ---------- */

  function startCountdown(ms) {
    lockState.busy = true;
    const end = Date.now() + ms;
    if (lockState.tick) clearInterval(lockState.tick);
    const upd = function () {
      const left = end - Date.now();
      if (left <= 0) {
        clearInterval(lockState.tick);
        lockState.tick = null;
        lockState.busy = false;
        lockMessage('');
        return;
      }
      lockMessage('محاولات كتير غلط. استنى ' + Math.ceil(left / 1000) + ' ثانية وجرّب تاني.');
    };
    upd();
    lockState.tick = setInterval(upd, 500);
  }

  function unlockNow() {
    closeLockUI();
    lastActive = Date.now();
    render();
    setTimeout(notifyDue, 600);
  }

  function attemptUnlock(secret) {
    const rec = lockState.rec || readLock();
    if (!rec) { unlockNow(); return; }
    lockState.busy = true;
    verifySecret(rec, secret).then(function (ok) {
      if (ok) {
        writeGuard({ fails: 0, until: 0 });
        lockState.busy = false;
        unlockNow();
        return;
      }
      const guard = readGuard();
      const fails = (guard.fails || 0) + 1;
      let wait = 0;
      if (fails >= 7) wait = 300000;
      else if (fails >= 5) wait = 60000;
      else if (fails >= 3) wait = 15000;
      writeGuard({ fails: fails, until: wait ? Date.now() + wait : 0 });
      lockState.busy = false;
      resetLockInput();
      const card = $('#lockCard');
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
      if (wait) startCountdown(wait);
      else lockMessage('الباسورد غلط. جرّب تاني.');
    }).catch(function () {
      lockState.busy = false;
      lockMessage('حصلت مشكلة. جرّب تاني.');
    });
  }

  function startUnlock() {
    const rec = readLock();
    if (!rec) return false;
    lockState.rec = rec;
    const type = rec.type === 'pattern' ? 'pattern' : 'pin';
    openLockUI({
      type: type,
      title: 'جمعية الخير مقفولة',
      sub: type === 'pattern' ? 'ارسم النمط بتاعك عشان تفتح.' : 'اكتب الـ PIN بتاعك عشان تفتح.',
      cancellable: false,
      forgot: true,
      onSecret: function (secret) { attemptUnlock(secret); }
    });
    const guard = readGuard();
    const left = guard.until - Date.now();
    if (left > 0) startCountdown(left);
    return true;
  }

  function graceMs() {
    const rec = readLock();
    const m = rec && isFinite(rec.grace) ? Number(rec.grace) : 2;
    return Math.max(0, m) * 60000;
  }

  function lockNow() {
    if (!readLock() || lockState.active) return;
    if (!$('#sheet').hidden) closeSheet();
    if (!$('#settingsSheet').hidden) closeSettings();
    startUnlock();
  }

  function onVisibility() {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    if (hiddenAt && readLock() && !lockState.active) {
      if (Date.now() - hiddenAt >= graceMs()) lockNow();
    }
    hiddenAt = 0;
    lastActive = Date.now();
    if (!lockState.active) {
      const r = route();
      if (r.view === 'home') renderBanner();
      notifyDue();
    }
  }

  /* ---------- settings: turn the lock on / off ---------- */

  function askSecret(cfg) {
    return new Promise(function (resolve, reject) {
      openLockUI({
        type: cfg.type,
        title: cfg.title,
        sub: cfg.sub,
        cancellable: true,
        forgot: false,
        onSecret: function (secret) { resolve(secret); },
        onCancel: function () { reject(new Error('cancel')); }
      });
    });
  }

  function currentGrace() {
    const v = parseInt($('#fGrace').value, 10);
    return isFinite(v) ? v : 2;
  }

  function refreshLockUI() {
    const rec = readLock();
    const on = !!rec;
    const sw = $('#lockToggle');
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    sw.classList.toggle('on', on);
    $('#lockState').textContent = on
      ? (rec.type === 'pattern' ? 'مفعّل — نمط' : 'مفعّل — PIN 4 أرقام')
      : 'مش مفعّل';
    $('#lockTools').hidden = !on;
    $('#graceField').hidden = !on;
    if (on) $('#fGrace').value = String(isFinite(rec.grace) ? rec.grace : 2);
  }

  function chooseType() {
    $('#typeChooser').hidden = false;
    return new Promise(function (resolve) {
      typeResolve = function (v) {
        $('#typeChooser').hidden = true;
        typeResolve = null;
        resolve(v);
      };
    });
  }

  function setLockFlow(type) {
    if (!hasSubtle()) {
      toast('القفل مش مدعوم على المتصفح ده. جرّب من Chrome أو Safari.');
      return Promise.resolve(false);
    }
    const isPin = type === 'pin';
    return askSecret({
      type: type,
      title: isPin ? 'اختار الـ PIN' : 'ارسم النمط',
      sub: isPin ? '4 أرقام هتستخدمها عشان تفتح التطبيق.' : 'ارسم ' + PATTERN_MIN + ' نقط على الأقل.'
    }).then(function (first) {
      return askSecret({
        type: type,
        title: isPin ? 'أكد الـ PIN' : 'ارسم النمط تاني',
        sub: isPin ? 'اكتب نفس الـ 4 أرقام تاني.' : 'ارسم نفس النمط تاني.'
      }).then(function (second) {
        if (first !== second) {
          closeLockUI();
          refreshLockUI();
          toast('مش متطابقين. جرّب تاني.');
          return false;
        }
        return makeRecord(type, first, currentGrace()).then(function (rec) {
          writeLock(rec);
          writeGuard({ fails: 0, until: 0 });
          closeLockUI();
          refreshLockUI();
          toast('القفل اتفعّل ✓');
          return true;
        });
      });
    }).catch(function () {
      closeLockUI();
      refreshLockUI();
      return false;
    });
  }

  function verifyCurrent() {
    const rec = readLock();
    if (!rec) return Promise.resolve(true);
    const type = rec.type === 'pattern' ? 'pattern' : 'pin';
    return askSecret({
      type: type,
      title: type === 'pattern' ? 'ارسم النمط الحالي' : 'اكتب الـ PIN الحالي',
      sub: 'عشان نتأكد إنه إنت.'
    }).then(function (secret) {
      return verifySecret(rec, secret).then(function (ok) {
        closeLockUI();
        refreshLockUI();
        if (!ok) {
          toast('الباسورد غلط. القفل زي ما هو.');
          return false;
        }
        return true;
      });
    }).catch(function () {
      closeLockUI();
      refreshLockUI();
      return false;
    });
  }

  function disableLockFlow() {
    return verifyCurrent().then(function (ok) {
      if (!ok) return;
      clearLock();
      refreshLockUI();
      toast('اتشال القفل. بياناتك زي ما هي.');
    });
  }

  function changeLockFlow() {
    return verifyCurrent().then(function (ok) {
      if (!ok) return;
      return chooseType().then(function (type) {
        if (!type) return;
        return setLockFlow(type);
      });
    });
  }

  function onLockToggle() {
    if (lockState.active) return;
    if (readLock()) disableLockFlow();
    else chooseType().then(function (type) { if (type) setLockFlow(type); });
  }

  /* ---------- share the app without any data ---------- */

  // the app keeps everything in this device's storage, so the link alone carries nothing
  function appLink() {
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      return u.href;
    } catch (e) {
      return 'https://ahmedwar400-boop.github.io/jam3iya/';
    }
  }

  function copyAppLink() {
    const link = appLink();
    const done = function () { toast('اتنسخ اللينك — ابعته لأي حد'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(done).catch(function () { fallbackCopy(link, done, 'اللينك'); });
    } else {
      fallbackCopy(link, done, 'اللينك');
    }
  }

  function shareApp() {
    const link = appLink();
    if (navigator.share) {
      navigator.share({
        title: 'برنامج الجمعية',
        text: 'برنامج الجمعية — اللينك لوحده، من غير أي بيانات',
        url: link
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyAppLink();
      });
    } else {
      copyAppLink();
    }
  }

  /* ---------- settings sheet ---------- */

  function openSettings() {
    refreshLockUI();
    refreshRoleUI();
    refreshThemeUI();
    buildRowPicks();
    $('#typeChooser').hidden = true;
    $('#settingsBackdrop').hidden = false;
    $('#settingsSheet').hidden = false;
    requestAnimationFrame(function () {
      $('#settingsBackdrop').classList.add('show');
      $('#settingsSheet').classList.add('show');
      $('#settingsSheet').scrollTop = 0;
    });
  }

  function closeSettings() {
    $('#settingsSheet').classList.remove('show');
    $('#settingsBackdrop').classList.remove('show');
    setTimeout(function () {
      $('#settingsSheet').hidden = true;
      $('#settingsBackdrop').hidden = true;
    }, 220);
  }

  function resetLockFromForgot() {
    if (!confirm('هيتشال القفل وتفتح التطبيق. جمعياتك وأقساطك هتفضل زي ما هي. نكمل؟')) return;
    clearLock();
    closeLockUI();
    render();
    toast('اتشال القفل. بياناتك زي ما هي.');
  }

  let wipeArm = 0;
  function wipeAllData() {
    const btn = $('#wipeAll');
    if (Date.now() - wipeArm > 6000) {
      wipeArm = Date.now();
      btn.textContent = 'متأكد؟ اضغط تاني للمسح';
      setTimeout(function () {
        if (Date.now() - wipeArm >= 5900) { wipeArm = 0; btn.textContent = 'مسح كل البيانات'; }
      }, 6000);
      return;
    }
    wipeArm = 0;
    try {
      localStorage.removeItem(STORE_KEY);
      localStorage.removeItem(ROW_KEY);
      localStorage.removeItem(LOCK_KEY);
      localStorage.removeItem(GUARD_KEY);
      localStorage.removeItem(PIN_KEY);
    } catch (e) {}
    state = { groups: [], roster: [], role: '' };
    location.reload();
  }

  /* ================= مدير الجمعية ================= */

  let mgrTab = 'turn';
  let mgrMonth = 1;
  let mgrMonthFor = '';
  let draftMgr = null;

  function roleNow() {
    if (state.role === 'manager') return 'manager';
    if (state.role === 'member') return 'member';
    return '';
  }

  function normalizeMember(raw) {
    const m = raw && typeof raw === 'object' ? raw : {};
    return {
      id: (typeof m.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(m.id)) ? m.id : uid(),
      name: String(m.name == null ? '' : m.name).slice(0, 40).trim(),
      phone: String(m.phone == null ? '' : m.phone).slice(0, 25).trim()
    };
  }

  function normalizeRoster(raw) {
    const g = raw && typeof raw === 'object' ? raw : {};
    const members = (Array.isArray(g.members) ? g.members : []).map(normalizeMember).filter(function (m) { return !!m.name; });
    const paid = {};
    if (g.paid && typeof g.paid === 'object') {
      Object.keys(g.paid).forEach(function (k) {
        const idx = parseInt(k, 10);
        if (!(idx >= 1 && idx <= MAX_MONTHS)) return;
        const row = g.paid[k];
        if (!row || typeof row !== 'object') return;
        const clean = {};
        Object.keys(row).forEach(function (mid) {
          const cell = row[mid];
          if (!cell || typeof cell !== 'object') return;
          clean[mid] = {
            method: METHOD_LABEL[cell.method] ? cell.method : 'cash',
            note: String(cell.note == null ? '' : cell.note).slice(0, 200).trim(),
            at: String(cell.at || '')
          };
        });
        if (Object.keys(clean).length) paid[String(idx)] = clean;
      });
    }
    return {
      id: (typeof g.id === 'string' && g.id) ? g.id : uid(),
      name: String(g.name == null ? '' : g.name).slice(0, 40).trim() || 'جمعية',
      color: isHex(g.color) ? g.color : DEFAULT_COLOR,
      icon: isIcon(g.icon) ? g.icon : '',
      amount: Math.max(0, r2(g.amount)),
      start: isISO(g.start) ? g.start : todayISO(),
      freq: FREQ[g.freq] ? g.freq : 'month',
      note: String(g.note == null ? '' : g.note).slice(0, 200),
      members: members,
      paid: paid,
      createdAt: Number(g.createdAt) || Date.now()
    };
  }

  function getRoster(id) {
    for (let i = 0; i < state.roster.length; i++) if (state.roster[i].id === id) return state.roster[i];
    return null;
  }

  // how often an installment comes round: monthly (default), weekly or daily
  const FREQ = {
    month: { btn: 'شهري', adj: 'الشهري', one: 'شهر', dual: 'شهرين', many: 'شهور', def: 'الشهر', every: 'كل شهر' },
    week: { btn: 'أسبوعي', adj: 'الأسبوعي', one: 'أسبوع', dual: 'أسبوعين', many: 'أسابيع', def: 'الأسبوع', every: 'كل أسبوع' },
    day: { btn: 'يومي', adj: 'اليومي', one: 'يوم', dual: 'يومين', many: 'أيام', def: 'اليوم', every: 'كل يوم' }
  };

  function rosterFreq(g) { return (g && FREQ[g.freq]) ? g.freq : 'month'; }
  function freqWord(g, kind) { return FREQ[rosterFreq(g)][kind]; }
  function rosterUnit(g) { return freqWord(g, 'one'); }
  function rosterUnits(g) { return freqWord(g, 'many'); }
  function rosterPeriod(g, i) { return freqWord(g, 'def') + ' ' + i; }
  function rosterPeriodsLabel(g) { return 'ال' + freqWord(g, 'many'); }
  function rosterInstallmentLabel(g) { return 'القسط ' + freqWord(g, 'adj'); }
  function rosterDateLabel(g, iso) { return fmtWeekdayDate(iso); }
  function rosterCountWord(g, n) {
    const f = FREQ[rosterFreq(g)];
    if (n === 1) return f.one;
    if (n === 2) return f.dual;
    return n + ' ' + f.many;
  }

  function rosterMonths(g) { return g.members.length; }
  function rosterDate(g, i) {
    const f = rosterFreq(g);
    if (f === 'week') return addDaysISO(g.start, 7 * (i - 1));
    if (f === 'day') return addDaysISO(g.start, i - 1);
    return addMonthsISO(g.start, i - 1);
  }
  function rosterPot(g) { return r2(g.amount * rosterMonths(g)); }

  function cellOf(g, i, mid) {
    const row = g.paid[String(i)];
    return (row && row[mid]) ? row[mid] : null;
  }

  function setCell(g, i, mid, on) {
    const key = String(i);
    if (!on) {
      if (g.paid[key]) {
        delete g.paid[key][mid];
        if (!Object.keys(g.paid[key]).length) delete g.paid[key];
      }
      return;
    }
    if (!g.paid[key]) g.paid[key] = {};
    if (!g.paid[key][mid]) g.paid[key][mid] = { method: 'cash', note: '', at: todayISO() };
  }

  function rosterStats(g) {
    const n = rosterMonths(g);
    const per = r2(g.amount);
    const monthExpected = r2(per * n);
    const total = r2(monthExpected * n);
    let collected = 0, cells = 0;
    for (let i = 1; i <= n; i++) {
      const row = g.paid[String(i)] || {};
      g.members.forEach(function (m) {
        if (row[m.id]) { collected += per; cells++; }
      });
    }
    collected = r2(collected);
    return {
      months: n,
      per: per,
      monthExpected: monthExpected,
      total: total,
      collected: collected,
      remaining: Math.max(0, r2(total - collected)),
      cells: cells,
      allCells: n * n,
      pct: total > 0 ? Math.max(0, Math.min(100, (collected / total) * 100)) : 0
    };
  }

  function monthCollected(g, i) {
    const row = g.paid[String(i)] || {};
    let c = 0;
    g.members.forEach(function (m) { if (row[m.id]) c += g.amount; });
    return r2(c);
  }

  function monthPaidCount(g, i) {
    const row = g.paid[String(i)] || {};
    let c = 0;
    g.members.forEach(function (m) { if (row[m.id]) c++; });
    return c;
  }

  function datePassed(iso) {
    const a = parseISO(iso), t = parseISO(todayISO());
    if (!a || !t) return false;
    return Date.UTC(a.y, a.m - 1, a.d) <= Date.UTC(t.y, t.m - 1, t.d);
  }

  function currentTurnIndex(g) {
    const n = rosterMonths(g);
    for (let i = n; i >= 1; i--) {
      if (datePassed(rosterDate(g, i))) return i;
    }
    return 0;
  }

  function memberStats(g, idx) {
    const m = g.members[idx];
    const n = rosterMonths(g);
    let paidMonths = 0, missed = 0, paidTotal = 0;
    for (let i = 1; i <= n; i++) {
      if (cellOf(g, i, m.id)) { paidMonths++; paidTotal += g.amount; }
      else if (datePassed(rosterDate(g, i))) missed++;
    }
    return {
      member: m,
      order: idx + 1,
      turnDate: rosterDate(g, idx + 1),
      paidMonths: paidMonths,
      missed: missed,
      paidTotal: r2(paidTotal),
      expected: r2(g.amount * n)
    };
  }

  function telHref(phone) {
    const clean = String(phone || '').replace(/[^\d+]/g, '');
    return clean ? 'tel:' + clean : '';
  }

  function memberLabel(n) {
    if (n === 1) return 'مشترك واحد';
    if (n === 2) return 'مشتركين';
    if (n >= 3 && n <= 10) return n + ' مشتركين';
    return n + ' مشترك';
  }

  /* ---------- the role choice ---------- */

  function showRole() {
    $('#viewHome').hidden = true;
    $('#viewDetail').hidden = true;
    $('#viewCal').hidden = true;
    $('#viewMgrHome').hidden = true;
    $('#viewMgr').hidden = true;
    $('#viewRole').hidden = false;
    applyTheme(null);
    document.title = 'جمعية الخير';
    window.scrollTo(0, 0);
  }

  function setRole(role) {
    if (role !== 'manager' && role !== 'member') return;
    state.role = role;
    saveNow();
    if (location.hash && location.hash !== '#/') location.hash = '#/';
    else render();
    toast(role === 'manager' ? 'اتحولت لوضع مدير الجمعية' : 'اتحولت لوضع المشترك');
  }

  /* ---------- manager home ---------- */

  function renderMgrHome() {
    const list = $('#mgrList');
    const empty = $('#mgrEmpty');
    const total = state.roster.length;
    $('#mgrCount').textContent = total ? countLabel(total) : '';
    empty.hidden = total > 0;
    list.innerHTML = state.roster.map(function (g) {
      const s = rosterStats(g);
      const cur = currentTurnIndex(g);
      const curM = cur ? g.members[cur - 1] : null;
      const nextLine = !s.months
        ? 'ضيف المشتركين'
        : (curM ? 'الدور دلوقتي: ' + curM.name + ' — ' + fmtWeekdayShort(rosterDate(g, cur)) : 'الجمعية لسه ما بدأتش — ' + fmtWeekdayShort(rosterDate(g, 1)));
      return '<button type="button" class="card" data-rid="' + esc(g.id) + '">' +
          '<div class="card-top"><span class="card-title">' +
            '<span class="dot" style="background:' + esc(g.color) + '"></span>' +
            '<span class="card-name">' + (g.icon ? '<span class="card-icon">' + esc(g.icon) + '</span>' : '') + esc(g.name) + '</span></span>' +
          '<span class="card-payout">' + esc(memberLabel(s.months)) + '</span>' +
        '</div>' +
        '<div class="card-meta">' + esc(fmt(g.amount)) + ' ' + esc(freqWord(g, 'every')) + ' × ' + s.months + ' ' + esc(rosterUnits(g)) + ' · الجمعية ' + esc(fmt(s.total)) + '</div>' +
        '<div class="bar"><i style="width:' + Math.round(s.pct) + '%"></i></div>' +
        '<div class="card-row"><span>المحصل <b>' + esc(fmt(s.collected)) + '</b> من <b>' + esc(fmt(s.total)) + '</b></span></div>' +
        '<div class="card-next">' + esc(nextLine) + '</div>' +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(list.querySelectorAll('[data-rid]'), function (b) {
      b.addEventListener('click', function () { location.hash = '#/m/' + b.getAttribute('data-rid'); });
    });
  }

  function showMgrHome() {
    currentId = null;
    $('#viewHome').hidden = true;
    $('#viewDetail').hidden = true;
    $('#viewCal').hidden = true;
    $('#viewMgr').hidden = true;
    $('#viewRole').hidden = true;
    $('#viewMgrHome').hidden = false;
    applyTheme(null);
    document.title = 'جمعية الخير';
    renderMgrHome();
    window.scrollTo(0, 0);
  }

  /* ---------- manager detail ---------- */

  function showMgrDetail(g) {
    if (currentId !== g.id) mgrDeleteAsk = false;
    currentId = g.id;
    $('#viewHome').hidden = true;
    $('#viewDetail').hidden = true;
    $('#viewCal').hidden = true;
    $('#viewMgrHome').hidden = true;
    $('#viewRole').hidden = true;
    $('#viewMgr').hidden = false;
    applyTheme(g.color);
    document.title = g.name + ' — جمعية الخير';
    if (mgrMonthFor !== g.id || mgrMonth < 1 || mgrMonth > rosterMonths(g)) {
      mgrMonth = Math.max(1, currentTurnIndex(g) || 1);
      mgrMonthFor = g.id;
    }
    renderMgrDetail(g);
    window.scrollTo(0, 0);
  }

  function renderMgrDetail(g) {
    const s = rosterStats(g);
    const n = s.months;
    $('#mgrTitle').textContent = (g.icon ? g.icon + ' ' : '') + g.name;

    let html = '<section class="summary">' +
      '<div class="sum-item"><span class="sum-label">عدد المشتركين</span><span class="sum-value" data-msum="members">' + n + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">' + esc(rosterInstallmentLabel(g)) + '</span><span class="sum-value" data-msum="amount">' + esc(fmt(g.amount)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">المحصل</span><span class="sum-value accent" data-msum="collected">' + esc(fmt(s.collected)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">المتبقي</span><span class="sum-value" data-msum="remaining">' + esc(fmt(s.remaining)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">إجمالي الجمعية</span><span class="sum-value" data-msum="total">' + esc(fmt(s.total)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">قبض كل مشترك</span><span class="sum-value" data-msum="pot">' + esc(fmt(rosterPot(g))) + '</span></div>' +
      '</section>';

    if (!n) {
      html += '<div class="note">لسه مفيش مشتركين. اضغط تعديل وضيف المشتركين بترتيب القبض.</div>';
      $('#mgrBody').innerHTML = html;
      return;
    }

    html += '<div class="seg mgr-tabs" id="mgrTabs" role="tablist" aria-label="أقسام الجمعية">' +
        '<button type="button" data-mtab="turn" role="tab" class="' + (mgrTab === 'turn' ? 'on' : '') + '" aria-selected="' + (mgrTab === 'turn') + '">الدور</button>' +
        '<button type="button" data-mtab="months" role="tab" class="' + (mgrTab === 'months' ? 'on' : '') + '" aria-selected="' + (mgrTab === 'months') + '">' + esc(rosterPeriodsLabel(g)) + '</button>' +
        '<button type="button" data-mtab="members" role="tab" class="' + (mgrTab === 'members' ? 'on' : '') + '" aria-selected="' + (mgrTab === 'members') + '">المشتركين</button>' +
        '<button type="button" data-mtab="report" role="tab" class="' + (mgrTab === 'report' ? 'on' : '') + '" aria-selected="' + (mgrTab === 'report') + '">التقرير</button>' +
      '</div>';

    if (mgrTab === 'turn') html += mgrTurnHTML(g);
    else if (mgrTab === 'months') html += mgrMonthsHTML(g);
    else if (mgrTab === 'report') html += mgrReportHTML(g);
    else html += mgrMembersHTML(g);

    if (g.note) html += '<div class="note">' + esc(g.note) + '</div>';

    if (mgrDeleteAsk) {
      html += '<div class="confirm-box" id="mgrDeleteConfirm" role="alertdialog" aria-label="تأكيد حذف الجمعية">' +
          '<p class="confirm-text">هتتشال جمعية «' + esc(g.name) + '» و' + n + ' مشترك وكل سجلات الدفع بتاعتها. مفيش رجوع بعد كده.</p>' +
          '<div class="tools-row">' +
            '<button type="button" class="btn danger" id="mgrDeleteYes">أيوه، احذف الجمعية</button>' +
            '<button type="button" class="btn ghost" id="mgrDeleteNo">إلغاء</button>' +
          '</div>' +
        '</div>';
    }

    html += '<div class="tools-row" style="margin-top:18px">' +
        '<button type="button" class="btn soft" id="mgrEditFromBody">تعديل الجمعية والمشتركين</button>' +
        '<button type="button" class="btn soft" id="mgrCsvOne">تصدير CSV</button>' +
        '<button type="button" class="btn danger" id="mgrDeleteFromBody">حذف الجمعية</button>' +
      '</div>';

    $('#mgrBody').innerHTML = html;
  }

  function blessingCardHTML() {
    return '<div class="dua-card">' +
      '<span class="dua-card-k">فضل من الله</span>' +
      '<p class="verse">وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ</p>' +
      '<span class="verse-ref">سورة إبراهيم · الآية ٧</span>' +
      '<p class="dua-card-text">الحمد لله الذي وفّقك لهذه الجمعية، والفضل كله من الله وحده، مش شطارة منك. فاشكر الله على نعمته، واصرف المال في شيء نافع لك ولأهلك.</p>' +
      '</div>';
  }

  function mgrTurnHTML(g) {
    const n = rosterMonths(g);
    const cur = currentTurnIndex(g);
    const pot = rosterPot(g);
    let html = '';

    if (!cur) {
      html += '<div class="mgr-turn now"><span class="mgr-turn-k">الجمعية لسه ما بدأتش</span>' +
        '<b class="mgr-turn-name">أول ' + esc(rosterUnit(g)) + ': ' + esc(fmtWeekdayDate(rosterDate(g, 1))) + '</b>' +
        '<span class="mgr-turn-sub">أول واحد بيقبض: ' + esc(g.members[0].name) + '</span></div>';
    } else {
      const m = g.members[cur - 1];
      html += '<div class="mgr-turn now">' +
        '<span class="mgr-turn-k">الدور دلوقتي — ' + esc(rosterPeriod(g, cur)) + ' من ' + n + '</span>' +
        '<b class="mgr-turn-name">' + esc(m.name) + '</b>' +
        '<span class="mgr-turn-sub">' + esc(fmtWeekdayDate(rosterDate(g, cur))) + ' · بيقبض ' + esc(fmt(pot)) + '</span>' +
        phoneActionsHTML(m) +
        '</div>' +
        blessingCardHTML();
      if (cur < n) {
        const nx = g.members[cur];
        html += '<div class="mgr-turn next">' +
          '<span class="mgr-turn-k">اللي بعده — ' + esc(rosterPeriod(g, cur + 1)) + '</span>' +
          '<b class="mgr-turn-name">' + esc(nx.name) + '</b>' +
          '<span class="mgr-turn-sub">' + esc(fmtWeekdayDate(rosterDate(g, cur + 1))) + '</span>' +
          '</div>';
      } else {
        html += '<div class="mgr-turn next"><span class="mgr-turn-k">ده آخر دور في الجمعية</span><b class="mgr-turn-name">الجمعية بتخلص ' + esc(fmtWeekdayDate(rosterDate(g, n))) + '</b></div>';
      }
    }

    html += '<div class="list-head"><h2>ترتيب القبض</h2></div><div class="order-list">';
    g.members.forEach(function (m, idx) {
      const i = idx + 1;
      const isNow = cur === i;
      html += '<div class="order-row' + (isNow ? ' now' : '') + '">' +
          '<span class="order-no">' + i + '</span>' +
          '<span class="order-main"><b>' + esc(m.name) + '</b>' +
            '<span class="order-sub">' + esc(rosterDateLabel(g, rosterDate(g, i))) + ' · ' + esc(fmt(pot)) + '</span>' +
          '</span>' +
          (isNow ? '<span class="chip paid">دور دلوقتي</span>' : '') +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  function mgrMonthsHTML(g) {
    const n = rosterMonths(g);
    const i = Math.max(1, Math.min(n, mgrMonth));
    const exp = r2(g.amount * n);
    const col = monthCollected(g, i);
    const cnt = monthPaidCount(g, i);
    const pot = rosterPot(g);
    const collector = g.members[i - 1];

    let html = '<div class="mgr-month-nav">' +
        '<button type="button" class="icon-btn" id="mgrPrev" aria-label="' + esc(freqWord(g, 'def')) + ' اللي فات"' + (i <= 1 ? ' disabled' : '') + '>' +
          '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        '<span class="mgr-month-title">' + esc(rosterPeriod(g, i)) + ' من ' + n + ' · ' + esc(rosterDateLabel(g, rosterDate(g, i))) + '</span>' +
        '<button type="button" class="icon-btn" id="mgrNext" aria-label="' + esc(freqWord(g, 'def')) + ' الجاي"' + (i >= n ? ' disabled' : '') + '>' +
          '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>' +
      '</div>';

    html += '<div class="mgr-month-sum">' +
        '<div class="mgr-month-cell"><span>المتوقع</span><b>' + esc(fmt(exp)) + '</b></div>' +
        '<div class="mgr-month-cell"><span>المحصل</span><b class="accent">' + esc(fmt(col)) + '</b></div>' +
        '<div class="mgr-month-cell"><span>المتبقي</span><b>' + esc(fmt(Math.max(0, r2(exp - col)))) + '</b></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + (exp > 0 ? Math.round((col / exp) * 100) : 0) + '%"></i></div>' +
      '<p class="mgr-month-note">' + cnt + ' من ' + n + ' دفعوا · اللي بيقبض ' + esc(freqWord(g, 'def')) + ' ده: <b>' + esc(collector ? collector.name : '') + '</b> (' + esc(fmt(pot)) + ')</p>';

    if (cnt < n) {
      html += '<button type="button" class="btn soft wide" id="mgrAllPaid">علّم الكل مدفوع</button>';
    }

    html += '<div class="mgr-rows">';
    g.members.forEach(function (m) {
      const cell = cellOf(g, i, m.id);
      const paid = !!cell;
      html += '<div class="mgr-row' + (paid ? ' paid' : '') + '" data-row="' + esc(m.id) + '">' +
          '<div class="mgr-row-top">' +
            '<button type="button" class="tick' + (paid ? ' on' : '') + '" data-tick="' + esc(m.id) + '" role="checkbox" aria-checked="' + paid + '" aria-label="' + (paid ? 'إلغاء دفع ' : 'تسجيل دفع ') + esc(m.name) + '">' +
              '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>' +
            '</button>' +
            '<span class="mgr-row-name">' + esc(m.name) + '</span>' +
            '<span class="mgr-row-amt">' + esc(fmt(g.amount)) + '</span>' +
          '</div>' +
          phoneActionsHTML(m) +
          (paid ?
            '<div class="mgr-row-method">' +
              '<select data-method-for="' + esc(m.id) + '" aria-label="طريقة دفع ' + esc(m.name) + '">' +
                METHODS.map(function (x) { return '<option value="' + x.key + '"' + (cell.method === x.key ? ' selected' : '') + '>' + x.label + '</option>'; }).join('') +
              '</select>' +
              '<input type="text" class="mgr-row-note" data-note-for="' + esc(m.id) + '" maxlength="120" placeholder="ملاحظة (اختياري)" value="' + esc(cell.note || '') + '">' +
            '</div>'
            : '') +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  function mgrMembersHTML(g) {
    let html = '<div class="list-head"><h2>المشتركين</h2><span class="sum-label">' + rosterMonths(g) + ' مشترك</span></div><div class="mgr-rows">';
    g.members.forEach(function (m, idx) {
      const ms = memberStats(g, idx);
      const chip = ms.missed > 0
        ? '<span class="chip partial">متأخر ' + esc(rosterCountWord(g, ms.missed)) + '</span>'
        : '<span class="chip paid">منتظم</span>';
      html += '<div class="mgr-row">' +
          '<div class="mgr-row-top">' +
            '<span class="order-no">' + ms.order + '</span>' +
            '<span class="mgr-row-name">' + esc(m.name) + '</span>' +
            chip +
          '</div>' +
          '<div class="mgr-row-line"><span>دفع <b>' + esc(fmt(ms.paidTotal)) + '</b> من ' + esc(fmt(ms.expected)) + ' (' + ms.paidMonths + ' من ' + rosterMonths(g) + ' ' + esc(rosterUnits(g)) + ')</span></div>' +
          '<div class="mgr-row-line"><span>بيقبض: ' + esc(rosterDateLabel(g, ms.turnDate)) + '</span></div>' +
          phoneActionsHTML(m) +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  /* ---------- تقرير الجمعية: جدول زي إكسل + تصدير xlsx ---------- */

  function fmtShortISO(iso) {
    const p = parseISO(iso);
    return p ? p.d + '/' + p.m + '/' + p.y : '—';
  }

  // صف لكل مشترك: المطلوب / المدفوع / المتبقي / تاريخ آخر دفعة
  function memberReport(g) {
    const n = rosterMonths(g);
    const per = r2(g.amount);
    const rows = g.members.map(function (m, idx) {
      let paidPeriods = 0, last = '', missed = 0;
      for (let i = 1; i <= n; i++) {
        const cell = cellOf(g, i, m.id);
        if (cell) {
          paidPeriods++;
          if (cell.at && cell.at > last) last = cell.at;
        } else if (datePassed(rosterDate(g, i))) {
          missed++;
        }
      }
      const expected = r2(per * n);
      const paid = r2(per * paidPeriods);
      return {
        order: idx + 1,
        name: m.name,
        expected: expected,
        paid: paid,
        remaining: Math.max(0, r2(expected - paid)),
        periods: paidPeriods,
        missed: missed,
        last: last
      };
    });
    const total = { expected: 0, paid: 0, remaining: 0 };
    rows.forEach(function (r) {
      total.expected += r.expected;
      total.paid += r.paid;
      total.remaining += r.remaining;
    });
    total.expected = r2(total.expected);
    total.paid = r2(total.paid);
    total.remaining = r2(total.remaining);
    return { rows: rows, total: total, periods: n };
  }

  function mgrReportHTML(g) {
    const rep = memberReport(g);
    const n = rep.periods;
    let html = '<p class="xl-note">جدول كل مشترك في سطر: المطلوب والمدفوع والمتبقي، وتحته تاريخ آخر دفعة، والإجماليات في آخر الجدول.</p>';

    html += '<div class="xl-scroll"><table class="xl">' +
        '<thead><tr>' +
          '<th class="xl-name">المشترك</th>' +
          '<th class="xl-num">المطلوب</th>' +
          '<th class="xl-num">المدفوع</th>' +
          '<th class="xl-num">المتبقي</th>' +
        '</tr></thead><tbody>';

    rep.rows.forEach(function (r) {
      const done = r.expected > 0 && r.remaining <= 0;
      const last = r.last ? 'آخر دفعة ' + fmtShortISO(r.last) : 'لسه مفيش دفعات';
      html += '<tr>' +
          '<td class="xl-name">' +
            '<span class="xl-order">' + r.order + '</span>' +
            '<span class="xl-name-t">' + esc(r.name) + '</span>' +
            '<span class="xl-sub">' + esc(last) + '</span>' +
          '</td>' +
          '<td class="xl-num">' + esc(fmt(r.expected)) + '</td>' +
          '<td class="xl-num' + (r.paid > 0 ? ' accent' : '') + '">' + esc(fmt(r.paid)) + '</td>' +
          '<td class="xl-num' + (done ? '' : ' warn') + '">' + esc(fmt(r.remaining)) + '</td>' +
        '</tr>';
    });

    html += '</tbody><tfoot><tr>' +
        '<th class="xl-name">الإجمالي</th>' +
        '<td class="xl-num">' + esc(fmt(rep.total.expected)) + '</td>' +
        '<td class="xl-num">' + esc(fmt(rep.total.paid)) + '</td>' +
        '<td class="xl-num">' + esc(fmt(rep.total.remaining)) + '</td>' +
      '</tr></tfoot></table></div>';

    html += '<p class="xl-note" style="margin-top:10px">' + n + ' ' + esc(rosterUnits(g)) + ' × ' + esc(fmt(g.amount)) + ' = ' + esc(fmt(rep.total.expected)) + ' لكل مشترك.</p>';

    html += '<button type="button" class="btn primary wide" id="mgrXlsx" style="margin-top:6px">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10"/><path d="M8 10.5l4 4 4-4"/><path d="M5 19h14"/></svg>' +
        'تنزيل ملف إكسل' +
      '</button>';
    html += '<p class="xl-foot">بينزل ملف xlsx يفتح على إكسل أو جوجل شيتس، بالعربي ومن اليمين للشمال.</p>';
    return html;
  }

  function safeFileName(s) {
    return String(s == null ? '' : s).replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'jam3iya';
  }

  function exportRosterXLSX(g) {
    try {
      const bytes = xlsxBytes(g);
      downloadBlob('jam3iya-' + safeFileName(g.name) + '-' + todayISO() + '.xlsx', bytes,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      toast('الملف اتنزل');
    } catch (e) {
      alert('مش قادر أجهّز ملف الإكسل على الجهاز ده.');
    }
  }

  function downloadBlob(filename, bytes, mime) {
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  /* ---------- كتابة ملف xlsx من غير مكتبات ---------- */

  const XML_BAD = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

  function xmlEsc(s) {
    return String(s == null ? '' : s).replace(XML_BAD, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const XLSX_STYLES =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.##"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>' +
    '<fonts count="4">' +
    '<font><sz val="11"/><color rgb="FF12211D"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF12211D"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="14"/><color rgb="FF0A5F4F"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="4">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF0E7C66"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE6F2EF"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left style="thin"><color rgb="FFD8E2DF"/></left><right style="thin"><color rgb="FFD8E2DF"/></right>' +
    '<top style="thin"><color rgb="FFD8E2DF"/></top><bottom style="thin"><color rgb="FFD8E2DF"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="10">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '<xf numFmtId="164" fontId="1" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  const XLSX_CONTENT_TYPES =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>';

  const XLSX_ROOT_RELS =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const XLSX_WORKBOOK_RELS =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  function xlsxSheetName(g) {
    const n = String(g.name || '').replace(/[\\\/\?\*\[\]:]/g, ' ').trim().slice(0, 28);
    return n || 'التقرير';
  }

  function xlsxWorkbook(g) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="' + xmlEsc(xlsxSheetName(g)) + '" sheetId="1" r:id="rId1"/></sheets>' +
      '</workbook>';
  }

  function xlCell(ref, style, text) {
    return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(text) + '</t></is></c>';
  }
  function xlMoney(ref, style, val) {
    return '<c r="' + ref + '" s="' + style + '"><v>' + r2(val) + '</v></c>';
  }
  function xlDate(ref, style, iso) {
    const p = parseISO(iso);
    if (!p) return xlCell(ref, style, '—');
    const serial = Math.round((Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(1899, 11, 30)) / 86400000);
    return '<c r="' + ref + '" s="' + style + '"><v>' + serial + '</v></c>';
  }

  function xlsxSheet(g) {
    const rep = memberReport(g);
    const rows = [];
    rows.push('<row r="1" ht="26" customHeight="1">' + xlCell('A1', 1, 'تقرير «' + g.name + '»') + '</row>');
    rows.push('<row r="2">' + xlCell('A2', 2,
      'القسط: ' + fmt(g.amount) +
      ' · عدد المشتركين: ' + rep.periods +
      ' · إجمالي الجمعية: ' + fmt(rep.total.expected)) + '</row>');
    rows.push('<row r="3">' + xlCell('A3', 2,
      'المحصل: ' + fmt(rep.total.paid) +
      ' · المتبقي: ' + fmt(rep.total.remaining) +
      ' · اتعمل في ' + fmtWeekdayDate(todayISO())) + '</row>');

    const head = ['م', 'المشترك', 'المطلوب', 'المدفوع', 'المتبقي', 'آخر دفعة'];
    const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
    rows.push('<row r="5" ht="22" customHeight="1">' + head.map(function (h, i) {
      return xlCell(cols[i] + '5', 3, h);
    }).join('') + '</row>');

    let r = 6;
    rep.rows.forEach(function (x) {
      rows.push('<row r="' + r + '">' +
        '<c r="A' + r + '" s="9"><v>' + x.order + '</v></c>' +
        xlCell('B' + r, 4, x.name) +
        xlMoney('C' + r, 5, x.expected) +
        xlMoney('D' + r, 5, x.paid) +
        xlMoney('E' + r, 5, x.remaining) +
        xlDate('F' + r, 6, x.last) +
        '</row>');
      r++;
    });

    rows.push('<row r="' + r + '">' +
      xlCell('A' + r, 7, '') +
      xlCell('B' + r, 7, 'الإجمالي') +
      xlMoney('C' + r, 8, rep.total.expected) +
      xlMoney('D' + r, 8, rep.total.paid) +
      xlMoney('E' + r, 8, rep.total.remaining) +
      xlCell('F' + r, 7, '') +
      '</row>');

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<dimension ref="A1:F' + r + '"/>' +
      '<sheetViews><sheetView rightToLeft="1" tabSelected="1" workbookViewId="0">' +
      '<pane ySplit="5" topLeftCell="A6" activePane="bottomLeft" state="frozen"/>' +
      '</sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="18"/>' +
      '<cols><col min="1" max="1" width="4.5" customWidth="1"/>' +
      '<col min="2" max="2" width="24" customWidth="1"/>' +
      '<col min="3" max="5" width="12.5" customWidth="1"/>' +
      '<col min="6" max="6" width="12" customWidth="1"/></cols>' +
      '<sheetData>' + rows.join('') + '</sheetData>' +
      (r > 6 ? '<autoFilter ref="A5:F' + (r - 1) + '"/>' : '') +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>' +
      '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="1"/>' +
      '</worksheet>';
  }

  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  // zip من غير ضغط (store) — كافي لملف إكسل صغير
  function zipStore(files) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;

    files.forEach(function (f) {
      const name = enc.encode(f.name);
      const crc = crc32(f.data);

      const local = new Uint8Array(30 + name.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x0021, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, f.data.length, true);
      lv.setUint32(22, f.data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      local.set(name, 30);
      parts.push(local, f.data);

      const cd = new Uint8Array(46 + name.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x0021, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, f.data.length, true);
      cv.setUint32(24, f.data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(name, 46);
      central.push(cd);

      offset += local.length + f.data.length;
    });

    const cdSize = central.reduce(function (a, c) { return a + c.length; }, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const all = parts.concat(central, [end]);
    const total = all.reduce(function (a, c) { return a + c.length; }, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    all.forEach(function (c) { out.set(c, pos); pos += c.length; });
    return out;
  }

  function xlsxBytes(g) {
    const enc = new TextEncoder();
    return zipStore([
      { name: '[Content_Types].xml', data: enc.encode(XLSX_CONTENT_TYPES) },
      { name: '_rels/.rels', data: enc.encode(XLSX_ROOT_RELS) },
      { name: 'xl/workbook.xml', data: enc.encode(xlsxWorkbook(g)) },
      { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(XLSX_WORKBOOK_RELS) },
      { name: 'xl/styles.xml', data: enc.encode(XLSX_STYLES) },
      { name: 'xl/worksheets/sheet1.xml', data: enc.encode(xlsxSheet(g)) }
    ]);
  }

  function phoneActionsHTML(m) {
    if (!m.phone) return '<div class="mgr-phone"><span class="mgr-phone-none">مفيش رقم</span></div>';
    const tel = telHref(m.phone);
    return '<div class="mgr-phone">' +
        '<span class="mgr-phone-num" dir="ltr">' + esc(m.phone) + '</span>' +
        (tel ? '<a class="phone-btn" href="' + esc(tel) + '">اتصال</a>' : '') +
        '<button type="button" class="phone-btn copy" data-copy="' + esc(m.phone) + '">نسخ</button>' +
      '</div>';
  }

  function copyText(text) {
    const done = function () { toast('اتنسخ الرقم'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { alert((label || 'الرقم') + ': ' + text); }
    document.body.removeChild(ta);
  }

  /* ---------- the manager sheet ---------- */

  /* ---------- the manager sheet: members / total / installment ---------- */

  // three linked fields; the two the manager touched last drive the third
  let mgrDeleteAsk = false;
  let mDeleteArm = 0;
  const CALC_IDS = { count: '#mCount', total: '#mTotal', amount: '#mAmount' };
  const CALC_FIELDS = ['count', 'total', 'amount'];
  let mgrCalcOrder = ['total', 'amount'];

  function calcNum(sel) {
    const el = $(sel);
    const raw = el ? String(el.value).trim() : '';
    if (!raw) return null;
    const n = Number(raw);
    return isFinite(n) ? n : null;
  }

  function calcSet(sel, val) {
    const el = $(sel);
    if (el) el.value = String(val);
  }

  function mgrCalcDerive() {
    if (!draftMgr) return;
    const count = calcNum(CALC_IDS.count);
    const total = calcNum(CALC_IDS.total);
    const amount = calcNum(CALC_IDS.amount);
    const derived = CALC_FIELDS.filter(function (f) { return mgrCalcOrder.indexOf(f) === -1; })[0];
    let note = 'المبلغ النهائي ÷ القسط = عدد الأفراد. غيّر أي اتنين والتالتة بتتحسب لوحدها.';

    if (derived === 'total' && count >= 1 && amount > 0) {
      const t = r2(count * amount);
      if (total !== t) calcSet(CALC_IDS.total, t);
      note = fmt(count) + ' فرد × ' + fmt(amount) + ' = ' + fmt(t) + ' · ده المبلغ اللي بيقبضه كل مشترك.';
    } else if (derived === 'amount' && count >= 1 && total > 0) {
      const a = r2(total / count);
      if (amount !== a) calcSet(CALC_IDS.amount, a);
      note = fmt(total) + ' ÷ ' + fmt(count) + ' فرد = ' + fmt(a) + ' · ده القسط.';
    } else if (derived === 'count' && amount > 0 && total > 0) {
      const exact = total / amount;
      const lo = Math.floor(exact + 1e-9);
      const hi = Math.ceil(exact - 1e-9);
      if (lo === hi) {
        const c = Math.min(MAX_MONTHS, Math.max(1, lo));
        if (count !== c) calcSet(CALC_IDS.count, c);
        note = fmt(total) + ' ÷ ' + fmt(amount) + ' = ' + fmt(c) + ' فرد.';
      } else {
        // the division does not come out whole: say so and pick the closer one
        const pick = Math.abs(total - lo * amount) <= Math.abs(hi * amount - total) ? lo : hi;
        const c = Math.min(MAX_MONTHS, Math.max(1, pick));
        if (count !== c) calcSet(CALC_IDS.count, c);
        note = fmt(total) + ' ÷ ' + fmt(amount) + ' = ' + fmt(exact) +
          ' · يعني ' + lo + ' مشترك (' + fmt(r2(lo * amount)) + ') أو ' + hi + ' (' + fmt(r2(hi * amount)) + ')، أقربهم ' + c + '.';
      }
    }

    const el = $('#mCalcNote');
    if (el) el.textContent = note;
  }

  // the member list follows the number of members, in payout order
  function mgrCalcSyncRows() {
    if (!draftMgr) return;
    const n = calcNum(CALC_IDS.count);
    if (n === null || n < 2) return;
    const target = Math.min(MAX_MONTHS, Math.floor(n));
    if (draftMgr.members.length === target) return;
    if ($('#mMembers').querySelectorAll('.mm-row').length) captureMgrMembers();
    // captureMgrMembers swaps in a fresh array, so read the list after it
    const list = draftMgr.members;
    let dropped = 0;
    while (list.length > target) {
      const m = list.pop();
      if (m && m.name && m.name.trim()) dropped++;
    }
    while (list.length < target) list.push({ id: uid(), name: '', phone: '' });
    renderMgrMembersEditor();
    if (dropped) toast('اتشال ' + dropped + ' من آخر القايمة، العدد بقى ' + target);
  }

  function mgrCalcTouch(field) {
    mgrCalcOrder = mgrCalcOrder.filter(function (x) { return x !== field; });
    mgrCalcOrder.push(field);
    while (mgrCalcOrder.length > 2) mgrCalcOrder.shift();
    mgrCalcDerive();
    mgrCalcSyncRows();
  }

  // adding or removing a member row counts as touching the number of members
  function mgrCalcCountTouched() {
    mgrCalcOrder = mgrCalcOrder.filter(function (x) { return x !== 'count'; });
    mgrCalcOrder.push('count');
    while (mgrCalcOrder.length > 2) mgrCalcOrder.shift();
    mgrCalcDerive();
  }

  function openMgrSheet(id) {
    const g = id ? getRoster(id) : null;
    draftMgr = {
      id: g ? g.id : '',
      name: g ? g.name : '',
      amount: g ? g.amount : '',
      start: g ? g.start : todayISO(),
      color: g ? g.color : PALETTE[state.roster.length % PALETTE.length],
      freq: g ? rosterFreq(g) : 'month',
      note: g ? g.note : '',
      members: g ? g.members.map(function (m) { return { id: m.id, name: m.name, phone: m.phone }; })
                 : [{ id: uid(), name: '', phone: '' }, { id: uid(), name: '', phone: '' }]
    };
    $('#mgrSheetTitle').textContent = g ? 'تعديل الجمعية' : 'جمعية جديدة (مدير)';
    $('#mName').value = draftMgr.name;
    $('#mAmount').value = draftMgr.amount === 0 ? '' : (draftMgr.amount || '');
    $('#mTotal').value = (draftMgr.amount > 0 && draftMgr.members.length)
      ? r2(draftMgr.amount * draftMgr.members.length) : '';
    $('#mStart').value = draftMgr.start;
    $('#mNote').value = draftMgr.note;
    mgrCalcOrder = ['total', 'amount'];
    $('#mDeleteBtn').hidden = !g;
    $('#mgrError').hidden = true;
    buildMgrColors();
    renderMgrMembersEditor();
    mgrCalcDerive();
    refreshFreqUI();
    $('#mgrSheetBackdrop').hidden = false;
    $('#mgrSheet').hidden = false;
    requestAnimationFrame(function () {
      $('#mgrSheetBackdrop').classList.add('show');
      $('#mgrSheet').classList.add('show');
      $('#mgrSheet').scrollTop = 0;
    });
  }

  function closeMgrSheet() {
    $('#mgrSheet').classList.remove('show');
    $('#mgrSheetBackdrop').classList.remove('show');
    setTimeout(function () {
      $('#mgrSheet').hidden = true;
      $('#mgrSheetBackdrop').hidden = true;
    }, 220);
    draftMgr = null;
  }

  function buildMgrColors() {
    const box = $('#mColors');
    box.innerHTML = '';
    PALETTE.forEach(function (c) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (draftMgr && draftMgr.color === c ? ' on' : '');
      b.style.background = c;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', draftMgr && draftMgr.color === c ? 'true' : 'false');
      b.setAttribute('aria-label', 'لون ' + c);
      b.addEventListener('click', function () {
        if (draftMgr) draftMgr.color = c;
        buildMgrColors();
      });
      box.appendChild(b);
    });
  }

  function captureMgrMembers() {
    if (!draftMgr) return;
    const rows = $('#mMembers').querySelectorAll('.mm-row');
    const out = [];
    Array.prototype.forEach.call(rows, function (r) {
      out.push({
        id: r.getAttribute('data-mid'),
        name: $('.mm-name', r).value,
        phone: $('.mm-phone', r).value
      });
    });
    draftMgr.members = out;
  }

  function renderMgrMembersEditor() {
    const box = $('#mMembers');
    const list = draftMgr ? draftMgr.members : [];
    const hasStart = !!(draftMgr && isISO(draftMgr.start));
    box.innerHTML = list.map(function (m, idx) {
      const due = hasStart ? rosterDate(draftMgr, idx + 1) : '';
      return '<div class="mm-row" data-mid="' + esc(m.id) + '">' +
          '<span class="mm-no">' + (idx + 1) + '</span>' +
          '<div class="mm-fields">' +
            '<input class="mm-name" type="text" maxlength="40" placeholder="' + esc('مشترك ' + (idx + 1)) + '" value="' + esc(m.name) + '" aria-label="اسم المشترك ' + (idx + 1) + '">' +
            '<input class="mm-phone" type="tel" inputmode="tel" maxlength="25" placeholder="رقم الموبايل" value="' + esc(m.phone) + '" aria-label="رقم المشترك ' + (idx + 1) + '">' +
            (due ? '<span class="mm-date">بيقبض ' + esc(rosterDateLabel(draftMgr, due)) + '</span>' : '') +
          '</div>' +
          '<div class="mm-tools">' +
            '<button type="button" class="mm-btn" data-mup="' + idx + '" aria-label="فوق"' + (idx === 0 ? ' disabled' : '') + '>▲</button>' +
            '<button type="button" class="mm-btn" data-mdown="' + idx + '" aria-label="تحت"' + (idx === list.length - 1 ? ' disabled' : '') + '>▼</button>' +
            '<button type="button" class="mm-btn del" data-mdel="' + idx + '" aria-label="مسح">✕</button>' +
          '</div>' +
        '</div>';
    }).join('');
    $('#mCount2').textContent = list.length + ' مشترك · ' + list.length + ' ' + rosterUnits(draftMgr);
    if ($('#mCount') && String($('#mCount').value) !== String(list.length)) $('#mCount').value = list.length;
    refreshFreqUI();
  }

  function refreshFreqUI() {
    const f = draftMgr ? rosterFreq(draftMgr) : 'month';
    Array.prototype.forEach.call(document.querySelectorAll('#mFreq button'), function (b) {
      const on = b.getAttribute('data-freq') === f;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    const note = $('#mFreqNote');
    if (!note) return;
    if (!draftMgr) { note.textContent = ''; return; }
    if (!isISO(draftMgr.start)) {
      note.textContent = 'اختار تاريخ أول قسط عشان تواريخ السداد تتوزّع على المشتركين.';
      return;
    }
    const n = Math.max(2, Math.floor(calcNum(CALC_IDS.count) || draftMgr.members.length || 0));
    note.textContent = n + ' ' + rosterUnits(draftMgr) + ' · ' + freqWord(draftMgr, 'every') + '، من ' +
      fmtWeekdayDate(rosterDate(draftMgr, 1)) + ' لـ ' + fmtWeekdayDate(rosterDate(draftMgr, n)) + '.';
  }

  function mgrMemberMove(from, to) {
    captureMgrMembers();
    const list = draftMgr.members;
    if (to < 0 || to >= list.length) return;
    const item = list.splice(from, 1)[0];
    list.splice(to, 0, item);
    renderMgrMembersEditor();
  }

  function submitMgrForm() {
    captureMgrMembers();
    mgrCalcDerive();
    const name = $('#mName').value.trim();
    const amount = Number($('#mAmount').value);
    const start = $('#mStart').value;
    const wantCount = Math.floor(Number($('#mCount').value) || 0);
    const target = Math.max(2, wantCount || draftMgr.members.length);
    const rows = draftMgr.members.slice(0, target);
    while (rows.length < target) rows.push({ id: uid(), name: '', phone: '' });
    // a member left without a name is saved under a temporary one, never dropped
    let tempNames = 0;
    const members = rows.map(function (m, idx) {
      const clean = { id: m.id, name: String(m.name || '').trim(), phone: String(m.phone || '').trim() };
      if (!clean.name) { clean.name = 'مشترك ' + (idx + 1); tempNames++; }
      return clean;
    });
    const err = function (msg) {
      const el = $('#mgrError');
      el.textContent = msg;
      el.hidden = false;
      $('#mgrSheet').scrollTop = $('#mgrSheet').scrollHeight;
    };
    if (!name) return err('اكتب اسم الجمعية.');
    if (!(amount > 0)) return err('اكتب القسط، أو المبلغ النهائي وعدد الأفراد.');
    if (!isISO(start)) return err('اختار تاريخ أول قسط.');
    if (members.length < 2) return err('لازم مشتركين على الأقل اتنين.');

    const payload = normalizeRoster({
      id: draftMgr.id || undefined,
      name: name,
      amount: amount,
      start: start,
      freq: draftMgr.freq,
      color: draftMgr.color,
      note: $('#mNote').value,
      members: members,
      paid: draftMgr.id ? (getRoster(draftMgr.id) || {}).paid : {},
      createdAt: draftMgr.id ? (getRoster(draftMgr.id) || {}).createdAt : Date.now()
    });

    const idx = draftMgr.id ? state.roster.findIndex(function (x) { return x.id === draftMgr.id; }) : -1;
    if (idx >= 0) state.roster[idx] = payload;
    else state.roster.push(payload);
    saveNow();
    const id = payload.id;
    closeMgrSheet();
    mgrTab = 'turn';
    mgrMonth = Math.max(1, currentTurnIndex(payload) || 1);
    if (location.hash === '#/m/' + id) render();
    else location.hash = '#/m/' + id;
    toast((idx >= 0 ? 'اتحفظت التعديلات' : 'اتعملت الجمعية') + (tempNames ? ' · ' + tempNames + ' اسم مؤقت تقدر تغيّره' : ''));
  }

  // deletion always goes through a second, explicit tap; no native dialog
  function removeRoster(g) {
    if (!g) return false;
    state.roster = state.roster.filter(function (x) { return x.id !== g.id; });
    saveNow();
    mgrDeleteAsk = false;
    if (draftMgr) closeMgrSheet();
    location.hash = '#/';
    render();
    toast('اتشالت جمعية «' + g.name + '»');
    return true;
  }

  function deleteMgr() {
    if (!draftMgr || !draftMgr.id) return;
    removeRoster(getRoster(draftMgr.id));
  }

  /* ---------- manager CSV ---------- */

  function rosterCSVRows(g) {
    const rows = [[freqWord(g, 'def'), 'التاريخ', 'المشترك', 'الموبايل', 'الحالة', 'طريقة الدفع', 'ملاحظة']];
    const n = rosterMonths(g);
    for (let i = 1; i <= n; i++) {
      const date = rosterDate(g, i);
      g.members.forEach(function (m) {
        const cell = cellOf(g, i, m.id);
        rows.push([
          i,
          date,
          m.name,
          m.phone || '',
          cell ? 'مدفوع' : (datePassed(date) ? 'متأخر' : 'لسه'),
          cell ? methodLabel(cell.method) : '',
          cell ? (cell.note || '') : ''
        ]);
      });
    }
    return rows;
  }

  function exportRosterCSV(g, prefix) {
    const rows = rosterCSVRows(g);
    const csv = '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    download((prefix || 'jam3iya') + '-' + todayISO() + '.csv', csv, 'text/csv');
  }

  function exportRosterCSVAll() {
    if (!state.roster.length) { alert('مفيش جمعيات تتصدّر.'); return; }
    const rows = [['الجمعية', 'الشهر', 'التاريخ', 'المشترك', 'الموبايل', 'الحالة', 'طريقة الدفع', 'ملاحظة']];
    state.roster.forEach(function (g) {
      rosterCSVRows(g).slice(1).forEach(function (r) { rows.push([g.name].concat(r)); });
    });
    const csv = '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    download('jam3iya-manager-' + todayISO() + '.csv', csv, 'text/csv');
  }


  /* ---------- role UI in settings ---------- */

  function refreshRoleUI() {
    const r = roleNow();
    const el = $('#roleState');
    if (el) el.textContent = r === 'manager' ? 'مدير الجمعية' : 'مشترك';
    Array.prototype.forEach.call(document.querySelectorAll('#roleSeg button'), function (b) {
      const on = b.getAttribute('data-role') === (r || 'member');
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  /* ---------- manager detail events ---------- */

  function onMgrBodyClick(e) {
    const g = getRoster(currentId);
    if (!g) return;
    const tab = e.target.closest('[data-mtab]');
    if (tab) { mgrTab = tab.getAttribute('data-mtab'); renderMgrDetail(g); return; }
    const tick = e.target.closest('[data-tick]');
    if (tick) {
      const mid = tick.getAttribute('data-tick');
      const on = !cellOf(g, mgrMonth, mid);
      setCell(g, mgrMonth, mid, on);
      saveNow();
      const m = g.members.filter(function (x) { return x.id === mid; })[0];
      renderMgrDetail(g);
      if (on && m) toast('اتسجل دفع ' + m.name);
      return;
    }
    const cp = e.target.closest('[data-copy]');
    if (cp) { copyText(cp.getAttribute('data-copy')); return; }
    if (e.target.closest('#mgrPrev')) {
      if (mgrMonth > 1) { mgrMonth--; renderMgrDetail(g); }
      return;
    }
    if (e.target.closest('#mgrNext')) {
      if (mgrMonth < rosterMonths(g)) { mgrMonth++; renderMgrDetail(g); }
      return;
    }
    if (e.target.closest('#mgrAllPaid')) {
      g.members.forEach(function (m) { setCell(g, mgrMonth, m.id, true); });
      saveNow();
      renderMgrDetail(g);
      toast('اتعلم الكل مدفوع');
      return;
    }
    if (e.target.closest('#mgrEditFromBody')) { mgrDeleteAsk = false; openMgrSheet(g.id); return; }
    if (e.target.closest('#mgrCsvOne')) { exportRosterCSV(g, 'jam3iya-manager'); return; }
    if (e.target.closest('#mgrXlsx')) { exportRosterXLSX(g); return; }
    if (e.target.closest('#mgrDeleteFromBody')) {
      mgrDeleteAsk = true;
      renderMgrDetail(g);
      const box = $('#mgrDeleteConfirm');
      if (box && box.scrollIntoView) box.scrollIntoView({ block: 'center' });
      return;
    }
    if (e.target.closest('#mgrDeleteNo')) { mgrDeleteAsk = false; renderMgrDetail(g); return; }
    if (e.target.closest('#mgrDeleteYes')) { removeRoster(g); return; }
  }

  function onMgrBodyChange(e) {
    const sel = e.target;
    if (!sel || sel.tagName !== 'SELECT' || !sel.hasAttribute('data-method-for')) return;
    const g = getRoster(currentId);
    if (!g) return;
    const cell = cellOf(g, mgrMonth, sel.getAttribute('data-method-for'));
    if (!cell) return;
    cell.method = METHOD_LABEL[sel.value] ? sel.value : 'cash';
    saveNow();
  }

  function onMgrBodyInput(e) {
    const el = e.target;
    if (!el || typeof el.hasAttribute !== 'function' || !el.hasAttribute('data-note-for')) return;
    const g = getRoster(currentId);
    if (!g) return;
    const cell = cellOf(g, mgrMonth, el.getAttribute('data-note-for'));
    if (!cell) return;
    cell.note = String(el.value || '').slice(0, 120);
    saveSoon();
  }

  /* ---------- manager wiring ---------- */

  function wireManager() {
    Array.prototype.forEach.call(document.querySelectorAll('#viewRole [data-role]'), function (b) {
      b.addEventListener('click', function () { setRole(b.getAttribute('data-role')); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#roleSeg button'), function (b) {
      b.addEventListener('click', function () {
        const r = b.getAttribute('data-role');
        if (r === roleNow()) return;
        setRole(r);
        closeSettings();
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#themeSeg button'), function (b) {
      b.addEventListener('click', function () { setThemeMode(b.getAttribute('data-theme')); });
    });
    refreshThemeUI();

    $('#mgrAddBtn').addEventListener('click', function () { openMgrSheet(null); });
    $('#mgrSettingsBtn').addEventListener('click', openSettings);
    $('#mgrBack').addEventListener('click', function () {
      if (history.length > 1) history.back();
      else location.hash = '#/';
    });
    $('#mgrEdit').addEventListener('click', function () { openMgrSheet(currentId); });

    $('#mgrCancelBtn').addEventListener('click', closeMgrSheet);
    $('#mgrSheetBackdrop').addEventListener('click', closeMgrSheet);
    $('#mgrForm').addEventListener('submit', function (e) { e.preventDefault(); submitMgrForm(); });
    $('#mDeleteBtn').addEventListener('click', function () {
      if (!draftMgr || !draftMgr.id) return;
      if (Date.now() - mDeleteArm > 5000) {
        mDeleteArm = Date.now();
        this.textContent = 'متأكد؟ اضغط تاني للحذف';
        const btn = this;
        setTimeout(function () {
          if (Date.now() - mDeleteArm >= 4900) { mDeleteArm = 0; btn.textContent = 'حذف'; }
        }, 5000);
        return;
      }
      mDeleteArm = 0;
      deleteMgr();
    });
    $('#mAddMember').addEventListener('click', function () {
      captureMgrMembers();
      draftMgr.members.push({ id: uid(), name: '', phone: '' });
      renderMgrMembersEditor();
      mgrCalcCountTouched();
      const names = $('#mMembers').querySelectorAll('.mm-name');
      if (names.length) names[names.length - 1].focus();
    });
    Array.prototype.forEach.call(document.querySelectorAll('#mFreq button'), function (b) {
      b.addEventListener('click', function () {
        if (!draftMgr) return;
        draftMgr.freq = b.getAttribute('data-freq');
        renderMgrMembersEditor();
        refreshFreqUI();
      });
    });
    $('#mStart').addEventListener('change', function () {
      if (!draftMgr) return;
      draftMgr.start = $('#mStart').value;
      renderMgrMembersEditor();
      refreshFreqUI();
    });
    [CALC_IDS.count, CALC_IDS.total, CALC_IDS.amount].forEach(function (sel) {
      $(sel).addEventListener('input', function () {
        const field = sel === CALC_IDS.count ? 'count' : (sel === CALC_IDS.total ? 'total' : 'amount');
        mgrCalcTouch(field);
      });
    });
    $('#mMembers').addEventListener('click', function (e) {
      const up = e.target.closest('[data-mup]');
      const down = e.target.closest('[data-mdown]');
      const del = e.target.closest('[data-mdel]');
      if (up) { mgrMemberMove(Number(up.getAttribute('data-mup')), Number(up.getAttribute('data-mup')) - 1); return; }
      if (down) { mgrMemberMove(Number(down.getAttribute('data-mdown')), Number(down.getAttribute('data-mdown')) + 1); return; }
      if (del) {
        captureMgrMembers();
        draftMgr.members.splice(Number(del.getAttribute('data-mdel')), 1);
        if (!draftMgr.members.length) draftMgr.members.push({ id: uid(), name: '', phone: '' });
        renderMgrMembersEditor();
        mgrCalcCountTouched();
      }
    });

    $('#mgrBody').addEventListener('click', onMgrBodyClick);
    $('#mgrBody').addEventListener('change', onMgrBodyChange);
    $('#mgrBody').addEventListener('input', onMgrBodyInput);

    $('#mgrExportJson').addEventListener('click', exportJSON);
    $('#mgrExportCsv').addEventListener('click', exportRosterCSVAll);
    $('#mgrImportBtn').addEventListener('click', function () { $('#mgrImportFile').click(); });
    $('#mgrImportFile').addEventListener('change', function (e) {
      const f = e.target.files && e.target.files[0];
      if (f) importJSON(f);
      e.target.value = '';
    });
  }

  /* ================= wiring ================= */

  function init() {
    load();
    wireManager();

    $('#addBtn').addEventListener('click', function () { openSheet(null); });
    $('#detailBack').addEventListener('click', function () {
      if (history.length > 1) history.back();
      else location.hash = '#/';
    });
    $('#detailEdit').addEventListener('click', function () { openSheet(currentId); });

    $('#cancelBtn').addEventListener('click', closeSheet);
    $('#sheetBackdrop').addEventListener('click', closeSheet);
    $('#deleteBtn').addEventListener('click', deleteCurrent);
    $('#form').addEventListener('submit', submitForm);
    $('#fMonths').addEventListener('input', refreshPayoutSelect);
    $('#fStart').addEventListener('change', refreshPayoutSelect);

    $('#exportJson').addEventListener('click', exportJSON);
    $('#exportCsvAll').addEventListener('click', function () {
      if (!state.groups.length) { alert('مفيش جمعيات تتصدّر.'); return; }
      exportCSV(state.groups, 'jam3iya-all');
    });
    $('#importBtn').addEventListener('click', function () { $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) {
      const f = e.target.files && e.target.files[0];
      if (f) importJSON(f);
      e.target.value = '';
    });

    window.addEventListener('hashchange', render);
    window.addEventListener('beforeunload', function () {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; saveNow(); }
    });

    /* installment mode */
    Array.prototype.forEach.call(document.querySelectorAll('#fMode button'), function (b) {
      b.addEventListener('click', function () {
        if (draftMode === 'custom') captureYears();
        draftMode = b.getAttribute('data-mode');
        if (draftMode === 'custom') {
          const base = Number($('#fAmount').value) || 0;
          const nYears = Math.min(MAX_YEARS, Math.ceil(monthsFromForm() / MONTHS_PER_YEAR));
          for (let y = 1; y <= nYears; y++) {
            if (!(draftYears[String(y)] > 0)) draftYears[String(y)] = base;
          }
        }
        renderModeUI();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#fVisual button'), function (b) {
      b.addEventListener('click', function () {
        draftVisual = b.getAttribute('data-visual');
        renderVisualUI();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#fIncType button'), function (b) {
      b.addEventListener('click', function () {
        draftInc = { type: b.getAttribute('data-inc'), value: Number($('#fIncValue').value) || 0 };
        renderModeUI();
      });
    });
    $('#fIncValue').addEventListener('input', function () {
      draftInc = { type: draftInc.type, value: Number($('#fIncValue').value) || 0 };
      renderPreview();
    });
    $('#fAmount').addEventListener('input', renderPreview);
    $('#fMonths').addEventListener('input', function () {
      if (draftMode === 'custom') renderYearInputs();
      renderPreview();
    });
    $('#fYearInputs').addEventListener('input', renderPreview);

    /* reminders */
    let daysHtml = '';
    for (let d = 1; d <= 28; d++) daysHtml += '<option value="' + d + '">' + d + '</option>';
    $('#fRemindDay').innerHTML = daysHtml;
    $('#remindToggle').addEventListener('click', function () {
      draftRemind = !draftRemind;
      renderRemindUI();
      if (draftRemind) askNotifyPermission();
    });

    /* calendar */
    $('#calBtn').addEventListener('click', function () { location.hash = '#/cal'; });
    $('#calBack').addEventListener('click', function () {
      if (history.length > 1) history.back();
      else location.hash = '#/';
    });
    $('#calPrev').addEventListener('click', function () {
      calM--;
      if (calM < 1) { calM = 12; calY--; }
      calSel = '';
      renderCalendar();
    });
    $('#calNext').addEventListener('click', function () {
      calM++;
      if (calM > 12) { calM = 1; calY++; }
      calSel = '';
      renderCalendar();
    });
    $('#calToday').addEventListener('click', function () {
      const n = new Date();
      calY = n.getFullYear();
      calM = n.getMonth() + 1;
      calSel = todayISO();
      renderCalendar();
    });

    /* settings + lock */
    $('#settingsBtn').addEventListener('click', openSettings);
    $('#settingsClose').addEventListener('click', closeSettings);
    $('#settingsBackdrop').addEventListener('click', closeSettings);
    $('#lockToggle').addEventListener('click', onLockToggle);
    $('#changeLock').addEventListener('click', changeLockFlow);
    Array.prototype.forEach.call(document.querySelectorAll('#typeChooser .type-choice'), function (b) {
      b.addEventListener('click', function () { if (typeResolve) typeResolve(b.getAttribute('data-type')); });
    });
    $('#typeCancel').addEventListener('click', function () { if (typeResolve) typeResolve(null); });
    $('#fGrace').addEventListener('change', function () {
      const rec = readLock();
      if (!rec) return;
      rec.grace = currentGrace();
      writeLock(rec);
      toast('تمام. هيقفل بعد ' + (rec.grace === 0 ? 'ما تسيب التطبيق' : rec.grace + ' دقيقة') + '.');
    });

    $('#keypad').addEventListener('click', function (e) {
      const btn = e.target.closest('button[data-k]');
      if (btn) pinPress(btn.getAttribute('data-k'));
    });

    const patSvg = $('#patSvg');
    patSvg.addEventListener('pointerdown', function (e) {
      if (!lockState.active || lockState.type !== 'pattern' || lockState.busy) return;
      e.preventDefault();
      lockState.drawing = true;
      lockState.seq = [];
      if (patSvg.setPointerCapture) { try { patSvg.setPointerCapture(e.pointerId); } catch (err) {} }
      patternAdd(hitDot(svgPoint(patSvg, e)));
    });
    patSvg.addEventListener('pointermove', function (e) {
      if (!lockState.drawing) return;
      e.preventDefault();
      patternAdd(hitDot(svgPoint(patSvg, e)));
    });
    patSvg.addEventListener('pointerup', function (e) {
      if (!lockState.drawing) return;
      e.preventDefault();
      patternFinish();
    });
    patSvg.addEventListener('pointercancel', function () {
      if (!lockState.drawing) return;
      lockState.drawing = false;
      lockState.seq = [];
      drawPattern();
    });

    $('#forgotBtn').addEventListener('click', function () {
      $('#lockCard').hidden = true;
      $('#forgotPanel').hidden = false;
    });
    $('#forgotBack').addEventListener('click', function () {
      $('#forgotPanel').hidden = true;
      $('#lockCard').hidden = false;
    });
    $('#resetLock').addEventListener('click', resetLockFromForgot);
    $('#wipeAll').addEventListener('click', wipeAllData);
    $('#shareApp').addEventListener('click', shareApp);
    $('#copyAppLink').addEventListener('click', copyAppLink);
    $('#lockCancel').addEventListener('click', function () {
      if (lockState.onCancel) {
        const cb = lockState.onCancel;
        cb();
      } else {
        closeLockUI();
      }
    });

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', function () { hiddenAt = Date.now(); });
    window.addEventListener('focus', function () {
      if (hiddenAt && readLock() && !lockState.active && Date.now() - hiddenAt >= graceMs()) lockNow();
      hiddenAt = 0;
      lastActive = Date.now();
    });

    document.addEventListener('keydown', function (e) {
      if (lockState.active) {
        if (/^[0-9]$/.test(e.key)) { pinPress(e.key); return; }
        if (e.key === 'Backspace') { pinPress('back'); return; }
        if (e.key === 'Escape' && !$('#lockCancel').hidden) {
          if (lockState.onCancel) lockState.onCancel();
          return;
        }
      }
      if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
      if (e.key === 'Escape' && !$('#settingsSheet').hidden) closeSettings();
    });

    if (!startUnlock()) {
      render();
      setTimeout(notifyDue, 1200);
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
