'use strict';

(function () {

  /* ================= constants ================= */

  const STORE_KEY = 'jam3iya.v1';
  const DEFAULT_COLOR = '#e6f2ef';
  const PALETTE = ['#e6f2ef', '#e3eefc', '#f8efdf', '#fbe8ec', '#efeafb', '#e9f1e4', '#0e7c66', '#16324f'];
  const MAX_MONTHS = 240;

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
    return {
      id: typeof g.id === 'string' && g.id ? g.id : uid(),
      name: String(g.name || 'جمعية').slice(0, 40),
      color: isHex(g.color) ? g.color.toLowerCase() : DEFAULT_COLOR,
      start: isISO(g.start) ? g.start : todayISO(),
      amount: Math.max(0, r2(g.amount)),
      months: months,
      payout: payout,
      note: String(g.note || '').slice(0, 200),
      createdAt: Number(g.createdAt) || Date.now(),
      payments: payments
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

  function stats(g) {
    let paid = 0, paidMonths = 0, nextMonth = 0;
    for (let i = 1; i <= g.months; i++) {
      const p = r2(g.payments[String(i)] || 0);
      paid += p;
      if (g.amount > 0 && p >= g.amount - 0.005) paidMonths++;
      else if (!nextMonth) nextMonth = i;
    }
    paid = r2(paid);
    const total = r2(g.amount * g.months);
    return {
      total: total,
      paid: paid,
      remaining: Math.max(0, r2(total - paid)),
      paidMonths: paidMonths,
      monthsLeft: g.months - paidMonths,
      payoutDate: g.payout ? addMonthsISO(g.start, g.payout - 1) : '',
      nextMonth: nextMonth,
      nextDate: nextMonth ? addMonthsISO(g.start, nextMonth - 1) : ''
    };
  }

  function monthStatus(g, i) {
    const p = r2(g.payments[String(i)] || 0);
    if (g.amount > 0 && p >= g.amount - 0.005) return { key: 'paid', label: 'مدفوع' };
    if (p > 0) return { key: 'partial', label: 'ناقص' };
    return { key: 'unpaid', label: 'لم يُسدد' };
  }

  /* ================= routing ================= */

  function route() {
    const h = (location.hash || '').replace(/^#/, '');
    const m = /^\/g\/([A-Za-z0-9_-]+)$/.exec(h);
    return m ? { view: 'detail', id: m[1] } : { view: 'home' };
  }

  function render() {
    const r = route();
    if (r.view === 'detail') {
      const g = getGroup(r.id);
      if (!g) { location.hash = '#/'; return; }
      showDetail(g);
    } else {
      showHome();
    }
  }

  function showHome() {
    currentId = null;
    $('#viewDetail').hidden = true;
    $('#viewHome').hidden = false;
    applyTheme(null);
    document.title = 'جمعياتي';
    renderList();
    window.scrollTo(0, 0);
  }

  function showDetail(g) {
    currentId = g.id;
    $('#viewHome').hidden = true;
    $('#viewDetail').hidden = false;
    applyTheme(g.color);
    document.title = g.name + ' — جمعياتي';
    renderDetail(g);
    window.scrollTo(0, 0);
  }

  /* ================= home ================= */

  function countLabel(n) {
    if (n === 1) return 'جمعية واحدة';
    if (n === 2) return 'جمعيتان';
    if (n >= 3 && n <= 10) return n + ' جمعيات';
    return n + ' جمعية';
  }

  function renderList() {
    const list = $('#list');
    const empty = $('#empty');
    list.innerHTML = '';
    $('#homeCount').textContent = state.groups.length ? countLabel(state.groups.length) : '';
    empty.hidden = state.groups.length > 0;

    state.groups.forEach(function (g) {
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
            '<span class="card-name">' + esc(g.name) + '</span>' +
          '</span>' +
          (g.payout ? '<span class="card-payout">الاستلام ' + esc(fmtMonthYear(s.payoutDate)) + '</span>' : '') +
        '</div>' +
        '<div class="card-meta">' + esc(fmt(g.amount)) + ' × ' + g.months + ' شهر</div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="card-row"><span>المدفوع <b>' + esc(fmt(s.paid)) + '</b> من <b>' + esc(fmt(s.total)) + '</b></span></div>' +
        '<div class="card-next' + (s.nextMonth ? '' : ' done') + '">' + esc(nextLine) + '</div>';

      card.addEventListener('click', function () { location.hash = '#/g/' + g.id; });
      list.appendChild(card);
    });
  }

  /* ================= detail ================= */

  function renderDetail(g) {
    const s = stats(g);
    $('#detailTitle').textContent = g.name;

    let html = '<section class="summary">' +
      '<div class="sum-item"><span class="sum-label">إجمالي المطلوب</span><span class="sum-value" data-sum="total">' + esc(fmt(s.total)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">المدفوع</span><span class="sum-value accent" data-sum="paid">' + esc(fmt(s.paid)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">المتبقي</span><span class="sum-value" data-sum="remaining">' + esc(fmt(s.remaining)) + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">شهور مدفوعة</span><span class="sum-value" data-sum="paidMonths">' + s.paidMonths + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">شهور متبقية</span><span class="sum-value" data-sum="monthsLeft">' + s.monthsLeft + '</span></div>' +
      '<div class="sum-item"><span class="sum-label">تاريخ الاستلام</span><span class="sum-value" data-sum="payout">' + esc(s.payoutDate ? fmtMonthYear(s.payoutDate) : 'لم يُحدد') + '</span></div>' +
      '</section>';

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
          '<div class="stat"><span>القسط</span><b>' + esc(fmt(g.amount)) + '</b></div>' +
          '<label class="paid-box"><span>المدفوع</span>' +
            '<input type="number" inputmode="decimal" min="0" step="any" value="' + (paid ? paid : '') + '" placeholder="0" data-month="' + i + '" aria-label="المدفوع في الشهر ' + i + '">' +
          '</label>' +
          '<div class="stat end"><span>المتبقي</span><b>' + esc(fmt(Math.max(0, r2(g.amount - paid)))) + '</b></div>' +
        '</div>';

      frag.appendChild(row);
    }

    months.appendChild(frag);

    body.addEventListener('input', onPaidInput);
    body.addEventListener('change', onPaidChange);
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
  }

  function updateRow(g, i) {
    const row = $('#detailBody .mrow[data-m="' + i + '"]');
    if (!row) return;
    const paid = r2(g.payments[String(i)] || 0);
    const st = monthStatus(g, i);

    const rem = $('.stat.end b', row);
    if (rem) rem.textContent = fmt(Math.max(0, r2(g.amount - paid)));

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
  }

  /* ================= sheet / form ================= */

  let editingId = null;
  let draftColor = DEFAULT_COLOR;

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

  function showFormError(msg) {
    const box = $('#formError');
    box.textContent = msg;
    box.hidden = false;
  }

  function submitForm(e) {
    e.preventDefault();

    const name = $('#fName').value.trim();
    const start = $('#fStart').value;
    const amount = Number($('#fAmount').value);
    const months = parseInt($('#fMonths').value, 10);
    const payout = parseInt($('#fPayout').value, 10) || 0;
    const note = $('#fNote').value.trim();

    if (!name) { showFormError('اكتب اسم الجمعية.'); return; }
    if (!isISO(start)) { showFormError('اختار تاريخ أول قسط.'); return; }
    if (!isFinite(amount) || amount <= 0) { showFormError('القسط الشهري لازم يكون أكبر من صفر.'); return; }
    if (!isFinite(months) || months < 1 || months > MAX_MONTHS) { showFormError('عدد الشهور لازم يكون بين 1 و ' + MAX_MONTHS + '.'); return; }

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
    } else {
      saved = normalizeGroup({
        id: uid(),
        name: name,
        color: draftColor,
        start: start,
        amount: amount,
        months: months,
        payout: payout,
        note: note,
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
    rows.push(['الجمعية', 'الشهر', 'تاريخ الاستحقاق', 'القسط', 'المدفوع', 'المتبقي', 'الحالة']);

    groups.forEach(function (g) {
      for (let i = 1; i <= g.months; i++) {
        const paid = r2(g.payments[String(i)] || 0);
        const st = monthStatus(g, i);
        const label = (g.payout === i ? 'شهر الاستلام - ' : '') + st.label;
        rows.push([
          g.name,
          i,
          addMonthsISO(g.start, i - 1),
          r2(g.amount),
          paid,
          Math.max(0, r2(g.amount - paid)),
          label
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

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
    });

    render();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
