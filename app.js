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
  function toDate(iso) {
    const p = parseISO(iso);
    return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)) : null;
  }
  function fmtMonthYear(iso) { const d = toDate(iso); return d ? monthFmt.format(d) : '—'; }
  function fmtFullDate(iso) { const d = toDate(iso); return d ? dayFmt.format(d) : '—'; }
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
    const to2 = function (v) { return String(v).padStart(2, '0'); };
    return '#' + to2(f(A.r, B.r)) + to2(f(A.g, B.g)) + to2(f(A.b, B.b));
  }

  const themeMeta = $('meta[name="theme-color"]');

  function applyTheme(color) {
    const root = document.documentElement;
    const base = Object.assign({}, BASE_THEME);

    if (!isHex(color)) {
      Object.keys(base).forEach(function (k) { root.style.setProperty(k, base[k]); });
      if (themeMeta) themeMeta.setAttribute('content', '#0e7c66');
      return;
    }

    const dark = relLuminance(color) < 0.36;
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

  let state = { groups: [] };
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
    } catch (e) {
      state.groups = [];
    }
  }

  function saveNow() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ app: 'jam3iya', version: 1, groups: state.groups }));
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
    return { view: 'home' };
  }

  function render() {
    const r = route();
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
    document.title = 'جمعية خير';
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
    document.title = g.name + ' — جمعية خير';
    renderDetail(g);
    window.scrollTo(0, 0);
  }

  function showCal() {
    currentId = null;
    $('#viewHome').hidden = true;
    $('#viewDetail').hidden = true;
    $('#viewCal').hidden = false;
    applyTheme(null);
    document.title = 'التقويم — جمعية خير';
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
        '<span class="gi-plant">' + plantSVG(pct) + '</span>' +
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
      new Notification('جمعية خير — تذكير سداد', {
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

  /* ================= gold bar progress ================= */

  const BAR_PATH = 'M 44 158 L 68 46 Q 70 36 80 36 L 220 36 Q 230 36 232 46 L 256 158 Q 258 168 248 168 L 52 168 Q 42 168 44 158 Z';
  const BAR_TOP = 36;
  const BAR_H = 132;
  const MILESTONE_TEXT = ['بذرة في الأرض', 'برعم صغير', 'نبتة صغيرة', 'نمت كويس', 'قربت تثمر', 'ثمرت 🪙'];

  let lastPct = 0;

  function milestoneOf(pct) {
    if (pct >= 100) return 5;
    if (pct >= 75) return 4;
    if (pct >= 50) return 3;
    if (pct >= 25) return 2;
    if (pct > 0) return 1;
    return 0;
  }

  const STEM_LEN = 210;

  function leafPath(side, y) {
    const x = side;
    return '<path class="plant-leaf" data-at="' + (y === 232 ? 0.2 : y === 190 ? 0.42 : y === 148 ? 0.62 : 0.84) + '" d="M150 ' + y +
      ' C' + (150 + x * 8) + ' ' + (y - 28) + ' ' + (150 + x * 52) + ' ' + (y - 32) + ' ' + (150 + x * 64) + ' ' + (y - 2) +
      ' C' + (150 + x * 46) + ' ' + (y + 20) + ' ' + (150 + x * 12) + ' ' + (y + 12) + ' 150 ' + y + ' Z"/>';
  }

  function plantSVG(pct) {
    const g = Math.max(0, Math.min(1, pct / 100));
    const off = r2(STEM_LEN * (1 - (0.1 + 0.9 * g)));
    const leaf = function (side, y) {
      const at = y === 232 ? 0.2 : y === 190 ? 0.42 : y === 148 ? 0.62 : 0.84;
      return leafPath(side, y).replace('data-at="' + at + '"', 'data-at="' + at + '" style="opacity:' + (g >= at ? 1 : 0) + '"');
    };
    return '<svg class="plant-svg" viewBox="0 0 300 300" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="pLeaf" x1="0" y1="0" x2="0.3" y2="1">' +
            '<stop offset="0" stop-color="#22b394"/><stop offset="1" stop-color="#0a6b57"/>' +
          '</linearGradient>' +
          '<linearGradient id="pGold" x1="0" y1="0" x2="0.4" y2="1">' +
            '<stop offset="0" stop-color="#ffeaa9"/><stop offset=".5" stop-color="#eec24b"/><stop offset="1" stop-color="#b8860b"/>' +
          '</linearGradient>' +
          '<linearGradient id="pSoil" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#cfd9d5"/><stop offset="1" stop-color="#b9c6c1"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<ellipse cx="150" cy="288" rx="74" ry="13" fill="url(#pSoil)" opacity=".55"/>' +
        '<path class="plant-stem" d="M150 286 C150 244 148 196 150 152 C151 120 150 98 150 80" style="stroke-dasharray:' + STEM_LEN + ';stroke-dashoffset:' + off + '"/>' +
        leaf(1, 232) + leaf(-1, 190) + leaf(1, 148) + leaf(-1, 106) +
        '<g class="plant-bud" style="opacity:' + (g >= 0.9 ? 1 : 0) + '">' +
          '<ellipse cx="150" cy="74" rx="16" ry="12" fill="#e8b93a"/>' +
        '</g>' +
        '<g class="plant-coin" style="opacity:' + (g >= 1 ? 1 : 0) + '">' +
          '<circle cx="150" cy="62" r="27" fill="url(#pGold)"/>' +
          '<circle cx="150" cy="62" r="27" fill="none" stroke="#8a6210" stroke-opacity=".32" stroke-width="3"/>' +
          '<circle cx="150" cy="62" r="17" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="3"/>' +
          '<ellipse cx="140" cy="50" rx="9" ry="5" fill="#fff" opacity=".45"/>' +
        '</g>' +
        '<g class="plant-spark">' +
          '<circle cx="96" cy="70" r="4" fill="#eec24b"/>' +
          '<circle cx="210" cy="92" r="3" fill="#22b394"/>' +
          '<circle cx="196" cy="40" r="3.4" fill="#eec24b"/>' +
          '<circle cx="104" cy="118" r="2.6" fill="#22b394"/>' +
        '</g>' +
        '<g class="plant-drop">' + coinSVG(214, 26) + '</g>' +
      '</svg>';
  }

  function coinSVG(cx, cy) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="url(#pGold)"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="none" stroke="#7a5510" stroke-opacity=".4" stroke-width="1.2"/>' +
      '<ellipse cx="' + (cx - 2) + '" cy="' + (cy - 3) + '" rx="3.6" ry="2" fill="#fff" opacity=".45"/>';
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

  function goldCardHTML(g, s) {
    const pct = Math.round(s.pct);
    const stage = MILESTONE_TEXT[milestoneOf(pct)];
    const wilt = wiltLevel(overdueDays(g));
    return '<section class="gold-card' + (pct >= 100 ? ' full' : '') + (wilt ? ' wilt wilt-' + wilt : '') + '" id="goldCard" data-pct="' + pct + '">' +
        '<div class="gold-head">' +
          '<span class="gold-label">نبتتك بتكبر مع كل قسط</span>' +
          '<b class="gold-pct" data-gold-pct>' + pct + '%</b>' +
        '</div>' +
        '<div class="gold-stage" id="goldStage">' + plantSVG(pct) + '</div>' +
        '<div class="gold-foot">' +
          '<span data-gold-paid>' + esc(fmt(s.paid)) + ' من ' + esc(fmt(s.total)) + '</span>' +
          '<span class="gold-badge" data-gold-badge>' + esc(stage) + '</span>' +
        '</div>' +
        (wilt ? '<p class="gold-wilt">النبتة عايزة قسطها</p>' : '') +
      '</section>';
  }

  function updateGold(g, s, opts) {
    const card = $('#goldCard');
    if (!card) return;
    const pct = Math.max(0, Math.min(100, s.pct));
    const pctInt = Math.round(pct);
    const g01 = pct / 100;
    card.setAttribute('data-pct', String(pctInt));
    card.classList.toggle('full', pctInt >= 100);
    const pctEl = $('[data-gold-pct]', card);
    if (pctEl) pctEl.textContent = pctInt + '%';
    const paidEl = $('[data-gold-paid]', card);
    if (paidEl) paidEl.textContent = fmt(s.paid) + ' من ' + fmt(s.total);
    const stage = MILESTONE_TEXT[milestoneOf(pctInt)];
    const badge = $('[data-gold-badge]', card);
    if (badge) badge.textContent = stage;

    const wilt = wiltLevel(overdueDays(g));
    card.classList.remove('wilt', 'wilt-1', 'wilt-2', 'wilt-3');
    if (wilt) card.classList.add('wilt', 'wilt-' + wilt);
    let wiltLine = $('.gold-wilt', card);
    if (wilt && !wiltLine) {
      wiltLine = document.createElement('p');
      wiltLine.className = 'gold-wilt';
      wiltLine.textContent = 'النبتة عايزة قسطها';
      card.appendChild(wiltLine);
    } else if (!wilt && wiltLine) {
      wiltLine.remove();
    }

    const stem = $('.plant-stem', card);
    if (stem) stem.style.strokeDashoffset = String(r2(STEM_LEN * (1 - (0.1 + 0.9 * g01))));
    Array.prototype.forEach.call(card.querySelectorAll('.plant-leaf'), function (lv) {
      const at = Number(lv.getAttribute('data-at')) || 0;
      lv.style.opacity = g01 >= at ? '1' : '0';
    });
    const bud = $('.plant-bud', card);
    if (bud) bud.style.opacity = g01 >= 0.9 ? '1' : '0';
    const coin = $('.plant-coin', card);
    if (coin) coin.style.opacity = g01 >= 1 ? '1' : '0';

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
        toast(pctInt >= 100 ? 'مبروك! النبتة ثمرت 🪙' : 'تم ✓ ' + stage);
      }
    }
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
      '<div class="sum-item"><span class="sum-label">تاريخ الاستلام</span><span class="sum-value" data-sum="payout">' + esc(s.payoutDate ? fmtMonthYear(s.payoutDate) : 'لم يُحدد') + '</span></div>' +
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
      row.className = 'mrow' + (isPayout ? ' is-payout' : '');
      row.setAttribute('data-m', String(i));
      row.innerHTML =
        '<div class="mrow-head">' +
          '<div class="mrow-titles">' +
            '<span class="mrow-title">الشهر ' + i + '</span>' +
            '<span class="mrow-date">' + esc(fmtFullDate(date)) + '</span>' +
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
      version: 1,
      exportedAt: new Date().toISOString(),
      groups: state.groups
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
      if (!list) {
        alert('الملف مش فيه بيانات جمعيات.');
        return;
      }
      const cleaned = list.map(normalizeGroup);
      if (!cleaned.length) {
        alert('الملف فاضي.');
        return;
      }
      const msg = 'هيتم استبدال البيانات الحالية بـ ' + cleaned.length + ' جمعية من الملف. نكمل؟';
      if (!confirm(msg)) return;
      state.groups = cleaned;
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
      title: 'جمعية خير مقفولة',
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

  /* ---------- settings sheet ---------- */

  function openSettings() {
    refreshLockUI();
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

  /* ================= wiring ================= */

  function init() {
    load();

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
