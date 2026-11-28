/**
 * «חלקי בתורה» — ההצגה והעבודה: ספר היסוד בעמודה, ולצדו (מעבר לקו חוצץ דק) פירוש הלומד —
 * מדור אחד או שניים — מול כל פסקה. חלונית צד: הספרים הפתוחים באוצריא, אילן הספרייה,
 * עבודותיי ותוכן הספר. ייבוא קובץ הערות עם עיגון (כותרות / דיבור המתחיל), וגיבוי לוורד.
 * המבנה והעיצוב כב«המשנה המסורה»; כל פנייה לסביבה עוברת דרך ChelkiHost (host.js).
 */
(function () {
  'use strict';

  const VERSION = '0.4.0';
  const Host = window.ChelkiHost;
  const T = window.ChelkiText;
  const A = window.ChelkiAnchor;
  const D = window.ChelkiDocx;
  const BLOCK = 120; // שורות בכל מקטע שנבנה בעת הגלילה

  const $ = (sel, r) => (r || document).querySelector(sel);
  const el = (tag, attrs, children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of [].concat(children || [])) if (c != null) node.append(c);
    return node;
  };

  // ── סמלים (Fluent UI System Icons, MIT — CREDITS.txt; וקווים פשוטים) ──
  const svg = (inner, vb) => `<svg class="icon" viewBox="${vb || '0 0 24 24'}" fill="currentColor" aria-hidden="true" focusable="false">${inner}</svg>`;
  const line = (d) => svg(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`);
  const I = {
    chevron: svg('<path d="M4.224 8.448Q4.416 8.256 4.728 8.256Q5.04 8.256 5.28 8.448L12 15.168L18.72 8.448Q19.008 8.16 19.44 8.256Q19.872 8.352 19.992 8.784Q20.112 9.216 19.776 9.552L12.528 16.8Q12.288 16.992 12 16.992Q11.712 16.992 11.472 16.8L4.224 9.552Q3.984 9.312 3.984 9Q3.984 8.688 4.224 8.448Z"/>'),
    nav: line('M4 6h16M9 10h11M9 14h11M4 18h16M4 10l2 2-2 2'),
    book: svg('<path d="M7.4 27.9V13Q7.4 11.4 9 11.4C13 11.6 16.9 13 20 16.3C23.1 13 27 11.6 31 11.4Q32.6 11.4 32.6 13V27.9Z"/><path d="M20 16.3V27.9" fill="none" stroke="var(--color-surface-container-high)" stroke-width="1.6"/>', '6 6 28 28'),
    import: line('M12 3v11M7.5 9.5L12 14l4.5-4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15'),
    backup: line('M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 4v5h7V4M8 20v-6h8v6'),
    gear: line('M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM19.4 13.5l1.6 1.2-1.8 3.1-1.9-.7a7 7 0 0 1-1.9 1.1L15 20h-3.6l-.4-1.8a7 7 0 0 1-1.9-1.1l-1.9.7-1.8-3.1 1.6-1.2a7 7 0 0 1 0-3l-1.6-1.2 1.8-3.1 1.9.7a7 7 0 0 1 1.9-1.1L11.4 4H15l.4 1.8a7 7 0 0 1 1.9 1.1l1.9-.7 1.8 3.1-1.6 1.2a7 7 0 0 1 0 3z'),
    about: line('M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 15.5h6'),
    filter: line('M4 6h16M7 12h10M10 18h4'),
    alignR: line('M4 6h16M8 10h12M4 14h16M10 18h10'),
    alignJ: line('M4 6h16M4 10h16M4 14h16M4 18h16'),
    alignC: line('M4 6h16M7 10h10M4 14h16M8 18h8'),
    alignL: line('M4 6h16M4 10h12M4 14h16M4 18h10'),
    clear: line('M6 6l12 12M9 4h9M13 4l-4 16'),
    search: line('M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20'),
    collect: line('M4 6h12v14H4zM8 3h12v14M7 10h6M7 13h6M7 16h4'),
    save: line('M5 12.5l4.2 4.2L19 7'),
    close: line('M6 6l12 12M18 6L6 18'),
    up: line('M6 15l6-6 6 6'),
    down: line('M6 9l6 6 6-6'),
  };

  // ── גופנים ──
  const OTZARIA_FONTS = [['TaameyDavidCLM', 'דוד'], ['FrankRuhlCLM', 'פרנק-רוהל'], ['TaameyAshkenaz', 'טעמי אשכנז'],
    ['KeterYG', 'כתר'], ['Shofar', 'שופר'], ['NotoSerifHebrew', 'נוטו'], ['Tinos', 'טינוס'], ['NotoRashiHebrew', 'רש"י']];
  const SYSTEM_FONTS = ['Drugulin CLM', 'David', 'FrankRuehl', 'Narkisim', 'Guttman Keren', 'Guttman Vilna', 'Guttman Rashi', 'Guttman Drogolin', 'Taamey Frank CLM', 'Frank Ruehl CLM', 'David CLM', 'Miriam', 'Aharoni', 'Times New Roman', 'Arial'];
  // לוורד: שם הגופן שבמערכת לכל גופן מובנה של אוצריא
  const WORD_FONT = { TaameyDavidCLM: 'David', FrankRuhlCLM: 'FrankRuehl', TaameyAshkenaz: 'David', KeterYG: 'David', Shofar: 'David', NotoSerifHebrew: 'Noto Serif Hebrew', Tinos: 'Times New Roman', NotoRashiHebrew: 'Guttman Rashi', 'Drugulin CLM': 'FrankRuehl' };
  const probe = document.createElement('canvas').getContext('2d');
  function fontAvailable(name) {
    const text = 'אבגדהוזחטיכלמנסעפצקרשת abc 012';
    return ['monospace', 'serif', 'sans-serif'].some((b) => {
      probe.font = `32px ${b}`;
      const plain = probe.measureText(text).width;
      probe.font = `32px '${name}', ${b}`;
      return probe.measureText(text).width !== plain;
    });
  }
  let FONTS = null;
  function fontChoices() {
    if (FONTS) return FONTS;
    const built = OTZARIA_FONTS.filter(([v]) => Host.inOtzaria || fontAvailable(v));
    FONTS = [...built, ...SYSTEM_FONTS.filter((v) => v === 'Drugulin CLM' || fontAvailable(v)).map((v) => [v, v === 'Drugulin CLM' ? 'דרוגולין' : v])];
    return FONTS;
  }
  async function extendFonts() {
    const fam = await Host.installedFonts();
    if (!fam) return;
    const have = new Set(fontChoices().map(([v]) => v));
    for (const f of fam) if (f.scripts && f.scripts.includes('hebrew') && !have.has(f.name)) FONTS.push([f.name, f.name]);
  }
  const wordFont = (name, fallback) => (name ? WORD_FONT[name] || name : fallback);

  // גופן הכותרות: דרוגולין הארוז (Culmus, GPL v2 — CREDITS.txt)
  const DRUGULIN = window.MIKRA_FONT_DRUGULIN;
  if (window.FontFace && document.fonts && DRUGULIN && DRUGULIN.base64) {
    try {
      const bin = atob(DRUGULIN.base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      document.fonts.add(new FontFace(DRUGULIN.family, bytes.buffer, { weight: '100 900' }));
    } catch (e) { console.warn('חלקי בתורה: גופן הכותרות לא נטען', e); }
  }

  // ── מצב ──
  const DEFAULT_PREFS = {
    startup: 'reader', nav: true, sideTab: 'open',
    baseFont: '', baseSize: 22, commFont: '', commSize: 17,
    dh: { auto: 'dash', bold: true, font: '', scale: 100 },
    round: 85, square: 90, baseBrackets: true, ratio: 50, onlyCommented: false,
    backup: { auto: false, minutes: 10, scope: 'range' },
  };
  const state = {
    prefs: JSON.parse(JSON.stringify(DEFAULT_PREFS)),
    kind: 'text', bookId: null, title: '', base: null, work: null, key: null,
    commented: [], place: null, editing: null, saveTimer: null, dirty: false,
    lastBackup: 0, index: {}, tree: null, themeTypography: null, observer: null, loading: 0,
  };

  // ── ערכת הנושא וההעדפות ──
  const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  function applyTheme(theme) {
    if (!theme) return;
    const root = document.documentElement;
    try {
      const cs = theme.colorScheme;
      if (cs && typeof cs === 'object') for (const [k, v] of Object.entries(cs)) if (typeof v === 'string' && v) root.style.setProperty('--color-' + kebab(k), v);
    } catch (e) { /* צבע פגום אינו מפיל את הדף */ }
    let dark = theme.mode ? theme.mode === 'dark' : null;
    const surface = theme.colorScheme && theme.colorScheme.surface;
    if (dark === null && typeof surface === 'string' && /^#[0-9a-f]{6}$/i.test(surface)) {
      const n = parseInt(surface.slice(1), 16);
      dark = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 128;
    }
    if (dark !== null) document.body.classList.toggle('dark-mode', dark);
    const t = theme.typography;
    if (t && typeof t === 'object') {
      if (t.uiFontFamily) root.style.setProperty('--font-ui', `'${t.uiFontFamily}', system-ui, sans-serif`);
      state.themeTypography = t;
    }
    applyPrefsCss();
  }
  function applyPrefsCss() {
    const r = document.documentElement.style;
    const p = state.prefs;
    const t = state.themeTypography || {};
    const fam = (f) => [f, t.fontFamily].filter(Boolean).map((n) => `'${n}'`).concat(["'FrankRuhlCLM'", "'David'", 'serif']).join(', ');
    r.setProperty('--font-main', fam(p.baseFont));
    r.setProperty('--font-comm', fam(p.commFont));
    r.setProperty('--base-size', `${p.baseSize}px`);
    r.setProperty('--comm-size', `${p.commSize}px`);
    r.setProperty('--comm-ratio', String(p.ratio));
    r.setProperty('--dh-weight', p.dh.bold ? '700' : 'inherit');
    r.setProperty('--dh-font', p.dh.font ? `'${p.dh.font}', var(--font-comm)` : 'inherit');
    r.setProperty('--dh-scale', String((p.dh.scale || 100) / 100));
    r.setProperty('--br-round', String(p.round / 100));
    r.setProperty('--br-square', String(p.square / 100));
    if (Number(t.lineHeight) > 0) r.setProperty('--line-height', String(Number(t.lineHeight)));
  }
  let prefsTimer = null;
  function savePrefs() {
    clearTimeout(prefsTimer);
    prefsTimer = setTimeout(() => Host.save('prefs', state.prefs), 300);
  }

  // ── הודעה ──
  let toastTimer = null;
  function toast(msg, ms) {
    let t = $('.toast');
    if (!t) { t = el('div', { class: 'toast', role: 'status' }); document.body.append(t); }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || 3200);
  }

  // ── תאריך עברי (בלבד — אין מציגים תאריך לועזי) ──
  function hebNum(n) {
    let out = '';
    for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק']]) while (n >= v) { out += c; n -= v; }
    if (n === 15) out += 'טו'; else if (n === 16) out += 'טז';
    else {
      for (const [v, c] of [[90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י']]) if (n >= v) { out += c; n -= v; break; }
      if (n > 0) out += 'אבגדהוזחט'[n - 1];
    }
    return out;
  }
  const gersh = (w, g1, g2) => (w.length === 1 ? w + g1 : w.slice(0, -1) + g2 + w.slice(-1));
  /** «כ"ג בכסלו ה'תשפ"ז». forFile — גרש וגרשיים עבריים (׳ ״), שמותרים בשם קובץ. */
  function hebDate(t, forFile) {
    const d = t instanceof Date ? t : new Date(t == null ? Date.now() : t);
    if (isNaN(d)) return '';
    const g1 = forFile ? '׳' : "'"; const g2 = forFile ? '״' : '"';
    try {
      const num = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', year: 'numeric', month: 'numeric' }).formatToParts(d);
      const day = Number((num.find((x) => x.type === 'day') || {}).value);
      const year = Number((num.find((x) => x.type === 'year') || {}).value);
      let month = (new Intl.DateTimeFormat('he-u-ca-hebrew', { month: 'long' }).formatToParts(d).find((x) => x.type === 'month') || {}).value || '';
      month = month.replace(/[׳']/g, g1);
      if (!day || !year || !month || /[0-9a-z]/i.test(month)) return '';
      const th = Math.floor(year / 1000);
      return `${gersh(hebNum(day), g1, g2)} ב${month} ${'אבגדהוזחט'[th - 1] || ''}${g1}${gersh(hebNum(year % 1000), g1, g2)}`;
    } catch (_) { return ''; }
  }
  /** לוח ימים עבריים בטווח: [{ t (חצות), y, ys (שנה בעברית), m (שם החודש), d }] — לבוררי התאריך. */
  function hebDayTable(t0, t1) {
    const fNum = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', year: 'numeric', month: 'numeric' });
    const fMon = new Intl.DateTimeFormat('he-u-ca-hebrew', { month: 'long' });
    const out = [];
    const d = new Date(t0); d.setHours(0, 0, 0, 0);
    const end = new Date(t1); end.setHours(0, 0, 0, 0);
    for (; d <= end; d.setDate(d.getDate() + 1)) {
      const parts = fNum.formatToParts(d);
      const y = Number(parts.find((x) => x.type === 'year').value);
      const day = Number(parts.find((x) => x.type === 'day').value);
      const m = (fMon.formatToParts(d).find((x) => x.type === 'month') || {}).value.replace(/[׳]/g, "'");
      out.push({ t: d.getTime(), y, ys: 'אבגדהוזחט'[Math.floor(y / 1000) - 1] + "'" + gersh(hebNum(y % 1000), "'", '"'), m, d: day });
    }
    return out;
  }
  /** בורר תאריך עברי: שנה · חודש · יום. value() — חצות היום שנבחר (או סופו, ב-endOfDay), או null כשלא נבחרה שנה. */
  function hebDatePicker(table, label, endOfDay) {
    const ySel = el('select', { class: 'select', 'aria-label': label + ' — שנה' });
    const mSel = el('select', { class: 'select', 'aria-label': label + ' — חודש' });
    const dSel = el('select', { class: 'select', 'aria-label': label + ' — יום' });
    const years = [...new Set(table.map((x) => x.y))];
    ySel.append(el('option', { value: '', text: '—' }), ...years.map((y) => el('option', { value: String(y), text: table.find((x) => x.y === y).ys })));
    const fill = (sel, items, keep) => {
      sel.replaceChildren(...items.map(([v, l]) => el('option', { value: v, text: l })));
      if (items.some(([v]) => v === keep)) sel.value = keep;
      else sel.value = items.length ? items[endOfDay ? items.length - 1 : 0][0] : '';
    };
    const sync = () => {
      const y = Number(ySel.value);
      mSel.hidden = dSel.hidden = !y;
      if (!y) return;
      const inY = table.filter((x) => x.y === y);
      fill(mSel, [...new Set(inY.map((x) => x.m))].map((m) => [m, m]), mSel.value);
      const inM = inY.filter((x) => x.m === mSel.value);
      fill(dSel, inM.map((x) => [String(x.d), gersh(hebNum(x.d), "'", '"')]), dSel.value);
    };
    ySel.addEventListener('change', sync);
    mSel.addEventListener('change', sync);
    sync();
    const wrap = el('span', { class: 'heb-date' }, [dSel, mSel, ySel]);
    wrap.value = () => {
      const y = Number(ySel.value);
      if (!y) return null;
      const hit = table.find((x) => x.y === y && x.m === mSel.value && String(x.d) === dSel.value);
      return hit ? hit.t + (endOfDay ? 86399999 : 0) : null;
    };
    return wrap;
  }
  /** שם קובץ הייצוא: על שם הספר, ובתוספת «עם ביאור» (לשון הספר ולצדה הכתיבה) או «חלקי» (הכתיבה לבדה), ותאריך עברי. */
  function exportFileName(title, withBase) {
    const clean = String(title || 'חלקי בתורה').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    const hd = hebDate(Date.now(), true);
    return `${clean} ${withBase ? 'עם ביאור' : 'חלקי'}${hd ? ' — ' + hd : ''}`;
  }

  // ══ השלד ══
  function tagline() {
    const line1 = 'חידושים וביאורים, הערות וסיכומים';
    const parts = line1.split(',');
    const l1 = el('span');
    parts.forEach((x, i) => { l1.append(x); if (i < parts.length - 1) l1.append(el('span', { class: 'brand-comma', text: ',' })); });
    return [l1, el('span', { text: 'ממה שזיכני חונן הדעת המלמד תורה לעמו ישראל' })];
  }
  function buildShell() {
    const iconBtn = (id, icon, label, onclick) => el('button', { id, class: 'topbar-icon', type: 'button', title: label, 'aria-label': label, html: icon, onclick });
    const app = el('div', { class: 'app-shell' }, [
      el('header', { class: 'topbar' }, [
        el('div', { class: 'topbar-brand' }, [
          el('img', { class: 'brand-mark', src: 'assets/mark.png', alt: '', 'aria-hidden': 'true', decoding: 'async' }),
          el('h1', { class: 'brand-name', text: 'חלקי בתורה' }),
          el('div', { class: 'brand-tagline' }, tagline()),
        ]),
        el('span', { id: 'subtitle', class: 'subtitle', 'aria-live': 'polite' }),
        el('div', { class: 'topbar-actions' }, [
          iconBtn('btn-otzaria', I.book, 'פתח מקום זה באוצריא', () => openInOtzaria()),
          iconBtn('btn-import', I.import, 'ייבוא הערות מקובץ', () => openImport()),
          iconBtn('btn-search', I.search, 'חיפוש כללי — בכל הכתיבות', () => openSearch()),
          iconBtn('btn-collect', I.collect, 'אוסף הכתיבות — לוורד או לאקסל', () => openCollect()),
          iconBtn('btn-backup', I.backup, 'גיבוי לוורד', () => openBackup()),
          iconBtn('btn-view', I.gear, 'תצוגה והגדרות', (e) => { e.stopPropagation(); toggleView(); }),
          iconBtn('btn-about', I.about, 'אודות', () => openAbout()),
        ]),
      ]),
      el('div', { class: 'subbar' }, [
        el('button', { id: 'btn-nav', class: 'icon-btn', type: 'button', title: 'חלונית הניווט', 'aria-label': 'חלונית הניווט', html: I.nav, onclick: toggleNav }),
        el('span', { id: 'book-name', class: 'book-name' }),
        el('button', { id: 'btn-toc', class: 'pill toc-btn', type: 'button', hidden: true, 'aria-expanded': 'false', title: 'ניווט פנימי בספר', html: '<span>תוכן</span>' + I.chevron, onclick: (e) => { e.stopPropagation(); toggleToc(); } }),
        el('span', { id: 'count', class: 'count' }),
        el('span', { class: 'spacer' }),
        el('button', { id: 'btn-find', class: 'pill', type: 'button', 'aria-pressed': 'false', title: 'חיפוש בספר הזה — במסמך ובפירוש (Ctrl+F)', html: I.search + '<span>חיפוש בספר</span>', onclick: () => (findOpen() ? closeFind() : openFind()) }),
        el('span', { id: 'save-state', class: 'save-state' }),
        el('button', { id: 'btn-save', class: 'pill save-btn', type: 'button', title: 'שמירה עכשיו (Ctrl+S)', html: I.save + '<span>שמור</span>', onclick: () => saveNow() }),
        el('button', { id: 'btn-only', class: 'pill', type: 'button', 'aria-pressed': 'false', title: 'הצג רק פסקאות שיש עליהן פירוש', html: I.filter + '<span>רק עם פירוש</span>', onclick: toggleOnly }),
      ]),
      el('div', { class: 'body' }, [
        el('aside', { id: 'side', class: 'side', 'aria-label': 'ניווט' }, [
          el('div', { class: 'side-tabs', role: 'tablist' }, [
            ['open', 'פתוחים'], ['lib', 'ספרייה'], ['works', 'עבודותיי'], ['book', 'בספר'],
          ].map(([k, label]) => el('button', { type: 'button', role: 'tab', 'data-tab': k, text: label, onclick: () => { state.prefs.sideTab = k; savePrefs(); renderSide(); } }))),
          el('div', { id: 'side-pane', class: 'side-pane' }),
        ]),
        el('main', { id: 'content', class: 'app-content', tabindex: '-1' }, [el('div', { id: 'page', class: 'page' })]),
        buildFindbar(),
      ]),
      el('div', { id: 'view-pop', class: 'popover', hidden: true, role: 'dialog', 'aria-label': 'תצוגה והגדרות' }),
      el('div', { id: 'toc-pop', class: 'popover toc-pop', hidden: true, role: 'dialog', 'aria-label': 'תוכן הספר' }),
    ]);
    $('#app').replaceChildren(app);
    $('#content').addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('mousedown', onDocDown, true);
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyS' || e.key === 's' || e.key === 'S') && !state.editing) { e.preventDefault(); saveNow(); return; }
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyF' || e.key === 'f' || e.key === 'F')) { e.preventDefault(); openFind(); return; }
      if (e.key === 'Escape') {
        if (findOpen()) { closeFind(); return; }
        if (state.editing) { finishEdit(true); return; }
        closeOverlays();
      }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); });
    window.addEventListener('pagehide', flushAll);
    Host.onEvent('plugin.suspended', flushAll);
  }

  function toggleNav() {
    state.prefs.nav = !state.prefs.nav;
    $('#side').hidden = !state.prefs.nav;
    savePrefs();
  }
  // «רק עם פירוש» — לשעת העבודה בלבד, ואינו נשמר בין פתיחות (ספר בלי פירוש היה נראה ריק)
  function toggleOnly() {
    state.prefs.onlyCommented = !state.prefs.onlyCommented;
    applyOnly();
  }
  function applyOnly() {
    $('#btn-only').setAttribute('aria-pressed', String(!!state.prefs.onlyCommented));
    const page = $('#page');
    page.classList.toggle('only-commented', !!state.prefs.onlyCommented);
    if (state.base && state.kind !== 'pdf') { for (const b of page.querySelectorAll('.block:not(.pending)')) refreshHeadingFlags(b); }
    const old = page.querySelector('.only-banner');
    if (old) old.remove();
    if (state.prefs.onlyCommented && state.work) {
      const none = !state.commented.length;
      const banner = el('div', { class: 'only-banner' }, [
        el('span', { text: none ? 'מוצגות רק הפסקאות שיש עליהן פירוש — ובספר זה עדיין אין פירוש.' : 'מוצגות רק הפסקאות שיש עליהן פירוש.' }),
        el('button', { class: 'btn', type: 'button', text: 'הצג את כל הספר', onclick: toggleOnly }),
      ]);
      const heads = page.querySelector('.colheads');
      if (heads) heads.after(banner); else page.prepend(banner);
    }
  }

  // ══ חלונית הצד ══
  async function renderSide() {
    const tab = state.prefs.sideTab || 'open';
    for (const b of document.querySelectorAll('.side-tabs button')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    const pane = $('#side-pane');
    pane.replaceChildren();
    $('#side').classList.toggle('wide', tab === 'book');
    if (tab === 'book') return renderBookNav(pane);
    if (tab === 'open') return renderOpenTabs(pane);
    if (tab === 'lib') return renderLibrary(pane);
    return renderWorks(pane);
  }
  const sideItem = (title, sub, onclick, current) => el('li', {}, el('button', { class: 'side-item', type: 'button', 'aria-current': current ? 'true' : null, onclick }, [el('span', { class: 't', text: title }), sub ? el('span', { class: 's', text: sub }) : null]));

  /** פתיחה לפי סוג: ספר טקסט — פירוש לפי פסקאות; PDF — הערות מעוגנות לגובה בעמוד. */
  function openAny(bookId, type, at, title) {
    if (type === 'pdf') return openPdf(bookId, Number(at) || 1, title);
    return openBook(bookId, Number(at) || 0, title);
  }
  // לשונית בקורא שהיא ספר: טקסט או PDF, ושיש לה זהות ספר (לא חיפוש, לא תוסף, לא תצוגה משולבת)
  const isBookTab = (t) => (t.type === 'text' || t.type === 'pdf') && !!(t.bookId || t.book) && (t.id != null || t.source === 'user' || t.source === 'file');

  async function renderOpenTabs(pane) {
    pane.append(el('p', { class: 'side-hint', text: 'הספרים הפתוחים עכשיו באוצריא (טקסט ו-PDF). בחירה פותחת את הספר כאן, במקום שבו הוא פתוח.' }));
    const st = await Host.readerState();
    const tabs = st && Array.isArray(st.openTabs) ? st.openTabs.filter(isBookTab) : [];
    if (!tabs.length) { pane.append(el('p', { class: 'side-hint', text: Host.inOtzaria ? 'אין ספרים פתוחים בקורא.' : 'מחוץ לאוצריא — אין קורא.' })); }
    const ul = el('ul', { class: 'side-list' });
    for (const t of tabs) {
      const title = t.book || t.bookId;
      const sub = (t.type === 'pdf' ? 'PDF · עמוד ' + (t.index || 1) : t.currentRef || '');
      ul.append(sideItem(title, sub, () => openAny(t.bookId || t.book, t.type, t.index, title), title === state.title));
    }
    pane.append(ul);
    pane.append(el('button', { class: 'btn', type: 'button', text: 'רענון', style: 'margin: 0.6rem 0.3rem', onclick: () => renderSide() }));
  }

  async function renderLibrary(pane) {
    const results = el('ul', { class: 'side-list' });
    const input = el('input', { class: 'input', type: 'search', placeholder: 'חיפוש ספר…', 'aria-label': 'חיפוש ספר' });
    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = input.value.trim();
        results.replaceChildren();
        tree.hidden = !!q;
        if (q.length < 2) return;
        const found = await Host.findBooks(q);
        for (const b of found.slice(0, 40)) results.append(sideItem(b.title || b.bookId, b.topics && typeof b.topics === 'string' ? b.topics : '', () => openAny(b.bookId || b.title, b.type, 0, b.title)));
        if (!found.length) results.append(el('li', { class: 'side-hint', text: 'לא נמצא ספר.' }));
      }, 250);
    });
    const tree = el('div', { class: 'tree' });
    const pdfBtn = el('button', { class: 'btn', type: 'button', text: 'קובץ PDF מן המחשב…', title: 'פירוש על קובץ PDF שאינו בספרייה', onclick: async () => {
      const f = await Host.pickFile(['pdf'], 'read');
      if (!f || f.error) return;
      openPdf('file:' + f.name, 1, f.name.replace(/\.pdf$/i, ''), f.token);
    } });
    pane.append(el('div', { class: 'side-search' }, input), results, tree, el('div', { style: 'margin: 0.8rem 0.3rem' }, pdfBtn));
    if (!state.tree) { tree.append(el('p', { class: 'side-hint', text: 'טוען את אילן הספרייה…' })); state.tree = await Host.libraryTree(); tree.replaceChildren(); }
    if (!state.tree) { tree.append(el('p', { class: 'side-hint', text: 'אילן הספרייה אינו זמין.' })); return; }
    const worksByTitle = new Set(Object.values(state.index).map((w) => w.title));
    const renderCat = (cat, into) => {
      for (const c of cat.categories || []) {
        const kids = el('div', { class: 'tree-children', hidden: true });
        const chev = el('button', { class: 'tree-chev', type: 'button', 'aria-expanded': 'false', 'aria-label': 'פתח', html: I.chevron });
        const toggle = () => {
          const open = kids.hidden;
          kids.hidden = !open;
          chev.setAttribute('aria-expanded', String(open));
          if (open && !kids.childNodes.length) renderCat(c, kids);
        };
        chev.onclick = toggle;
        into.append(el('div', {}, [el('div', { class: 'tree-row' }, [chev, el('button', { class: 'tree-cat', type: 'button', text: c.title, onclick: toggle })]), kids]));
      }
      for (const b of cat.books || []) {
        if (b.type && b.type !== 'text' && b.type !== 'pdf') continue;
        const btn = el('button', { class: 'tree-book', type: 'button', text: b.title, onclick: () => openAny(b.bookId || b.title, b.type, 0, b.title) });
        if (b.type === 'pdf') btn.append(el('span', { class: 'pdf-tag', text: 'PDF' }));
        if (worksByTitle.has(b.title)) btn.append(el('span', { class: 'has-work', text: '● פירוש' }));
        into.append(btn);
      }
    };
    renderCat(state.tree, tree);
  }

  function renderWorks(pane) {
    const list = Object.entries(state.index).sort((a, b) => (b[1].updated || 0) - (a[1].updated || 0));
    pane.append(el('p', { class: 'side-hint', text: list.length ? 'הספרים שכתבת עליהם פירוש.' : 'עדיין לא נכתב פירוש. בחר ספר, והקש על השוליים שלצד פסקה כדי לכתוב.' }));
    const ul = el('ul', { class: 'side-list' });
    for (const [, w] of list) {
      const when = w.updated ? hebDate(w.updated) : '';
      const unit = w.kind === 'pdf' ? 'הערות על PDF' : 'פסקאות פירוש';
      ul.append(sideItem(w.title, `${w.count || 0} ${unit}${when ? ' · ' + when : ''}`, () => openAny(w.bookId, w.kind, w.lastLine != null ? w.lastLine : (w.kind === 'pdf' ? 1 : 0), w.title), w.title === state.title));
    }
    pane.append(ul);
  }

  // ── תוכן הספר: חלונית נפתחת מתחת לשם הספר — ניווט פנימי ──
  function toggleToc() {
    const pop = $('#toc-pop');
    if (!pop.hidden) { closeToc(); return; }
    const btn = $('#btn-toc');
    const r = btn.getBoundingClientRect();
    pop.style.top = `${r.bottom + 6}px`;
    pop.style.left = 'auto';
    pop.style.right = `${Math.max(8, window.innerWidth - r.right)}px`;
    renderToc(pop);
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    const c = pop.querySelector('[aria-current="true"]');
    if (c) c.scrollIntoView({ block: 'center' });
  }
  function closeToc() {
    const pop = $('#toc-pop');
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    $('#btn-toc').setAttribute('aria-expanded', 'false');
  }
  function renderToc(pop) {
    pop.replaceChildren();
    if (state.kind === 'pdf') return renderPdfToc(pop);
    const heads = state.base ? state.base.heads : [];
    const filter = el('input', { class: 'input', type: 'search', placeholder: 'סינון הכותרות…', 'aria-label': 'סינון הכותרות' });
    const list = el('div', { class: 'toc-list' });
    pop.append(el('div', { class: 'toc-head' }, [el('strong', { text: state.title }), filter]), list);
    if (!heads.length) { list.append(el('p', { class: 'side-hint', text: 'אין כותרות בספר זה.' })); return; }
    buildHeadsList(filter, list, (h) => { closeToc(); jumpTo(h.line, true); });
  }
  // ══ חיפוש בספר הזה — בלשון הספר ובכתיבות המשתמש (שורת החיפוש המקומית ולשונית «בספר») ══
  const FIND_SCOPES = [['all', 'הכל'], ['base', 'במסמך'], ['comm', 'בפירוש']];
  function baseNorm(i) {
    const b = state.base;
    if (!b._norm) b._norm = [];
    let v = b._norm[i];
    if (v === undefined) { const p = b.parsed[i]; v = b._norm[i] = p ? T.norm(p.text) : ''; }
    return v;
  }
  /** scope: all · base (לשון הספר) · comm (הכתיבות). מחזיר [{ line, col: base|a|b, text }] לפי סדר הספר. */
  function searchBook(q, scope) {
    const nq = T.norm(q);
    if (!nq || !state.work) return [];
    const hits = [];
    if (state.kind === 'pdf') {
      if (scope === 'base') return [];
      for (const col of ['a', 'b']) for (const n of notesOf(col)) {
        const t = T.htmlToText(n.html);
        if (T.norm(t).includes(nq)) hits.push({ line: n.page, col, text: t, y: n.y || 0 });
      }
      return hits.sort((x, y) => x.line - y.line || x.y - y.y);
    }
    if (!state.base) return [];
    const parsed = state.base.parsed;
    const ents = state.work.entries;
    for (let i = 0; i < parsed.length; i++) {
      if (scope !== 'comm' && parsed[i] && baseNorm(i).includes(nq)) hits.push({ line: i, col: 'base', text: parsed[i].text });
      if (scope === 'base') continue;
      for (const col of ['a', 'b']) {
        const e = ents[col][i];
        if (!entryHas(e)) continue;
        const t = T.htmlToText(entryFullHtml(e));
        if (T.norm(t).includes(nq)) hits.push({ line: i, col, text: t });
      }
    }
    return hits;
  }
  const FOLD_FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  /** קטע קצר סביב ההתאמה, בלי ניקוד, וההתאמה מסומנת. */
  function hitSnippet(text, q) {
    const plain = String(text || '').replace(/[֑-ֽֿ-ׇ]/g, '').replace(/־/g, '-').replace(/\s+/g, ' ').trim();
    const words = T.words(q);
    const fold = (s) => s.replace(/[ךםןףץ]/g, (c) => FOLD_FIN[c]);
    const fp = fold(plain);
    const at = words.length ? fp.indexOf(words[0]) : -1;
    const from = Math.max(0, (at < 0 ? 0 : at) - 50);
    const cut = plain.slice(from, from + 150);
    const frag = document.createDocumentFragment();
    if (from > 0) frag.append('…');
    const fc = fold(cut);
    let pos = 0;
    const marks = [];
    for (const w of words) { let k = fc.indexOf(w); while (k >= 0) { marks.push([k, k + w.length]); k = fc.indexOf(w, k + w.length); } }
    marks.sort((a, b) => a[0] - b[0]);
    for (const [s, e] of marks) { if (s < pos) continue; frag.append(cut.slice(pos, s), el('mark', { text: cut.slice(s, e) })); pos = e; }
    frag.append(cut.slice(pos));
    if (from + 150 < plain.length) frag.append('…');
    return frag;
  }
  const hitPlace = (h) => {
    const where = h.col === 'base' ? 'בספר' : (h.col === 'b' ? ((state.work.titles && state.work.titles.b) || 'מדור ב') : 'בפירוש');
    const loc = state.kind === 'pdf' ? 'עמוד ' + h.line : (locLabel(h.line) || 'פסקה ' + (h.line + 1));
    return `${loc} · ${where}`;
  };
  /** אלמנט התא שבו ההתאמה (אחרי שהמקטע נבנה). */
  function hitCell(h) {
    if (state.kind === 'pdf') return document.querySelector(`.row[data-line="${h.line}"] .pdf-margin.c${h.col}`);
    if (h.col === 'base') return document.querySelector(`.row[data-line="${h.line}"] > .cell.base, .h-row[data-line="${h.line}"] .h-text`);
    return document.querySelector(`.cell.comm.c${h.col}[data-line="${h.line}"]`);
  }
  /** טווחי ההתאמה בתוך אלמנט — לפי אותו נרמול (בלי ניקוד, סופיות כרגילות, פיסוק כרווח). */
  function matchRanges(root, q) {
    const nq = T.norm(q);
    if (!root || !nq) return [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let str = ''; const map = []; let sp = true;
    for (let nd = walker.nextNode(); nd; nd = walker.nextNode()) {
      if (nd.parentElement && nd.parentElement.closest('.edbar, .imp-label, button')) continue;
      const v = nd.nodeValue;
      for (let k = 0; k < v.length; k++) {
        let c = v[k];
        if (c >= '֑' && c <= 'ׇ') { if (c !== '־') continue; c = ' '; }
        c = FOLD_FIN[c] || c;
        if (!/[א-תa-zA-Z0-9]/.test(c)) { if (sp) continue; str += ' '; map.push([nd, k]); sp = true; continue; }
        str += c; map.push([nd, k]); sp = false;
      }
    }
    const out = [];
    let at = str.indexOf(nq);
    while (at >= 0 && out.length < 200) {
      const a = map[at]; const b = map[at + nq.length - 1];
      const r = document.createRange();
      r.setStart(a[0], a[1]); r.setEnd(b[0], b[1] + 1);
      out.push(r);
      at = str.indexOf(nq, at + nq.length);
    }
    return out;
  }
  const canHighlight = () => typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight === 'function';
  function clearFindMarks() { if (canHighlight()) { CSS.highlights.delete('chelki-find'); CSS.highlights.delete('chelki-find-cur'); } }
  /** מסמן את כל ההתאמות שבמקטעים הבנויים, ואת הנוכחית בגוון עמוק יותר. */
  function paintFind(hits, q, cur) {
    if (!canHighlight()) return;
    const all = []; let curR = [];
    const seen = new Set();
    const curCell = cur ? hitCell(cur) : null;
    for (const h of hits) {
      const c = hitCell(h);
      if (!c || seen.has(c) || c.classList.contains('editing')) continue;
      seen.add(c);
      const rs = matchRanges(c, q);
      if (c === curCell) { curR = rs.slice(0, 1); all.push(...rs.slice(1)); } else all.push(...rs);
      if (all.length > 600) break;
    }
    CSS.highlights.set('chelki-find', new Highlight(...all));
    CSS.highlights.set('chelki-find-cur', new Highlight(...curR));
  }
  function gotoHit(h, hits, q) {
    if (!h) return;
    if (state.kind === 'pdf') jumpToPage(h.line, false); else jumpTo(h.line, false);
    requestAnimationFrame(() => {
      const c = hitCell(h);
      if (c) {
        const r = matchRanges(c, q)[0];
        const box = (r && r.getBoundingClientRect()) || c.getBoundingClientRect();
        const content = $('#content');
        const cr = content.getBoundingClientRect();
        if (box.top < cr.top + 60 || box.bottom > cr.bottom - 20) content.scrollTop += box.top - cr.top - cr.height / 3;
        c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
      }
      paintFind(hits, q, h);
    });
  }

  // ── שורת החיפוש המקומית (Ctrl+F): במסמך · בפירוש · בשניהם ──
  const find = { hits: [], idx: -1, q: '', scope: 'all', timer: null };
  const findOpen = () => { const f = $('#findbar'); return !!f && !f.hidden; };
  function openFind() {
    if (!state.work) { toast('פתח ספר כדי לחפש בו.'); return; }
    const bar = $('#findbar');
    bar.hidden = false;
    $('#btn-find').setAttribute('aria-pressed', 'true');
    const inp = bar.querySelector('input');
    const sel = window.getSelection();
    const picked = sel && !sel.isCollapsed && !state.editing ? sel.toString().trim() : '';
    if (picked && picked.length < 60) { inp.value = picked; runFind(); }
    inp.focus(); inp.select();
  }
  function closeFind() {
    const bar = $('#findbar');
    if (bar) bar.hidden = true;
    const b = $('#btn-find');
    if (b) b.setAttribute('aria-pressed', 'false');
    clearFindMarks();
    find.hits = []; find.idx = -1;
  }
  function buildFindbar() {
    const inp = el('input', { class: 'input', type: 'search', placeholder: 'חיפוש בספר הזה…', 'aria-label': 'חיפוש בספר הזה' });
    const count = el('span', { class: 'find-count', 'aria-live': 'polite' });
    const scope = el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'היכן לחפש' }, FIND_SCOPES.map(([k, l]) => el('button', { type: 'button', role: 'radio', 'data-k': k, 'aria-checked': String(k === find.scope), text: l, onclick: () => {
      find.scope = k;
      for (const b of scope.children) b.setAttribute('aria-checked', String(b.dataset.k === k));
      runFind(); inp.focus();
    } })));
    const nav = (d) => () => stepFind(d);
    inp.addEventListener('input', () => { clearTimeout(find.timer); find.timer = setTimeout(runFind, 220); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); clearTimeout(find.timer); if (find.q !== inp.value.trim()) runFind(); else stepFind(e.shiftKey ? -1 : 1); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFind(); }
    });
    return el('div', { id: 'findbar', class: 'findbar', hidden: true, role: 'search' }, [
      el('span', { class: 'find-ico', html: I.search }), inp, scope, count,
      el('button', { class: 'icon-btn sm', type: 'button', title: 'הקודם (Shift+Enter)', 'aria-label': 'הקודם', html: I.up, onclick: nav(-1) }),
      el('button', { class: 'icon-btn sm', type: 'button', title: 'הבא (Enter)', 'aria-label': 'הבא', html: I.down, onclick: nav(1) }),
      el('button', { class: 'icon-btn sm', type: 'button', title: 'סגירה (Esc)', 'aria-label': 'סגירת החיפוש', html: I.close, onclick: closeFind }),
    ]);
  }
  function runFind() {
    const bar = $('#findbar');
    const q = bar.querySelector('input').value.trim();
    find.q = q;
    find.hits = q ? searchBook(q, find.scope) : [];
    const count = bar.querySelector('.find-count');
    if (!q) { count.textContent = ''; clearFindMarks(); return; }
    if (!find.hits.length) { count.textContent = 'לא נמצא'; clearFindMarks(); return; }
    // ההתאמה הראשונה מן המקום הנוכחי והלאה
    const from = state.place || 0;
    const k = find.hits.findIndex((h) => h.line >= from);
    find.idx = k < 0 ? 0 : k;
    showFind();
  }
  function stepFind(d) {
    if (!find.hits.length) return;
    find.idx = (find.idx + d + find.hits.length) % find.hits.length;
    showFind();
  }
  function showFind() {
    $('#findbar .find-count').textContent = `${find.idx + 1} מתוך ${find.hits.length}`;
    gotoHit(find.hits[find.idx], find.hits, find.q);
  }

  // ── לשונית «בספר» בחלונית הניווט: עמודה לפי כותרות, ועמודה לחיפוש בתוכן הספר ובכתיבותיי ──
  function buildHeadsList(filter, list, onPick) {
    const heads = state.base ? state.base.heads : [];
    if (!heads.length) { list.append(el('p', { class: 'side-hint', text: 'אין כותרות בספר זה.' })); return; }
    const cur = state.place != null ? currentHeads(state.place) : [];
    const curLine = cur.length ? cur[cur.length - 1].line : -1;
    const minL = Math.min(...heads.map((h) => h.level));
    const draw = () => {
      const q = T.norm(filter.value);
      list.replaceChildren();
      for (const h of heads) {
        if (q && !h.norm.includes(q)) continue;
        const lvl = h.level - minL + 1;
        const btn = el('button', { class: 'toc-item', type: 'button', 'data-level': String(Math.min(lvl + 1, 4)), style: `padding-inline-start: ${0.45 + (lvl - 1) * 0.8}rem`, 'aria-current': h.line === curLine ? 'true' : null, text: h.text, onclick: () => onPick(h) });
        if (hasCommentIn(h.line, h.end)) btn.append(el('span', { class: 'dot', text: '●', title: 'יש כאן פירוש' }));
        list.append(btn);
      }
    };
    filter.addEventListener('input', draw);
    draw();
  }
  const bookNav = { q: '', scope: 'all' };
  function renderBookNav(pane) {
    if (!state.work) { pane.append(el('p', { class: 'side-hint', text: 'בחר ספר (בלשונית «פתוחים» או «ספרייה»), וכאן יופיעו כותרותיו וחיפוש בתוכנו ובכתיבותיך עליו.' })); return; }
    const colH = el('section', { class: 'bn-col', 'aria-label': 'לפי כותרות' });
    const colS = el('section', { class: 'bn-col', 'aria-label': 'חיפוש בספר ובכתיבותיי' });
    // עמודה א: כותרות
    colH.append(el('h3', { class: 'bn-title', text: 'לפי כותרות' }));
    if (state.kind === 'pdf') {
      const box = el('div', { class: 'bn-pdf' });
      colH.append(box);
      renderPdfToc(box);
    } else {
      const filter = el('input', { class: 'input', type: 'search', placeholder: 'סינון הכותרות…', 'aria-label': 'סינון הכותרות' });
      const list = el('div', { class: 'toc-list bn-list' });
      colH.append(filter, list);
      buildHeadsList(filter, list, (h) => jumpTo(h.line, true));
      const c = list.querySelector('[aria-current="true"]');
      if (c) requestAnimationFrame(() => c.scrollIntoView({ block: 'center' }));
    }
    // עמודה ב: חיפוש בתוכן הספר ובכתיבותיי
    colS.append(el('h3', { class: 'bn-title', text: 'חיפוש בספר ובכתיבותיי' }));
    const inp = el('input', { class: 'input', type: 'search', placeholder: 'מילה או צירוף…', 'aria-label': 'חיפוש בספר ובכתיבותיי' });
    inp.value = bookNav.q;
    const results = el('div', { class: 'bn-list bn-results' });
    const scopes = [['all', 'הכל'], ['base', 'בספר'], ['comm', 'בכתיבותיי']];
    let draw = null;
    const seg = el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'היכן לחפש' }, scopes.map(([k, l]) => el('button', { type: 'button', role: 'radio', 'data-k': k, 'aria-checked': String(k === bookNav.scope), text: l, onclick: () => {
      bookNav.scope = k;
      for (const b of seg.children) b.setAttribute('aria-checked', String(b.dataset.k === k));
      draw();
    } })));
    let timer = null;
    draw = () => {
      bookNav.q = inp.value.trim();
      results.replaceChildren();
      if (!bookNav.q) { results.append(el('p', { class: 'side-hint', text: state.kind === 'pdf' ? 'חיפוש בהערות שכתבת על קובץ זה.' : 'חיפוש בלשון הספר ובמה שכתבת עליו.' })); return; }
      const hits = searchBook(bookNav.q, bookNav.scope);
      results.append(el('p', { class: 'bn-count', text: hits.length === 1 ? 'תוצאה אחת' : hits.length ? `${hits.length > 300 ? 'מעל 300' : hits.length} תוצאות` : 'לא נמצא.' }));
      for (const h of hits.slice(0, 300)) {
        results.append(el('button', { class: 'sr-item bn-hit' + (h.col === 'base' ? '' : ' is-comm'), type: 'button', onclick: () => gotoHit(h, hits, bookNav.q) }, [
          el('span', { class: 'sr-place', text: hitPlace(h) }),
          el('span', { class: 'sr-text' }, [hitSnippet(h.text, bookNav.q)]),
        ]));
      }
    };
    inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 250); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(timer); draw(); } });
    colS.append(inp, seg, results);
    pane.append(el('div', { class: 'book-nav' }, [colH, colS]));
    draw();
  }

  // ══ עבודה: קובץ לכל ספר ══
  function fnv(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  const workKey = (bookId) => 'works/' + fnv(String(bookId)) + '.json';
  const newWork = (bookId, title) => ({ v: 1, bookId, title, layout: 'one', titles: { base: '', a: '', b: '' }, entries: { a: {}, b: {} }, sources: [], backup: null, created: Date.now(), updated: Date.now() });
  const snipOf = (i) => { const p = state.base && state.base.parsed[i]; return p && p.kind === 'p' ? T.norm(p.text).slice(0, 48) : ''; };
  const entryHas = (e) => !!e && (!T.isEmptyHtml(e.html) || Object.values(e.imp || {}).some((h) => !T.isEmptyHtml(h)));
  const entryFullHtml = (e) => (e ? (e.html || '') + Object.values(e.imp || {}).join('') : '');

  /** עוגנים שהוזזו (הספרייה התעדכנה): מחפש את ראש הפסקה סמוך למקום, ואחר כך בכל הספר. */
  function reconcile(work) {
    const base = state.base;
    let moved = 0; let lost = 0;
    for (const col of ['a', 'b']) {
      const out = {};
      for (const [k, e] of Object.entries(work.entries[col] || {})) {
        let ln = Number(k);
        if (e.snip && snipOf(ln) !== e.snip) {
          let found = -1;
          for (let d = 1; d < 400 && found < 0; d++) {
            if (ln - d >= 0 && snipOf(ln - d) === e.snip) found = ln - d;
            else if (ln + d < base.lines.length && snipOf(ln + d) === e.snip) found = ln + d;
          }
          if (found < 0) for (let i = 0; i < base.lines.length; i++) if (snipOf(i) === e.snip) { found = i; break; }
          if (found >= 0) { ln = found; moved++; } else { e.lost = true; lost++; }
        }
        if (ln >= base.lines.length) ln = base.lines.length - 1;
        if (out[ln]) { out[ln].html = (out[ln].html || '') + (e.html || ''); Object.assign(out[ln].imp = out[ln].imp || {}, e.imp || {}); } else out[ln] = e;
      }
      work.entries[col] = out;
    }
    if (moved || lost) toast(`עדכון מיקום: ${moved} פירושים הועברו למקומם${lost ? `; ${lost} לא נמצא מקומם המדויק (נשארו בשורתם)` : ''}.`, 6000);
    return moved > 0;
  }

  /** מדף הספר (categoryPath) — לסינון באוסף הכתיבות; נשמר בעבודה ובאינדקס. */
  async function rememberShelf(bookId, work) {
    if (work.cat || String(bookId).startsWith('file:')) return;
    const meta = await Host.bookMeta(bookId);
    if (meta && typeof meta.categoryPath === 'string' && state.work === work) {
      work.cat = meta.categoryPath;
      if (state.index[state.key]) { state.index[state.key].cat = work.cat; Host.save('works', state.index); }
    }
  }
  function computeCommented() {
    if (state.kind === 'pdf') { state.commented = pdfNotePages(); return; }
    const set = new Set();
    for (const col of ['a', 'b']) for (const [k, e] of Object.entries(state.work.entries[col])) if (entryHas(e)) set.add(Number(k));
    state.commented = [...set].sort((x, y) => x - y);
  }
  function hasCommentIn(from, to) {
    const arr = state.commented;
    let lo = 0; let hi = arr.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < from) lo = m + 1; else hi = m; }
    return lo < arr.length && arr[lo] < to;
  }
  /** תווית המקום: הכותרות שמעל השורה, בלי שם הספר. */
  function locLabel(lineNo) {
    if (!state.base) return '';
    return currentHeads(lineNo).map((h) => h.text).filter((x, k) => !(k === 0 && T.norm(x) === T.norm(state.title))).join(' · ');
  }
  function currentHeads(lineNo) {
    return state.base.heads.filter((h) => h.line <= lineNo && lineNo < h.end);
  }

  function markDirty() {
    state.dirty = true;
    state.work.updated = Date.now();
    $('#save-state').textContent = 'שומר…';
    $('#save-state').classList.add('dirty');
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(saveWork, 700);
  }
  async function saveWork() {
    clearTimeout(state.saveTimer);
    if (!state.work || !state.dirty) return;
    state.dirty = false;
    const ok = await Host.writeWork(state.key, state.work);
    computeCommented();
    const count = state.kind === 'pdf' ? pdfNoteCount() : state.commented.length;
    const prevIdx = state.index[state.key] || {};
    state.index[state.key] = { bookId: state.bookId, title: state.title, kind: state.kind, count, updated: state.work.updated, lastLine: state.place, cat: state.work.cat || prevIdx.cat || '' };
    scheduleSearchSync();
    await Host.save('works', state.index);
    const ss = $('#save-state');
    ss.textContent = ok ? 'נשמר ✓' : 'השמירה נכשלה';
    ss.classList.toggle('dirty', !ok);
    updateCount();
    if (!state.editing) Host.unsaved(false);
    maybeAutoBackup();
  }
  function flushAll() {
    if (state.editing) finishEdit(true);
    if (state.dirty) saveWork();
    maybeAutoBackup(true);
  }
  function updateCount() {
    if (state.kind === 'pdf') { const k = pdfNoteCount(); $('#count').textContent = k === 1 ? '· הערה אחת' : k ? `· ${k} הערות` : '· עדיין אין הערות'; return; }
    const n = state.commented.length;
    $('#count').textContent = state.work ? (n === 1 ? '· פסקה אחת עם פירוש' : n ? `· ${n} פסקאות עם פירוש` : '· עדיין אין פירוש') : '';
  }

  // ══ פתיחת ספר ══
  async function openBook(bookId, lineNo, title) {
    if (!bookId) return;
    closeToc();
    if (state.editing) finishEdit(true);
    if (state.dirty) await saveWork();
    const page = $('#page');
    const ticket = ++state.loading;
    const bar = el('i');
    page.replaceChildren(el('div', { class: 'status' }, [el('div', { text: `טוען את «${title || bookId}»…` }), el('div', { class: 'progress' }, bar)]));
    const lines = await Host.bookLines(bookId, (n) => { bar.style.width = `${Math.min(95, 8 + Math.log10(n + 1) * 15)}%`; });
    if (ticket !== state.loading) return;
    if (!lines || !lines.length) { page.replaceChildren(el('div', { class: 'status error', text: `לא ניתן לקרוא את «${title || bookId}». ייתכן שזהו ספר PDF או קובץ חיצוני.` })); return; }
    closePdf();
    state.kind = 'text';
    state.bookId = bookId;
    state.base = A.prepareBase(lines);
    const h1 = state.base.heads.find((h) => h.level === 1);
    state.title = title || (h1 && h1.text) || String(bookId);
    state.key = workKey(bookId);
    state.work = (await Host.readWork(state.key)) || newWork(bookId, state.title);
    state.work.entries = state.work.entries || { a: {}, b: {} };
    state.work.entries.a = state.work.entries.a || {};
    state.work.entries.b = state.work.entries.b || {};
    state.work.titles = state.work.titles || { base: '', a: '', b: '' };
    state.work.sources = state.work.sources || [];
    if (reconcile(state.work)) markDirty();
    rememberShelf(bookId, state.work);
    computeCommented();
    $('#book-name').textContent = state.title;
    $('#btn-toc').hidden = !state.base.heads.length;
    $('#save-state').textContent = '';
    updateCount();
    renderPage();
    const target = Number.isFinite(lineNo) ? Math.max(0, Math.min(lines.length - 1, lineNo)) : 0;
    jumpTo(target, target > 0);
    // אחרי טעינת הגופנים הפריסה משתנה — מיישרים שוב, אם הלומד עוד לא גלל בעצמו
    const t0 = Date.now();
    let userMoved = false;
    const mark = () => { userMoved = true; };
    $('#content').addEventListener('wheel', mark, { once: true, passive: true });
    $('#content').addEventListener('keydown', mark, { once: true });
    const settle = () => { if (!userMoved && state.bookId === bookId && Date.now() - t0 < 4000) jumpTo(target); };
    requestAnimationFrame(settle);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
    setTimeout(settle, 600);
    closeFind();
    if (['works', 'open', 'book'].includes(state.prefs.sideTab)) renderSide();
    Host.save('last', { bookId, line: target, title: state.title, kind: 'text' });
    autoSyncSources();
  }

  // ══ הדף ══
  function layoutClass() { return 'layout-' + (state.work.layout || 'one'); }
  function renderPage() {
    const page = $('#page');
    page.className = 'page ' + layoutClass();
    page.classList.toggle('only-commented', !!state.prefs.onlyCommented);
    page.replaceChildren();
    page.append(renderColHeads());
    if (state.observer) state.observer.disconnect();
    state.observer = new IntersectionObserver((ents) => {
      for (const en of ents) if (en.isIntersecting && en.target.classList.contains('pending')) fillBlock(en.target);
    }, { root: $('#content'), rootMargin: '1600px 0px' });
    const n = state.base.lines.length;
    for (let s = 0; s < n; s += BLOCK) {
      const e = Math.min(n, s + BLOCK);
      let nonEmpty = 0;
      for (let i = s; i < e; i++) if (state.base.parsed[i]) nonEmpty++;
      const b = el('div', { class: 'block pending', 'data-start': String(s), 'data-end': String(e), style: `height: ${Math.max(20, nonEmpty * 78)}px` });
      page.append(b);
      state.observer.observe(b);
    }
  }
  function renderColHeads() {
    const w = state.work;
    const head = (col, placeholder) => {
      const h = el('div', { class: 'colhead', contenteditable: 'plaintext-only', spellcheck: 'false', 'data-col': col, 'data-placeholder': placeholder, title: 'כותרת העמודה — לחץ לעריכה' });
      h.textContent = w.titles[col] || '';
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); h.blur(); } });
      h.addEventListener('blur', () => { const v = h.textContent.trim(); if (v !== (w.titles[col] || '')) { w.titles[col] = v; markDirty(); } });
      return h;
    };
    const lay = effLayout();
    const baseH = head('base', state.kind === 'pdf' ? 'המקום בעמוד' : state.title);
    const aH = head('a', 'כותרת הפירוש');
    const bH = head('b', 'כותרת המדור השני');
    const row = el('div', { class: 'colheads' });
    if (lay === 'both') row.append(aH, baseH, bH); else row.append(baseH, aH);
    return row;
  }
  function fillBlock(b) {
    const s = Number(b.dataset.start);
    const e = Number(b.dataset.end);
    const frag = document.createDocumentFragment();
    for (let i = s; i < e; i++) {
      const r = renderRow(i);
      if (r) frag.append(r);
    }
    b.replaceChildren(frag);
    b.classList.remove('pending');
    b.style.height = '';
    refreshHeadingFlags(b);
    if (state.observer) state.observer.unobserve(b);
  }
  function ensureBlock(lineNo) {
    const b = [...document.querySelectorAll('.block')].find((x) => Number(x.dataset.start) <= lineNo && lineNo < Number(x.dataset.end));
    if (b && b.classList.contains('pending')) fillBlock(b);
    return b;
  }
  function refreshHeadingFlags(scope) {
    for (const h of scope.querySelectorAll('.h-row')) {
      const ln = Number(h.dataset.line);
      const hd = state.base.heads.find((x) => x.line === ln);
      h.classList.toggle('no-comm-range', !(hd && hasCommentIn(hd.line, hd.end)));
    }
  }
  function renderRow(i) {
    const p = state.base.parsed[i];
    if (!p) return null;
    if (p.kind === 'h') return el('div', { class: 'h-row', 'data-line': String(i), 'data-level': String(p.level) }, el('div', { class: 'h-text', text: p.text }));
    const baseCell = el('div', { class: 'cell base', html: T.cleanBaseHtml(p.html) });
    if (state.prefs.baseBrackets) { const tmp = el('p'); tmp.innerHTML = baseCell.innerHTML; T.decorateBrackets(tmp); baseCell.innerHTML = tmp.innerHTML; }
    baseCell.addEventListener('click', () => setPlace(i, true));
    const ca = commCell('a', i);
    const cb = commCell('b', i);
    const row = el('div', { class: 'row', 'data-line': String(i) }, [baseCell, ca, cb]);
    const lay = state.work.layout || 'one';
    if (lay === 'both') row.replaceChildren(ca, baseCell, cb);
    row.classList.toggle('no-comm', !entryHas(state.work.entries.a[i]) && !entryHas(state.work.entries.b[i]));
    return row;
  }
  function commCell(col, i) {
    const cell = el('div', { class: `cell comm c${col}`, 'data-col': col, 'data-line': String(i) });
    fillComm(cell, col, i);
    cell.addEventListener('click', (e) => {
      if (e.target.closest('button') || cell.classList.contains('editing')) return;
      startEdit(cell, col, i);
    });
    return cell;
  }
  function decorate(div) {
    T.decorateDibur(div, state.prefs.dh.auto);
    T.decorateBrackets(div);
  }
  function fillComm(cell, col, i) {
    const e = state.work.entries[col][i];
    cell.replaceChildren();
    cell.classList.toggle('is-empty', !entryHas(e));
    cell.title = entryHas(e) ? '' : (col === 'a' ? 'הקש לכתיבת פירוש לפסקה זו' : 'הקש לכתיבה במדור השני');
    if (!e) return;
    if (!T.isEmptyHtml(e.html)) { const d = el('div', { html: e.html }); decorate(d); cell.append(...d.childNodes); }
    for (const [src, html] of Object.entries(e.imp || {})) {
      if (T.isEmptyHtml(html)) continue;
      const s = state.work.sources.find((x) => x.token === src);
      const d = el('div', { html });
      decorate(d);
      const adopt = el('button', { type: 'button', text: 'לעריכה', title: 'העבר קטע זה לפירוש הידני (לא יוחלף בסנכרון הבא)', onclick: () => {
        e.html = (e.html || '') + html;
        delete e.imp[src];
        fillComm(cell, col, i);
        markDirty();
      } });
      cell.append(el('div', { class: 'imp' }, [el('div', { class: 'imp-label' }, [el('span', { text: 'מן הקובץ «' + (s ? s.name : 'מיובא') + '»' }), adopt]), ...d.childNodes]));
    }
  }
  function refreshRow(i) {
    const row = document.querySelector(`.row[data-line="${i}"]`);
    if (!row) return;
    for (const col of ['a', 'b']) { const c = row.querySelector(`.c${col}`); if (c && !c.classList.contains('editing')) fillComm(c, col, i); }
    row.classList.toggle('no-comm', !entryHas(state.work.entries.a[i]) && !entryHas(state.work.entries.b[i]));
  }

  // ══ העורך ══
  const SIZES = [12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 32];
  /** custom (לספרי PDF): { html, save(html), close() } — במקום פירוש הפסקה. */
  function startEdit(cell, col, i, custom) {
    if (state.editing) finishEdit(true);
    const e = custom ? { html: custom.html } : state.work.entries[col][i];
    cell.classList.add('editing');
    cell.classList.remove('is-empty');
    const editor = el('div', { class: 'editor', contenteditable: 'true', spellcheck: 'true', 'aria-label': 'עריכת הפירוש' });
    editor.innerHTML = e && !T.isEmptyHtml(e.html) ? e.html : '<p><br></p>';
    const keep = (fn) => (ev) => { ev.preventDefault(); fn(ev); editor.focus(); };
    const cmd = (c, v) => { document.execCommand('styleWithCSS', false, false); document.execCommand(c, false, v); };
    const btn = (html, title, fn) => el('button', { type: 'button', html, title, 'aria-label': title, onmousedown: keep(fn) });
    const fontSel = el('select', { title: 'גופן', 'aria-label': 'גופן' }, [el('option', { value: '', text: 'גופן…' }), ...fontChoices().map(([v, l]) => el('option', { value: v, text: l, style: `font-family: '${v}'` }))]);
    fontSel.addEventListener('change', () => { if (fontSel.value) { editor.focus(); restoreSel(); cmd('fontName', fontSel.value); } fontSel.value = ''; });
    const sizeSel = el('select', { title: 'גודל', 'aria-label': 'גודל' }, [el('option', { value: '', text: 'גודל' }), ...SIZES.map((s) => el('option', { value: String(s), text: String(s) }))]);
    sizeSel.addEventListener('change', () => {
      if (sizeSel.value) {
        editor.focus(); restoreSel();
        cmd('fontSize', '7');
        for (const f of editor.querySelectorAll('font[size="7"]')) { const s = el('span', { style: `font-size: ${sizeSel.value}px` }); s.append(...f.childNodes); f.replaceWith(s); }
      }
      sizeSel.value = '';
    });
    let saved = null;
    const rememberSel = () => { const s = window.getSelection(); if (s.rangeCount && editor.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange(); };
    const restoreSel = () => { if (saved) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(saved); } };
    fontSel.addEventListener('mousedown', rememberSel);
    sizeSel.addEventListener('mousedown', rememberSel);
    const bar = el('div', { class: 'edbar', role: 'toolbar', 'aria-label': 'עיצוב' }, [
      fontSel, sizeSel, el('span', { class: 'sep' }),
      btn('<b>ב</b>', 'הדגשה (Ctrl+B)', () => cmd('bold')),
      btn('<i>נ</i>', 'נטוי (Ctrl+I)', () => cmd('italic')),
      btn('<u>ק</u>', 'קו תחתון (Ctrl+U)', () => cmd('underline')),
      el('span', { class: 'sep' }),
      btn(I.alignR, 'יישור לימין', () => cmd('justifyRight')),
      btn(I.alignJ, 'יישור לשני הצדדים', () => cmd('justifyFull')),
      btn(I.alignC, 'מרכוז', () => cmd('justifyCenter')),
      btn(I.alignL, 'יישור לשמאל', () => cmd('justifyLeft')),
      el('span', { class: 'sep' }),
      el('button', { type: 'button', class: 'dh-btn', text: 'ד"ה', title: 'דיבור המתחיל: סמן את המילים שנבחרו; בלי בחירה — ראש הפסקה עד המקף (לחיצה שנייה מבטלת)', onmousedown: keep(() => toggleDibur(editor)) }),
      btn(I.clear, 'ניקוי עיצוב', () => cmd('removeFormat')),
      el('span', { class: 'edbar-end' }, [
        el('button', { type: 'button', class: 'save-btn', text: 'שמור', title: 'שמירה, והעריכה נשארת פתוחה (Ctrl+S)', onmousedown: (ev) => { ev.preventDefault(); saveEdit(); editor.focus(); } }),
        el('button', { type: 'button', class: 'done', text: 'סיום', title: 'שמירה וסגירת העורך (Esc · Ctrl+Enter)', onmousedown: (ev) => { ev.preventDefault(); finishEdit(true); } }),
      ]),
    ]);
    cell.replaceChildren(bar, editor);
    document.execCommand('defaultParagraphSeparator', false, 'p');
    editor.addEventListener('input', () => { state.editDirty = true; Host.unsaved(true); });
    editor.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); finishEdit(true); }
      else if ((ev.key === 's' || ev.key === 'S' || ev.code === 'KeyS') && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); saveEdit(); }
    });
    editor.addEventListener('paste', (ev) => {
      const cd = ev.clipboardData;
      if (!cd) return;
      ev.preventDefault();
      const html = cd.getData('text/html');
      const clean = html ? T.sanitize(html) : T.textToHtml(cd.getData('text/plain'));
      document.execCommand('insertHTML', false, clean);
    });
    state.editing = { cell, col, line: i, editor, custom };
    state.editDirty = false;
    editor.focus();
    const sel = window.getSelection();
    sel.selectAllChildren(editor);
    sel.collapseToEnd();
    if (!custom) setPlace(i, false);
  }
  function toggleDibur(editor) {
    const sel = window.getSelection();
    if (!sel.rangeCount || !editor.contains(sel.anchorNode)) return;
    const range = sel.getRangeAt(0);
    const node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
    const inDh = node.closest('.dh');
    if (inDh && editor.contains(inDh)) { inDh.replaceWith(...inDh.childNodes); return; }
    if (!range.collapsed) {
      const span = el('span', { class: 'dh' });
      span.append(range.extractContents());
      range.insertNode(span);
      sel.removeAllRanges();
      return;
    }
    const p = node.closest('p') || editor.querySelector('p');
    if (!p) return;
    const mode = state.prefs.dh.auto && state.prefs.dh.auto !== 'none' ? state.prefs.dh.auto : 'dash';
    T.decorateDibur(p, mode);
    if (!p.querySelector('.dh')) T.decorateDibur(p, 'words3');
    for (const s of p.querySelectorAll('.dh-auto')) s.classList.remove('dh-auto');
    state.editDirty = true;
  }
  /** מכניס את לשון העורך אל העבודה (בלי לסגור את העורך). */
  function commitEdit(ed) {
    const { col, line: i, editor } = ed;
    const html = T.sanitize(editor.innerHTML);
    if (ed.custom) { ed.custom.save(html); return; }
    const entries = state.work.entries[col];
    const e = entries[i] || (entries[i] = {});
    if (T.isEmptyHtml(html)) delete e.html; else e.html = html;
    e.snip = snipOf(i);
    e.loc = locLabel(i);
    e.t = Date.now();
    delete e.lost;
    if (!entryHas(e) && !Object.keys(e.imp || {}).length) delete entries[i];
    markDirty();
  }
  /** «שמור»: שמירה מיידית — בעורך הפתוח (והוא נשאר פתוח), ובעבודה כולה. */
  async function saveNow() {
    const ed = state.editing;
    if (ed && state.editDirty) { commitEdit(ed); state.editDirty = false; }
    if (!state.work) return;
    if (!state.dirty) { const ss = $('#save-state'); ss.textContent = 'נשמר ✓'; ss.classList.remove('dirty'); flashSaved(); return; }
    await saveWork();
    flashSaved();
  }
  function saveEdit() { saveNow(); }
  function flashSaved() {
    for (const b of document.querySelectorAll('.save-btn')) { b.classList.add('saved'); setTimeout(() => b.classList.remove('saved'), 900); }
  }
  function finishEdit(save) {
    const ed = state.editing;
    if (!ed) return;
    state.editing = null;
    const { cell, col, line: i } = ed;
    if (ed.custom) {
      if (save && state.editDirty) commitEdit(ed);
      else Host.unsaved(false);
      ed.custom.close();
      return;
    }
    if (save && state.editDirty) commitEdit(ed);
    else Host.unsaved(false);
    cell.classList.remove('editing');
    fillComm(cell, col, i);
    computeCommented();
    refreshRow(i);
  }
  function onDocDown(e) {
    const ed = state.editing;
    if (ed && !ed.cell.contains(e.target)) finishEdit(true);
    const pop = $('#view-pop');
    if (pop && !pop.hidden && !pop.contains(e.target) && !(e.target.closest && e.target.closest('#btn-view'))) pop.hidden = true, $('#btn-view').setAttribute('aria-expanded', 'false');
    const tp = $('#toc-pop');
    if (tp && !tp.hidden && !tp.contains(e.target) && !(e.target.closest && e.target.closest('#btn-toc'))) closeToc();
  }

  // ══ המקום ══
  function jumpTo(lineNo, flash) {
    if (state.kind === 'pdf') { jumpToPage(lineNo, flash); return; }
    if (!state.base) return;
    ensureBlock(lineNo);
    let target = null;
    for (let k = lineNo; k >= 0 && !target; k--) target = document.querySelector(`[data-line="${k}"]`);
    if (!target) return;
    // מקטע קודם — כדי שהגלילה לא תקפוץ כשהוא נבנה
    ensureBlock(Math.max(0, lineNo - BLOCK));
    const content = $('#content');
    const heads = $('.colheads');
    content.scrollTop += target.getBoundingClientRect().top - content.getBoundingClientRect().top - (heads ? heads.offsetHeight : 0) - 8;
    setPlace(Number(target.dataset.line), false);
    if (flash) { target.classList.remove('flash'); void target.offsetWidth; target.classList.add('flash'); }
  }
  let scrollRaf = 0;
  function onScroll() {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      if (state.kind === 'pdf') { pdfOnScroll(); return; }
      const content = $('#content');
      const r = content.getBoundingClientRect();
      const heads = $('.colheads');
      const y = r.top + (heads ? heads.offsetHeight : 0) + 14;
      const base = document.querySelector('.row .cell.base');
      const x = base ? base.getBoundingClientRect().left + 20 : r.left + r.width / 2;
      const hit = document.elementFromPoint(x, y);
      const row = hit && hit.closest('[data-line]');
      if (row && row.closest('.page')) setPlace(Number(row.dataset.line), false);
    });
  }
  let placeTimer = null;
  function setPlace(lineNo, mark) {
    state.place = lineNo;
    const path = state.kind === 'pdf' ? ['עמוד ' + lineNo] : currentHeads(lineNo).map((h) => h.text);
    $('#subtitle').textContent = path.length ? path.join(' · ') : state.title;
    if (mark) {
      for (const r of document.querySelectorAll('.row.current')) r.classList.remove('current');
      const r = document.querySelector(`.row[data-line="${lineNo}"]`);
      if (r) r.classList.add('current');
    }
    clearTimeout(placeTimer);
    placeTimer = setTimeout(() => {
      Host.save('last', { bookId: state.bookId, line: lineNo, title: state.title, kind: state.kind });
      if (state.index[state.key]) { state.index[state.key].lastLine = lineNo; Host.save('works', state.index); }
    }, 900);
  }
  async function openInOtzaria() {
    if (!state.bookId) return;
    const ok = await Host.openAt(state.bookId, state.place || 0, state.kind === 'pdf');
    if (!ok) toast(Host.inOtzaria ? 'הפתיחה באוצריא לא הצליחה.' : 'מחוץ לאוצריא — אין קורא.');
  }

  // ══ תצוגה והגדרות ══
  function toggleView() {
    const pop = $('#view-pop');
    if (!pop.hidden) { pop.hidden = true; $('#btn-view').setAttribute('aria-expanded', 'false'); return; }
    renderView(pop);
    pop.hidden = false;
    $('#btn-view').setAttribute('aria-expanded', 'true');
  }
  function renderView(pop) {
    const p = state.prefs;
    const w = state.work;
    const fontSel = (val, onchange, emptyLabel) => {
      const s = el('select', { class: 'select' }, [el('option', { value: '', text: emptyLabel || 'כבאוצריא' }), ...fontChoices().map(([v, l]) => el('option', { value: v, text: l }))]);
      s.value = val || '';
      s.addEventListener('change', () => onchange(s.value));
      return s;
    };
    const sizeSel = (val, from, to, onchange) => {
      const s = el('select', { class: 'select' });
      for (let n = from; n <= to; n++) s.append(el('option', { value: String(n), text: String(n) }));
      s.value = String(val);
      s.addEventListener('change', () => onchange(Number(s.value)));
      return s;
    };
    const range = (val, min, max, onchange, unit) => {
      const v = el('span', { class: 'val', text: val + (unit || '') });
      const r = el('input', { type: 'range', min: String(min), max: String(max), value: String(val) });
      r.addEventListener('input', () => { v.textContent = r.value + (unit || ''); onchange(Number(r.value)); });
      return [r, v];
    };
    const radio = (name, val, cur, label, onchange) => {
      const i = el('input', { type: 'radio', name, value: val });
      i.checked = cur === val;
      i.addEventListener('change', () => { if (i.checked) onchange(val); });
      return el('label', {}, [i, label]);
    };
    const check = (cur, label, onchange) => {
      const i = el('input', { type: 'checkbox' });
      i.checked = !!cur;
      i.addEventListener('change', () => onchange(i.checked));
      return el('label', {}, [i, label]);
    };
    const upd = (fn) => (v) => { fn(v); applyPrefsCss(); savePrefs(); };
    const redraw = (fn) => (v) => { fn(v); applyPrefsCss(); savePrefs(); rerender(); };
    pop.replaceChildren(
      w ? el('fieldset', {}, [el('legend', { text: 'מדורי הפירוש (בספר זה)' }),
        radio('lay', 'one', w.layout || 'one', 'מדור אחד — לצד הספר', setLayout),
        radio('lay', 'both', w.layout, 'שני מדורים — מימין ומשמאל לספר', setLayout),
        radio('lay', 'below', w.layout, 'שני מדורים — לצד הספר ולמטה', setLayout),
        el('div', { class: 'row2' }, [el('span', { text: 'רוחב הפירוש' }), ...range(p.ratio, 30, 70, upd((v) => { p.ratio = v; }), '%')]),
        el('p', { class: 'hint', text: 'כותרות העמודות — בלחיצה על השורה שבראש הדף.' }),
      ]) : null,
      el('fieldset', {}, [el('legend', { text: 'ספר היסוד' }),
        el('div', { class: 'row2' }, [el('span', { text: 'גופן וגודל' }), fontSel(p.baseFont, upd((v) => { p.baseFont = v; })), sizeSel(p.baseSize, 14, 36, upd((v) => { p.baseSize = v; }))]),
        check(p.baseBrackets, 'הקטנת סוגריים גם בנוסח הספר', redraw((v) => { p.baseBrackets = v; })),
      ]),
      el('fieldset', {}, [el('legend', { text: 'הפירוש' }),
        el('div', { class: 'row2' }, [el('span', { text: 'גופן וגודל' }), fontSel(p.commFont, upd((v) => { p.commFont = v; })), sizeSel(p.commSize, 12, 30, upd((v) => { p.commSize = v; }))]),
        el('div', { class: 'row2' }, [el('span', { text: 'סוגריים עגולים ( )' }), ...range(p.round, 55, 100, upd((v) => { p.round = v; }), '%')]),
        el('div', { class: 'row2' }, [el('span', { text: 'סוגריים מרובעים [ ]' }), ...range(p.square, 55, 100, upd((v) => { p.square = v; }), '%')]),
      ]),
      el('fieldset', {}, [el('legend', { text: 'דיבור המתחיל — ברירת מחדל' }),
        el('div', { class: 'row2' }, [el('span', { text: 'זיהוי אוטומטי' }), (() => {
          const s = el('select', { class: 'select' }, [['none', 'אין — רק מה שסומן'], ['dash', 'עד המקף ( – )'], ['period', 'עד הנקודה / נקודתיים'], ['words3', 'שלוש המילים הראשונות']].map(([v, l]) => el('option', { value: v, text: l })));
          s.value = p.dh.auto;
          s.addEventListener('change', redraw(() => { p.dh.auto = s.value; }));
          return s;
        })()]),
        check(p.dh.bold, 'מודגש', upd((v) => { p.dh.bold = v; })),
        el('div', { class: 'row2' }, [el('span', { text: 'גופן' }), fontSel(p.dh.font, upd((v) => { p.dh.font = v; }), 'כגופן הפירוש')]),
        el('div', { class: 'row2' }, [el('span', { text: 'גודל' }), ...range(p.dh.scale, 80, 130, upd((v) => { p.dh.scale = v; }), '%')]),
        el('p', { class: 'hint', text: 'בעורך: «ד"ה» מסמן ידנית את המילים שנבחרו; סימון ידני גובר על הזיהוי האוטומטי.' }),
      ]),
      el('fieldset', {}, [el('legend', { text: 'בפתיחת התוסף' }),
        radio('st', 'reader', p.startup, 'הספר שפתוח בקורא, במקום שבו הלומד אוחז', upd((v) => { p.startup = v; })),
        radio('st', 'last', p.startup, 'המקום האחרון בתוסף', upd((v) => { p.startup = v; })),
      ]),
    );
  }
  function setLayout(v) {
    if (!state.work) return;
    state.work.layout = v;
    markDirty();
    rerender();
  }
  function rerender() {
    if (state.kind === 'pdf') { renderPdf(); return; }
    if (!state.base) return;
    const at = state.place;
    renderPage();
    if (at != null) jumpTo(at);
  }

  // ══ חלוניות (ייבוא · גיבוי · אודות) ══
  function closeOverlays() {
    for (const n of document.querySelectorAll('.overlay-scrim, .overlay-panel')) n.remove();
    const pop = $('#view-pop');
    if (pop) { pop.hidden = true; $('#btn-view').setAttribute('aria-expanded', 'false'); }
  }
  function overlay(title, bodyNodes, footNodes) {
    closeOverlays();
    const scrim = el('div', { class: 'overlay-scrim', onclick: closeOverlays });
    const panel = el('div', { class: 'overlay-panel', role: 'dialog', 'aria-label': title }, [
      el('div', { class: 'overlay-head' }, [el('h2', { text: title }), el('button', { class: 'btn', type: 'button', text: 'סגירה', onclick: closeOverlays })]),
      el('div', { class: 'overlay-body' }, bodyNodes),
      footNodes ? el('div', { class: 'overlay-foot' }, footNodes) : null,
    ]);
    document.body.append(scrim, panel);
    return panel;
  }

  // ── ייבוא ──
  const FILE_EXT = ['docx', 'txt', 'md', 'html', 'htm'];
  async function readSource(token, name) {
    const bytes = await Host.fileBytes(token);
    if (!bytes) throw new Error('הקובץ אינו נגיש (נמחק או הועבר?)');
    const ext = (/\.([a-z0-9]+)$/i.exec(name || '') || [])[1] || '';
    const crc = window.ChelkiZip.crc32(new Uint8Array(bytes));
    if (/^docx$/i.test(ext)) return { paras: await D.readDocx(bytes), crc };
    if (/^doc$/i.test(ext)) throw new Error('קובץ ‎.doc‎ ישן אינו נתמך — שמור אותו בוורד כ‎.docx');
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) { text = new TextDecoder('windows-1255').decode(bytes); }
    return { paras: D.readPlain(text, /^html?$/i.test(ext) ? 'html' : /^md$/i.test(ext) ? 'md' : 'txt'), crc };
  }
  function applyImport(token, col, groups) {
    for (const c of ['a', 'b']) {
      for (const [k, e] of Object.entries(state.work.entries[c])) {
        if (e.imp && e.imp[token] != null) { delete e.imp[token]; if (!entryHas(e) && !Object.keys(e.imp).length) delete state.work.entries[c][k]; }
      }
    }
    for (const [ln, htmls] of groups) {
      const entries = state.work.entries[col];
      const e = entries[ln] || (entries[ln] = {});
      e.imp = e.imp || {};
      e.imp[token] = htmls.join('');
      e.snip = snipOf(ln);
      e.loc = locLabel(ln);
      e.t = Date.now();
    }
  }
  function placeLabel(ln) {
    if (ln == null) return '—';
    const path = currentHeads(ln).map((h) => h.text);
    const p = state.base.parsed[ln];
    const w = p && p.kind === 'p' ? p.text.replace(/[^א-ת֑-ׇ\s"'׳״-]/g, ' ').split(/\s+/).filter((x) => x && !/^[א-ת]{1,2}$/.test(x)).slice(0, 4).join(' ') : '';
    return (path.length ? path[path.length - 1] : '') + (w ? ` · «${w}…»` : '');
  }
  const METHOD = { heading: ['כותרת', ''], ref: ['ציון', ''], dibur: ['דיבור', 'dibur'], marker: ['אות', ''], continue: ['המשך', ''], none: ['לא עוגן', 'none'] };

  function openImport() {
    if (state.kind === 'pdf') { toast('ייבוא מקובץ — לספרי טקסט. בספר PDF ההערות נכתבות במקום, מול הגובה בעמוד.', 5000); return; }
    if (!state.work) { toast('בחר תחילה ספר יסוד.'); return; }
    const list = el('ul', { class: 'files' });
    const refreshList = () => {
      list.replaceChildren();
      if (!state.work.sources.length) list.append(el('li', {}, el('span', { class: 'fmeta', text: 'אין קבצים מקושרים לספר זה.' })));
      for (const s of state.work.sources) {
        const auto = el('input', { type: 'checkbox', title: 'סנכרון אוטומטי בכל פתיחה' });
        auto.checked = !!s.auto;
        auto.addEventListener('change', () => { s.auto = auto.checked; markDirty(); });
        list.append(el('li', {}, [
          el('span', { class: 'fname', text: s.name }),
          el('span', { class: 'fmeta', text: `${s.col === 'b' ? 'מדור ב' : 'מדור א'} · ${s.count || 0} פסקאות · ${s.synced ? hebDate(s.synced) : ''}` }),
          el('label', { class: 'fmeta' }, [auto, 'אוטומטי']),
          el('button', { class: 'btn', type: 'button', text: 'סנכרון', onclick: () => prepare(s.token, s.name, s) }),
          el('button', { class: 'btn', type: 'button', text: 'ניתוק', title: 'מסיר את הקובץ ואת התוכן שיובא ממנו', onclick: () => {
            applyImport(s.token, s.col, []);
            state.work.sources = state.work.sources.filter((x) => x !== s);
            computeCommented(); markDirty(); rerender(); refreshList();
          } }),
        ]));
      }
    };
    const area = el('div');
    const addBtn = el('button', { class: 'btn primary', type: 'button', text: 'הוספת קובץ…', onclick: async () => {
      const f = await Host.pickFile(FILE_EXT, 'read');
      if (!f) return;
      if (f.error) { toast('בחירת הקובץ נכשלה: ' + ((f.error && f.error.message) || f.error.code || '')); return; }
      prepare(f.token, f.name, null);
    } });

    async function prepare(token, name, existing) {
      area.replaceChildren(el('p', { class: 'small', text: `קורא את «${name}» ומעגן…` }));
      let src;
      try { src = await readSource(token, name); } catch (e) { area.replaceChildren(el('p', { class: 'status error', text: String(e.message || e) })); return; }
      const opts = { col: existing ? existing.col : 'a', useHeadings: existing ? existing.useHeadings !== false : true, useDibur: existing ? existing.useDibur !== false : true };
      const draw = () => {
        const res = A.anchorDocument(state.base, src.paras, { useHeadings: opts.useHeadings, useDibur: opts.useDibur });
        const st = res.stats;
        const colSel = el('select', { class: 'select' }, [el('option', { value: 'a', text: 'מדור א' }), el('option', { value: 'b', text: 'מדור ב' })]);
        colSel.value = opts.col;
        colSel.addEventListener('change', () => { opts.col = colSel.value; });
        const ch = (k, label) => { const i = el('input', { type: 'checkbox' }); i.checked = opts[k]; i.addEventListener('change', () => { opts[k] = i.checked; draw(); }); return el('label', {}, [i, label]); };
        const tbody = el('tbody');
        for (const it of res.items.slice(0, 1500)) {
          const [lbl, cls] = METHOD[it.method];
          tbody.append(el('tr', { class: `m-${it.method}${it.isHeading ? ' is-h' : ''}` }, [
            el('td', { class: 'txt', text: it.text.length > 110 ? it.text.slice(0, 110) + '…' : it.text }),
            el('td', { class: 'place', text: placeLabel(it.anchor) }),
            el('td', {}, el('span', { class: 'tag ' + cls, text: lbl })),
          ]));
        }
        area.replaceChildren(
          el('h3', { text: name }),
          el('div', { class: 'field-row' }, [el('label', {}, ['להכניס אל', colSel]), ch('useHeadings', 'עיגון לפי כותרות וציונים'), ch('useDibur', 'עיגון לפי דיבור המתחיל')]),
          el('div', { class: 'stats' }, [
            el('span', { class: 'tag', text: `${res.items.length} פסקאות` }),
            el('span', { class: 'tag', text: `כותרות וציונים: ${st.heading + st.ref}` }),
            el('span', { class: 'tag dibur', text: `דיבור המתחיל: ${st.dibur}` }),
            st.marker ? el('span', { class: 'tag', text: `אות בראש הפסקה: ${st.marker}` }) : null,
            el('span', { class: 'tag', text: `המשך לקודמת: ${st.continue}` }),
            st.none ? el('span', { class: 'tag none', text: `לא עוגנו: ${st.none} (ייכנסו לפסקה הראשונה)` }) : null,
          ]),
          el('div', { class: 'field-row' }, [
            el('button', { class: 'btn primary', type: 'button', text: existing ? 'עדכון מן הקובץ' : 'החלה', onclick: () => {
              const items = res.items.map((it) => (it.anchor == null ? Object.assign({}, it, { anchor: firstParagraph() }) : it));
              const groups = A.groupByAnchor(items, false);
              applyImport(token, opts.col, groups);
              const rec = existing || { token, name, auto: true };
              Object.assign(rec, { col: opts.col, useHeadings: opts.useHeadings, useDibur: opts.useDibur, synced: Date.now(), count: items.length, crc: src.crc });
              if (!existing) state.work.sources.push(rec);
              computeCommented(); markDirty(); rerender(); refreshList();
              area.replaceChildren(el('p', { text: `נקלטו ${items.length} פסקאות אל ${groups.size} מקומות בספר.` }));
              toast('הייבוא הושלם.');
            } }),
            el('span', { class: 'small', text: 'הייבוא אינו נוגע בפירוש שכתבת ידנית; בסנכרון חוזר מוחלף רק מה שבא מקובץ זה.' }),
          ]),
          el('table', { class: 'preview' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'הפסקה במסמך' }), el('th', { text: 'מקומה בספר' }), el('th', { text: 'לפי' })])), tbody]),
        );
      };
      draw();
    }

    overlay('ייבוא הערות מקובץ', [
      el('p', { text: 'קובץ הערות רציפות הסדורות לפי הספר (וורד ‎.docx, טקסט ‎.txt, ‎.md או ‎.html) — כל פסקה מעוגנת למקומה בספר היסוד: לפי כותרות («פרק ג», «סימן יב סעיף ד», כותרות תוכן), או לפי «דיבור המתחיל» — כשהפסקה פותחת בציטוט מלשון הספר, לפי סדרו.' }),
      el('p', { class: 'small', text: 'אוצריא מתירה לתוסף לגשת רק לקבצים שהלומד בוחר בעצמו; לכן «התיקייה הייעודית» היא רשימת הקבצים המקושרים לספר — כל קובץ נבחר פעם אחת, ונקרא מחדש בכל פתיחה (סנכרון אוטומטי) או בלחיצה. עריכה בוורד ושמירה — והתוסף יתעדכן.' }),
      el('h3', { text: 'הקבצים המקושרים לספר זה' }), list,
      el('div', { class: 'field-row' }, addBtn),
      area,
    ]);
    refreshList();
  }
  function firstParagraph() {
    const i = state.base.parsed.findIndex((p) => p && p.kind === 'p');
    return i < 0 ? 0 : i;
  }
  async function autoSyncSources() {
    const work = state.work;
    for (const s of work.sources || []) {
      if (!s.auto) continue;
      try {
        const src = await readSource(s.token, s.name);
        if (state.work !== work) return;
        if (src.crc === s.crc) continue;
        const res = A.anchorDocument(state.base, src.paras, { useHeadings: s.useHeadings !== false, useDibur: s.useDibur !== false });
        const items = res.items.map((it) => (it.anchor == null ? Object.assign({}, it, { anchor: firstParagraph() }) : it));
        applyImport(s.token, s.col, A.groupByAnchor(items, false));
        Object.assign(s, { synced: Date.now(), count: items.length, crc: src.crc });
        computeCommented(); markDirty(); rerender();
        toast(`עודכן מן הקובץ «${s.name}».`);
      } catch (e) { /* קובץ שאינו נגיש — נשאר התוכן הקודם */ }
    }
  }

  // ── גיבוי לוורד ──
  function exportModel(scope) {
    if (state.kind === 'pdf') return pdfExportModel();
    const base = state.base;
    const w = state.work;
    computeCommented();
    const headLines = base.heads.map((h) => h.line);
    const segOf = (ln) => {
      let s = -1; let e = base.lines.length;
      for (const hl of headLines) { if (hl <= ln) s = hl; else { e = hl; break; } }
      return [s, e];
    };
    const segs = new Map();
    for (const ln of state.commented) {
      const [s, e] = segOf(ln);
      if (!segs.has(s)) segs.set(s, { s, e, lines: [] });
      segs.get(s).lines.push(ln);
    }
    const sections = [];
    for (const seg of [...segs.values()].sort((x, y) => x.s - y.s)) {
      // שם הספר (כותרת ראשונה) כבר בראש הקובץ — אינו חוזר בכל מקטע
      const path = currentHeads(seg.lines[0]).map((h) => h.text).filter((t, k) => !(k === 0 && T.norm(t) === T.norm(state.title)));
      const rows = [];
      const take = scope === 'only' ? seg.lines : (() => { const out = []; for (let i = seg.s + 1; i < seg.e; i++) if (base.parsed[i] && base.parsed[i].kind === 'p') out.push(i); return out; })();
      for (const i of take) rows.push({ baseHtml: base.parsed[i].html, a: entryFullHtml(w.entries.a[i]), b: entryFullHtml(w.entries.b[i]) });
      sections.push({ path, rows });
    }
    return Object.assign(textExportFrame(), {
      layout: w.layout || 'one', hasB: (w.layout || 'one') !== 'one',
      colTitles: exportColTitles(w, state.title),
      sections,
    });
  }
  /** כותרות הטורים בייצוא — כפי שקבע הכותב בראש העמודות במסך: שם ספר המקור ושם הפירוש.
      לא נקבע שם לפירוש — «חלקי בתורה» (ולא כותרת סתמית). */
  const COMM_FALLBACK = 'חלקי בתורה';
  function exportColTitles(work, bookTitle) {
    const t = (work && work.titles) || {};
    return { base: t.base || bookTitle, a: t.a || COMM_FALLBACK, b: t.b || (t.a ? '' : COMM_FALLBACK + ' — מדור ב') };
  }
  /** מה שמשותף לגיבוי של ספר טקסט ושל PDF: כותרת הקובץ, הגופנים והקישוט. */
  function textExportFrame() {
    const p = state.prefs;
    const w = state.work || { titles: {} };
    return {
      title: 'חלקי בתורה', tagline: 'חידושים וביאורים, הערות וסיכומים · ' + hebDate(), bookTitle: (state.kind === 'pdf' ? '' : w.titles.base) || state.title,
      style: {
        baseFont: wordFont(p.baseFont, 'FrankRuehl'), basePx: (13 / 0.75) * (p.baseSize / 22),
        commFont: wordFont(p.commFont, 'David'), commPx: (11 / 0.75) * (p.commSize / 17),
        headFont: 'FrankRuehl', dh: { bold: p.dh.bold, font: p.dh.font ? wordFont(p.dh.font) : '', sizePct: p.dh.scale },
        roundPct: p.round, squarePct: p.square,
      },
      decorate,
    };
  }
  async function runBackup(opts) {
    const o = opts || {};
    if (!state.work) return false;
    if (state.editing) finishEdit(true);
    computeCommented();
    if (!state.commented.length) { if (!o.silent) toast('אין עדיין פירוש לגבות.'); return false; }
    const scope = state.prefs.backup.scope || 'range';
    const bytes = D.buildDocx(exportModel(scope));
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const target = o.saveAs ? null : state.work.backup && state.work.backup.token;
    if (!target && o.silent) return false;
    let res = await Host.writeUserFile(blob, exportFileName(state.title, true), target);
    if (res.error && target && !o.silent) res = await Host.writeUserFile(blob, exportFileName(state.title, true), null);
    if (res.cancelled) return false;
    if (res.error) { if (!o.silent) toast('הגיבוי נכשל: ' + ((res.error && (res.error.message || res.error.code)) || '')); return false; }
    state.work.backup = { token: res.token, name: res.name, at: Date.now() };
    state.lastBackup = Date.now();
    state.dirty = true;
    await saveWorkQuiet();
    if (!o.silent) toast(`נשמר הגיבוי: ${res.name}`);
    return true;
  }
  async function saveWorkQuiet() { state.dirty = false; await Host.writeWork(state.key, state.work); }
  let backupBusy = false;
  async function maybeAutoBackup(force) {
    const b = state.prefs.backup;
    if (!b.auto || backupBusy || !state.work || !state.work.backup || !state.work.backup.token) return;
    const last = Math.max(state.lastBackup, state.work.backup.at || 0);
    if (state.work.updated <= last) return;
    if (!force && Date.now() - last < (b.minutes || 10) * 60000) return;
    backupBusy = true;
    try { await runBackup({ silent: true }); } finally { backupBusy = false; }
  }
  function openBackup() {
    if (!state.work) { toast('בחר תחילה ספר יסוד.'); return; }
    const b = state.prefs.backup;
    const tgt = state.work.backup;
    const auto = el('input', { type: 'checkbox' });
    auto.checked = !!b.auto;
    auto.addEventListener('change', () => { b.auto = auto.checked; savePrefs(); });
    const mins = el('select', { class: 'select' }, [1, 5, 10, 20, 30, 60].map((m) => el('option', { value: String(m), text: m === 1 ? 'בכל שמירה' : `כל ${m} דקות` })));
    mins.value = String(b.minutes || 10);
    mins.addEventListener('change', () => { b.minutes = Number(mins.value); savePrefs(); });
    const scope = el('select', { class: 'select' }, [el('option', { value: 'range', text: 'טווח כותרת המשנה שיש עליה פירוש' }), el('option', { value: 'only', text: 'רק הפסקאות שיש עליהן פירוש' })]);
    scope.value = b.scope || 'range';
    scope.addEventListener('change', () => { b.scope = scope.value; savePrefs(); });
    overlay('גיבוי לוורד', [
      el('p', { text: 'קובץ וורד מעוצב, מימין לשמאל: לכל כותרת שיש תחתיה פירוש — טבלה שקופה, פסקת הספר מול פסקאות הפירוש, בגופנים ובגדלים שנבחרו, עם הדגשת הדיבור המתחיל והקטנת הסוגריים.' }),
      el('p', { class: 'small', text: 'כדי שלא להעתיק את הספר כולו, נכתב מנוסח הספר רק הטווח שבין הכותרות שיש בו פירוש.' }),
      el('h3', { text: 'קובץ הגיבוי' }),
      el('p', { text: tgt ? `«${tgt.name}» — גובה לאחרונה ${hebDate(tgt.at)}` : 'טרם נבחר קובץ. «גיבוי לקובץ…» יפתח חלון שמירה: בחר תיקייה ושם — ומכאן ואילך הגיבוי ייכתב לשם בלי לשאול.' }),
      el('div', { class: 'field-row' }, [el('label', {}, ['מה נכתב', scope])]),
      el('div', { class: 'field-row' }, [el('label', {}, [auto, 'גיבוי אוטומטי']), mins]),
    ], [
      tgt ? el('button', { class: 'btn primary', type: 'button', text: 'גבה עכשיו', onclick: async () => { if (await runBackup({})) openBackup(); } }) : null,
      el('button', { class: tgt ? 'btn' : 'btn primary', type: 'button', text: tgt ? 'גיבוי לקובץ אחר…' : 'גיבוי לקובץ…', onclick: async () => { if (await runBackup({ saveAs: true })) openBackup(); } }),
    ]);
  }

  function openAbout() {
    overlay('אודות «חלקי בתורה»', [
      el('p', { text: 'חידושים וביאורים, הערות וסיכומים — ממה שזיכני חונן הדעת המלמד תורה לעמו ישראל.' }),
      el('p', { text: 'התוסף מאפשר ללומד לכתוב את הערותיו כפירוש רציף על ספר היסוד, ולא כהערות מקומיות בלבד: מול כל פסקה בספר — פסקה או פסקאות של פירוש, בטקסט מעוצב, במדור אחד או בשניים, לצד הספר כבצורת הדף.' }),
      el('h3', { text: 'בקצרה' }),
      el('p', { text: '· הקשה על השוליים שלצד פסקה — כתיבה; «סיום» או Esc — שמירה. · בחירת ספר: מן הספרים הפתוחים באוצריא, מאילן הספרייה, מעבודותיי; הכפתור «חלקי בתורה» בסרגל הקורא פותח את הספר במקום שבו אתה אוחז. · ייבוא מקובץ וורד או טקסט, עם עיגון לפי כותרות ודיבור המתחיל. · גיבוי לוורד, חד-פעמי או אוטומטי.' }),
      el('p', { class: 'small', text: 'הפירוש נשמר במחשבך בלבד — במרחב הפרטי של התוסף (נכלל בגיבוי של אוצריא), ובקובץ הוורד שבחרת. נוסח הספרים נקרא מספריית אוצריא המקומית ואינו ארוז בתוסף.' }),
      el('p', { class: 'small', text: `גרסה ${VERSION} · Bshlomecha · הגופן דרוגולין — Culmus (GPL); הסמלים — Fluent UI (MIT); פירוט ב-CREDITS.txt.` }),
    ]);
  }

  // ══ ספרי PDF: הערות מעוגנות לגובה בעמוד ══
  // הלומד בוחר את קובץ ה-PDF פעם אחת (אוצריא אינה חושפת לתוסף את קובצי הספרייה); הדפים
  // מוצגים ב-PDF.js (Mozilla, Apache 2.0 — vendor/pdfjs), ולצדם השוליים. הקשה על הדף או על
  // השוליים קובעת את גובה העוגן; ההערה נכתבת שם, וקו קטן מסמן את הגובה המדויק.
  const PDFJS = 'vendor/pdfjs/';
  let pdfjsReady = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!pdfjsReady) {
      pdfjsReady = new Promise((res, rej) => {
        const s = el('script', { src: PDFJS + 'pdf.min.js' });
        s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(window.pdfjsLib); };
        s.onerror = () => { pdfjsReady = null; rej(new Error('PDF.js לא נטען')); };
        document.head.append(s);
      });
    }
    return pdfjsReady;
  }
  const pdf = { doc: null, sizes: [], observer: null, outline: null, drawn: new Map() };
  function closePdf() {
    if (pdf.observer) pdf.observer.disconnect();
    if (pdf.doc) { try { pdf.doc.destroy(); } catch (e) { /* כבר נסגר */ } }
    pdf.doc = null; pdf.sizes = []; pdf.outline = null; pdf.drawn = new Map();
  }
  const notesOf = (col) => (state.work && state.work.notes && state.work.notes[col]) || [];
  function pdfNotePages() {
    const s = new Set();
    for (const c of ['a', 'b']) for (const n of notesOf(c)) if (!T.isEmptyHtml(n.html)) s.add(n.page);
    return [...s].sort((x, y) => x - y);
  }
  function pdfNoteCount() { return ['a', 'b'].reduce((k, c) => k + notesOf(c).filter((n) => !T.isEmptyHtml(n.html)).length, 0); }
  function effLayout() {
    const lay = (state.work && state.work.layout) || 'one';
    return state.kind === 'pdf' && lay === 'below' ? 'both' : lay;
  }

  async function openPdf(bookId, page, title, token) {
    if (!bookId) return;
    closeToc();
    if (state.editing) finishEdit(true);
    if (state.dirty) await saveWork();
    const ticket = ++state.loading;
    closePdf();
    if (state.observer) state.observer.disconnect();
    state.kind = 'pdf';
    state.base = null;
    state.bookId = bookId;
    state.title = title || String(bookId).replace(/^file:/, '').replace(/\.pdf$/i, '');
    state.key = workKey('pdf:' + bookId);
    const work = (await Host.readWork(state.key)) || newWork(bookId, state.title);
    if (ticket !== state.loading) return;
    work.kind = 'pdf';
    work.notes = work.notes || { a: [], b: [] };
    work.notes.a = work.notes.a || [];
    work.notes.b = work.notes.b || [];
    work.titles = work.titles || { base: '', a: '', b: '' };
    work.entries = work.entries || { a: {}, b: {} };
    work.sources = work.sources || [];
    state.work = work;
    if (token && work.pdfToken !== token) { work.pdfToken = token; markDirty(); }
    rememberShelf(bookId, work);
    $('#book-name').textContent = state.title;
    $('#btn-toc').hidden = false;
    $('#save-state').textContent = '';
    computeCommented();
    updateCount();
    const target = Math.max(1, Number(page) || 1);
    state.place = target;
    $('#subtitle').textContent = 'עמוד ' + target;
    Host.save('last', { bookId, line: target, title: state.title, kind: 'pdf' });
    closeFind();
    if (['works', 'open', 'book'].includes(state.prefs.sideTab)) renderSide();
    if (!work.pdfToken) { pdfPickScreen(target); return; }
    const url = await Host.fileUrl(work.pdfToken);
    if (!url) { pdfPickScreen(target, 'הקובץ שנבחר בעבר אינו נגיש עוד (הועבר או נמחק) — בחר אותו שוב.'); return; }
    const pageEl = $('#page');
    pageEl.className = 'page';
    pageEl.replaceChildren(el('div', { class: 'status', text: `טוען את «${state.title}»…` }));
    try {
      const lib = await loadPdfJs();
      const doc = await lib.getDocument({ url, isEvalSupported: false, enableXfa: false, cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/' }).promise;
      if (ticket !== state.loading) { doc.destroy(); return; }
      pdf.doc = doc;
      const vp = (await doc.getPage(1)).getViewport({ scale: 1 });
      pdf.sizes = Array.from({ length: doc.numPages }, () => ({ w: vp.width, h: vp.height }));
    } catch (e) {
      pageEl.replaceChildren(el('div', { class: 'status error', text: 'לא ניתן לפתוח את קובץ ה-PDF: ' + ((e && e.message) || e) }));
      return;
    }
    renderPdf();
    jumpToPage(Math.min(target, pdf.doc.numPages));
  }

  // תיקיית הספרייה של אוצריא כברירת מחדל; ה-SDK אינו מוסר לתוסף את הנתיב (key-library-path חסום),
  // ולכן ברירת המחדל של אוצריא, וחלון הבחירה של Windows מרחיב בעצמו את %APPDATA%.
  const DEFAULT_LIBRARY_ROOT = '%APPDATA%\\otzaria\\books';
  /**
   * מקומו המשוער של קובץ ה-PDF בספרייה. ספר ה-PDF מוצג באוצריא תחת מדף ספר הטקסט שלו
   * («תלמוד בבלי / סדר מועד»), אבל הקובץ שמור תחת המדף העליון בלבד — ‎books\תלמוד בבלי\שבת.pdf
   * (נמדד 21.11: כל 38 קובצי ה-PDF בספרייה ישירות תחת המדף העליון).
   * מחזיר { file, folder } — הקובץ, ותיקייתו לגיבוי (הדבקה, Enter, וחיפוש בחלון).
   */
  async function guessPdfPath(bookId, title) {
    if (String(bookId).startsWith('file:')) return null;
    const meta = await Host.bookMeta(bookId);
    const cat = meta && typeof meta.categoryPath === 'string' ? meta.categoryPath : null;
    if (cat == null) return null;
    const root = (state.prefs.libraryRoot || DEFAULT_LIBRARY_ROOT).replace(/[\\/]+$/, '');
    const top = cat.split('/').filter(Boolean)[0] || '';
    const folder = top ? `${root}\\${top}` : root;
    const name = String((meta && meta.title) || title || bookId).replace(/[\\/:*?"<>|]/g, '_');
    return { file: `${folder}\\${name}.pdf`, folder, root };
  }
  async function pdfPickScreen(target, msg) {
    const bookId = state.bookId;
    const title = state.title;
    const page = $('#page');
    page.className = 'page';
    const pathBox = el('div', { class: 'pick-path', hidden: true });
    const pick = async () => {
      const p = pathBox.dataset.path;
      if (p) await Host.copy(p);
      const f = await Host.pickFile(['pdf'], 'read');
      if (!f || f.error) { if (f && f.error) toast('בחירת הקובץ נכשלה.'); return; }
      openPdf(bookId, target, title, f.token);
    };
    page.replaceChildren(el('div', { class: 'empty-state' }, [
      el('h2', { text: title }),
      el('p', { text: msg || 'כדי לכתוב הערות על ספר PDF, בחר את קובץ ה-PDF שלו — פעם אחת בלבד. מכאן ואילך התוסף יפתח אותו מעצמו.' }),
      pathBox,
      el('button', { class: 'btn primary', type: 'button', text: 'בחירת קובץ ה-PDF…', onclick: pick }),
    ]));
    const drawPath = async () => {
      const g = await guessPdfPath(bookId, title);
      pathBox.replaceChildren();
      if (!g) { pathBox.hidden = true; delete pathBox.dataset.path; return; }
      pathBox.dataset.path = g.file;
      pathBox.hidden = false;
      const line = (label, value, note) => el('div', { class: 'pick-line' }, [
        el('div', { class: 'pick-label', text: label }),
        el('div', { class: 'pick-row' }, [
          el('code', { class: 'pick-code', dir: 'ltr', text: value }),
          el('button', { class: 'btn', type: 'button', text: 'העתקה', onclick: async () => toast((await Host.copy(value)) ? 'הועתק.' : 'ההעתקה לא הצליחה — סמן והעתק ידנית.') }),
        ]),
        note ? el('p', { class: 'small', text: note }) : null,
      ]);
      const rootInput = el('input', { class: 'input', type: 'text', dir: 'ltr', value: state.prefs.libraryRoot || DEFAULT_LIBRARY_ROOT, 'aria-label': 'תיקיית הספרייה של אוצריא' });
      const rootRow = el('div', { class: 'pick-root', hidden: true }, [
        el('label', { text: 'תיקיית הספרייה של אוצריא (כבהגדרות אוצריא ← ספרייה):' }), rootInput,
        el('button', { class: 'btn', type: 'button', text: 'שמירה', onclick: () => {
          const v = rootInput.value.trim();
          state.prefs.libraryRoot = v && v !== DEFAULT_LIBRARY_ROOT ? v : '';
          savePrefs();
          drawPath();
        } }),
      ]);
      pathBox.append(
        line('הקובץ בספרייה של אוצריא:', g.file, 'בלחיצה על «בחירת קובץ ה-PDF» נתיב זה מועתק מעצמו: בחלון שנפתח הדבק אותו בשורת «שם הקובץ» (Ctrl+V) והקש Enter.'),
        line('לא נמצא? התיקייה:', g.folder, 'הדבק את התיקייה בשורת «שם הקובץ» והקש Enter — והחלון יעבור אליה; שם בחר את הספר, או הקלד את שמו בתיבת החיפוש של החלון (היא מחפשת גם בתיקיות המשנה).'),
        el('button', { class: 'link-btn', type: 'button', text: 'הספרייה שלי במקום אחר?', onclick: () => { rootRow.hidden = !rootRow.hidden; } }),
        rootRow,
      );
    };    drawPath();
  }
  const pageH = (n, cssW) => { const s = pdf.sizes[n - 1] || pdf.sizes[0]; return cssW * (s.h / s.w); };
  function renderPdf() {
    if (!pdf.doc) return;
    const at = state.place;
    const page = $('#page');
    const lay = effLayout();
    page.className = 'page pdf-mode layout-' + lay;
    page.replaceChildren(renderColHeads());
    if (pdf.observer) pdf.observer.disconnect();
    pdf.drawn = new Map();
    pdf.observer = new IntersectionObserver((ents) => {
      for (const en of ents) if (en.isIntersecting) drawPage(en.target);
    }, { root: $('#content'), rootMargin: '1400px 0px' });
    const frag = document.createDocumentFragment();
    for (let n = 1; n <= pdf.doc.numPages; n++) {
      const pg = el('div', { class: 'cell pdf-page', 'data-page': String(n), title: 'הקשה על הדף — הערה בגובה זה' + (lay === 'both' ? ' (Shift — במדור השני)' : '') }, [el('canvas'), el('span', { class: 'pdf-pnum', text: String(n) })]);
      const ma = marginCell('a', n);
      const mb = marginCell('b', n);
      const guide = el('div', { class: 'pdf-guide', hidden: true });
      const row = el('div', { class: 'row pdf-row', 'data-page': String(n), 'data-line': String(n) }, lay === 'both' ? [ma, pg, mb, guide] : [pg, ma, mb, guide]);
      pg.addEventListener('click', (e) => {
        if (state.editing) return;
        const r = pg.getBoundingClientRect();
        newNote(e.shiftKey && lay === 'both' ? 'b' : 'a', n, (e.clientY - r.top) / r.height);
      });
      row.addEventListener('mousemove', (e) => {
        const r = pg.getBoundingClientRect();
        const y = e.clientY - r.top;
        if (y < 0 || y > r.height || state.editing) { guide.hidden = true; return; }
        guide.hidden = false;
        guide.style.top = `${pg.offsetTop + y}px`;
      });
      row.addEventListener('mouseleave', () => { guide.hidden = true; });
      frag.append(row);
    }
    page.append(frag);
    for (const pg of page.querySelectorAll('.pdf-page')) {
      const n = Number(pg.dataset.page);
      pg.style.height = `${pageH(n, pg.clientWidth)}px`;
      pdf.observer.observe(pg);
    }
    for (const m of page.querySelectorAll('.pdf-margin')) fillMargin(m);
    if (at != null) jumpToPage(at);
  }

  async function drawPage(pg) {
    const n = Number(pg.dataset.page);
    const cssW = pg.clientWidth;
    if (!pdf.doc || !cssW || pdf.drawn.get(n) === cssW) return;
    pdf.drawn.set(n, cssW);
    try {
      const p = await pdf.doc.getPage(n);
      const vp1 = p.getViewport({ scale: 1 });
      pdf.sizes[n - 1] = { w: vp1.width, h: vp1.height };
      const scale = cssW / vp1.width;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const vp = p.getViewport({ scale: scale * dpr });
      const canvas = pg.querySelector('canvas');
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${vp.height / dpr}px`;
      pg.style.height = `${vp.height / dpr}px`;
      await p.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      const row = pg.closest('.pdf-row');
      if (row) for (const m of row.querySelectorAll('.pdf-margin')) fillMargin(m);
    } catch (e) { pdf.drawn.delete(n); }
  }

  function marginCell(col, n) {
    const cell = el('div', { class: `cell comm pdf-margin c${col}`, 'data-col': col, 'data-page': String(n), title: 'הקשה בשוליים — הערה בגובה זה' });
    cell.addEventListener('click', (e) => {
      if (e.target !== cell || state.editing) return;
      const pg = cell.parentElement.querySelector('.pdf-page');
      const r = pg.getBoundingClientRect();
      newNote(col, n, (e.clientY - r.top) / r.height);
    });
    return cell;
  }

  /** מציב את ההערות בשוליים: כל אחת בגובה עוגנה, ואם נתקלת בקודמתה — מתחתיה; קו קטן בגובה המדויק. */
  function fillMargin(cell) {
    if (cell.querySelector('.pnote.editing')) return;
    const col = cell.dataset.col;
    const n = Number(cell.dataset.page);
    const pg = cell.parentElement && cell.parentElement.querySelector('.pdf-page');
    const H = pg ? pg.offsetHeight : 0;
    cell.replaceChildren();
    const notes = notesOf(col).filter((x) => x.page === n).sort((x, y) => x.y - y.y);
    let bottom = 0;
    for (const note of notes) {
      const tick = el('div', { class: 'ptick', style: `top: ${note.y * H}px` });
      const node = el('div', { class: 'pnote', 'data-id': note.id });
      const d = el('div', { html: note.html || '' });
      decorate(d);
      node.append(...d.childNodes);
      node.addEventListener('click', (e) => { if (e.target.closest('button') || node.classList.contains('editing')) return; e.stopPropagation(); editNote(cell, col, note, node); });
      cell.append(tick, node);
      const top = Math.max(note.y * H - 8, bottom + 6);
      node.style.top = `${top}px`;
      bottom = top + node.offsetHeight;
    }
    cell.style.minHeight = `${Math.max(H, bottom + 10)}px`;
    cell.classList.toggle('is-empty', !notes.length);
  }

  function newNote(col, n, y) {
    if (effLayout() === 'one') col = 'a';
    const note = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), page: n, y: Math.max(0, Math.min(0.995, y)), html: '' };
    state.work.notes[col].push(note);
    const cell = document.querySelector(`.pdf-margin.c${col}[data-page="${n}"]`);
    if (!cell) return;
    fillMargin(cell);
    const node = cell.querySelector(`.pnote[data-id="${note.id}"]`);
    editNote(cell, col, note, node);
  }
  function editNote(cell, col, note, node) {
    setPlace(note.page, false);
    startEdit(node, col, note.page, {
      html: note.html,
      save: (html) => { note.html = T.isEmptyHtml(html) ? '' : html; note.t = Date.now(); markDirty(); },
      close: () => {
        node.classList.remove('editing');
        state.work.notes[col] = notesOf(col).filter((x) => !T.isEmptyHtml(x.html));
        fillMargin(cell);
        computeCommented();
        updateCount();
      },
    });
  }

  function jumpToPage(n, flash) {
    const row = document.querySelector(`.pdf-row[data-page="${n}"]`);
    if (!row) return;
    const content = $('#content');
    const heads = $('.colheads');
    content.scrollTop += row.getBoundingClientRect().top - content.getBoundingClientRect().top - (heads ? heads.offsetHeight : 0) - 6;
    setPlace(n, false);
    if (flash) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
  }
  function pdfOnScroll() {
    const content = $('#content');
    const r = content.getBoundingClientRect();
    const heads = $('.colheads');
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + (heads ? heads.offsetHeight : 0) + 40);
    const row = hit && hit.closest('.pdf-row');
    if (row && Number(row.dataset.page) !== state.place) setPlace(Number(row.dataset.page), false);
  }
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (state.kind === 'pdf' && pdf.doc && !state.editing) renderPdf(); }, 300);
  });

  async function renderPdfToc(pop) {
    const n = pdf.doc ? pdf.doc.numPages : 0;
    const num = el('input', { class: 'input', type: 'number', min: '1', max: String(n || 1), value: String(state.place || 1), 'aria-label': 'מספר עמוד', style: 'width: 6rem' });
    const go = () => { const v = Math.max(1, Math.min(n, Number(num.value) || 1)); closeToc(); jumpToPage(v, true); };
    num.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const list = el('div', { class: 'toc-list' });
    pop.append(el('div', { class: 'toc-head' }, [el('strong', { text: state.title }), el('div', { class: 'row2' }, [el('span', { text: `עמוד (מתוך ${n})` }), num, el('button', { class: 'btn', type: 'button', text: 'מעבר', onclick: go })])]), list);
    const pages = pdfNotePages();
    if (pages.length) {
      list.append(el('div', { class: 'toc-sub', text: 'עמודים שיש בהם הערות' }));
      const wrap = el('div', { class: 'toc-pages' });
      for (const p of pages) wrap.append(el('button', { class: 'toc-chip', type: 'button', text: String(p), onclick: () => { closeToc(); jumpToPage(p, true); } }));
      list.append(wrap);
    }
    if (!pdf.doc) return;
    if (pdf.outline == null) { try { pdf.outline = (await pdf.doc.getOutline()) || []; } catch (e) { pdf.outline = []; } }
    if (!pdf.outline.length) return;
    list.append(el('div', { class: 'toc-sub', text: 'תוכן הקובץ' }));
    const walk = (items, lvl) => {
      for (const it of items) {
        list.append(el('button', { class: 'toc-item', type: 'button', 'data-level': String(Math.min(lvl + 1, 4)), style: `padding-inline-start: ${0.45 + (lvl - 1) * 0.8}rem`, text: it.title, onclick: async () => {
          try {
            const dest = typeof it.dest === 'string' ? await pdf.doc.getDestination(it.dest) : it.dest;
            if (!dest) return;
            const idx = await pdf.doc.getPageIndex(dest[0]);
            closeToc();
            jumpToPage(idx + 1, true);
          } catch (e) { /* יעד פגום */ }
        } }));
        if (it.items && it.items.length) walk(it.items, lvl + 1);
      }
    };
    walk(pdf.outline, 1);
  }

  function pdfExportModel() {
    const w = state.work;
    const lay = effLayout();
    const sections = [];
    for (const p of pdfNotePages()) {
      const all = [];
      for (const c of ['a', 'b']) for (const nt of notesOf(c)) if (nt.page === p && !T.isEmptyHtml(nt.html)) all.push(Object.assign({ col: lay === 'one' ? 'a' : c }, nt));
      all.sort((x, y) => x.y - y.y);
      sections.push({ path: ['עמוד ' + p], rows: all.map((nt) => ({ baseHtml: `<small>בגובה ${Math.round(nt.y * 100)}% מראש העמוד</small>`, a: nt.col === 'a' ? nt.html : '', b: nt.col === 'b' ? nt.html : '' })) });
    }
    const m = textExportFrame();
    return Object.assign(m, { layout: lay, hasB: lay !== 'one', sections, colTitles: exportColTitles(w, state.title) });
  }
  // ══ כל הכתיבות: איסוף, אוסף לוורד/אקסל, וחיפוש ══
  /** כל העבודות שבאינדקס: [{ key, idx, work }] — העבודה הפתוחה מן הזיכרון. */
  async function loadAllWorks(onProgress) {
    const out = [];
    const entries = Object.entries(state.index);
    let k = 0;
    for (const [key, idx] of entries) {
      const work = key === state.key && state.work ? state.work : await Host.readWork(key);
      if (onProgress) onProgress(++k, entries.length);
      if (work) out.push({ key, idx, work, title: idx.title || work.title || String(work.bookId), kind: work.kind === 'pdf' ? 'pdf' : 'text' });
    }
    return out.sort((x, y) => x.title.localeCompare(y.title, 'he'));
  }
  /** הכתיבות של עבודה אחת: [{ at, y, col, html, t, loc }] לפי סדר הספר. */
  function workEntries(work) {
    const list = [];
    if (work.kind === 'pdf') {
      for (const c of ['a', 'b']) for (const n of (work.notes && work.notes[c]) || []) {
        if (!T.isEmptyHtml(n.html)) list.push({ at: n.page, y: n.y, col: c, html: n.html, t: n.t || work.updated || 0, loc: `עמוד ${n.page}, בגובה ${Math.round(n.y * 100)}%` });
      }
    } else {
      for (const c of ['a', 'b']) for (const [k, e] of Object.entries((work.entries && work.entries[c]) || {})) {
        const h = entryFullHtml(e);
        if (!T.isEmptyHtml(h)) list.push({ at: Number(k), col: c, html: h, t: e.t || work.updated || 0, loc: e.loc || '' });
      }
    }
    return list.sort((x, y) => x.at - y.at || (x.y || 0) - (y.y || 0) || (x.col < y.col ? -1 : 1));
  }
  const dateHe = (t) => (t ? hebDate(t) : '');
  const COLLECT_MAX = 3000;

  async function openCollect() {
    if (state.editing) finishEdit(true);
    if (state.dirty) await saveWork();
    const status = el('p', { class: 'small', text: 'טוען את העבודות…' });
    const panel = overlay('אוסף הכתיבות', [status]);
    const works = await loadAllWorks((k, n) => { status.textContent = `טוען את העבודות… ${k}/${n}`; });
    const body = panel.querySelector('.overlay-body');
    body.replaceChildren();
    if (!works.length) { body.append(el('p', { text: 'עדיין לא נכתב פירוש.' })); return; }
    for (const w of works) w.list = workEntries(w.work);
    const cats = [...new Set(works.map((w) => w.work.cat || w.idx.cat || '').flatMap((c) => {
      const parts = c.split('/').filter(Boolean);
      return parts.map((_, i) => '/' + parts.slice(0, i + 1).join('/'));
    }))].sort((a, b) => a.localeCompare(b, 'he'));
    const shelf = el('select', { class: 'select' }, [el('option', { value: '', text: 'כל המדפים' }), ...cats.map((c) => el('option', { value: c, text: c.slice(1).split('/').join(' / ') }))]);
    // טווח התאריכים — בלוח העברי: מן הכתיבה הראשונה (ולכל הפחות שנה אחורה) ועד היום
    const firstT = Math.min(Date.now() - 365 * 86400000, ...works.flatMap((w) => w.list.map((e) => e.t || Date.now())));
    const dayTable = hebDayTable(firstT, Date.now());
    const from = hebDatePicker(dayTable, 'מתאריך', false);
    const to = hebDatePicker(dayTable, 'עד תאריך', true);
    const colSel = el('select', { class: 'select' }, [['ab', 'שני המדורים'], ['a', 'מדור א בלבד'], ['b', 'מדור ב בלבד']].map(([v, l]) => el('option', { value: v, text: l })));
    const withBase = el('input', { type: 'checkbox' });
    withBase.checked = true;
    const fmtWord = el('input', { type: 'radio', name: 'cfmt', value: 'docx' });
    const fmtXlsx = el('input', { type: 'radio', name: 'cfmt', value: 'xlsx' });
    fmtWord.checked = true;
    const bookList = el('div', { class: 'collect-books' });
    const checks = new Map();
    for (const w of works) {
      const c = el('input', { type: 'checkbox' });
      c.checked = true;
      checks.set(w.key, c);
      w.row = el('label', { class: 'collect-book' }, [c, el('span', { class: 'cb-title', text: w.title }), el('span', { class: 'cb-meta', text: `${w.kind === 'pdf' ? 'PDF · ' : ''}${w.list.length} כתיבות` })]);
      bookList.append(w.row);
    }
    const summary = el('div', { class: 'stats' });
    const go = el('button', { class: 'btn primary', type: 'button', text: 'יצירת המסמך…' });
    const status2 = el('p', { class: 'small' });
    const inShelf = (w) => !shelf.value || ((w.work.cat || w.idx.cat || '') + '/').startsWith(shelf.value + '/');
    const picked = () => {
      const v0 = from.value(); const v1 = to.value();
      const t0 = v0 == null ? -Infinity : v0;
      const t1 = v1 == null ? Infinity : v1;
      const cols = colSel.value === 'ab' ? ['a', 'b'] : [colSel.value];
      return works.filter((w) => inShelf(w) && checks.get(w.key).checked)
        .map((w) => ({ w, list: w.list.filter((e) => e.t >= t0 && e.t <= t1 && cols.includes(e.col)) }))
        .filter((x) => x.list.length);
    };
    const refresh = () => {
      for (const w of works) w.row.hidden = !inShelf(w);
      const p = picked();
      const n = p.reduce((s, x) => s + x.list.length, 0);
      summary.replaceChildren(...[
        el('span', { class: 'tag', text: `${n} כתיבות` }),
        el('span', { class: 'tag', text: `${p.length} ספרים` }),
        n > COLLECT_MAX ? el('span', { class: 'tag none', text: `רב מדי — עד ${COLLECT_MAX}; צמצם לפי מדף, ספרים או תאריכים` }) : null,
      ].filter(Boolean));
      go.disabled = !n || n > COLLECT_MAX;
    };
    for (const x of [shelf, from, to, colSel]) x.addEventListener('change', refresh);
    bookList.addEventListener('change', refresh);
    const all = (v) => { for (const w of works) if (inShelf(w)) checks.get(w.key).checked = v; refresh(); };
    go.addEventListener('click', async () => {
      go.disabled = true;
      try { await buildCollection(picked(), fmtXlsx.checked ? 'xlsx' : 'docx', withBase.checked, status2); } finally { refresh(); }
    });
    body.append(
      el('p', { text: 'כל הכתיבות במקום אחד: כותרת הספר והמקום, לשון הפסקה מן הספר, ולצדה הכתיבה. אפשר לצמצם לפי מדף, ספרים או טווח תאריכים.' }),
      el('div', { class: 'field-row' }, [el('label', {}, ['מדף', shelf]), el('label', {}, ['מתאריך', from]), el('label', {}, ['עד', to]), el('label', {}, ['מדורים', colSel])]),
      el('div', { class: 'field-row' }, [el('label', {}, [fmtWord, 'וורד (טבלה: הספר מול הכתיבה)']), el('label', {}, [fmtXlsx, 'אקסל (שורה לכל כתיבה)']), el('label', {}, [withBase, 'לשון הפסקה מן הספר'])]),
      el('h3', { text: 'הספרים' }),
      el('div', { class: 'field-row' }, [el('button', { class: 'btn', type: 'button', text: 'בחר הכל', onclick: () => all(true) }), el('button', { class: 'btn', type: 'button', text: 'נקה', onclick: () => all(false) })]),
      bookList, summary, el('div', { class: 'field-row' }, [go]), status2,
    );
    refresh();
  }

  /** בונה את האוסף ושומר אותו בדיאלוג «שמור בשם». */
  async function buildCollection(picked, fmt, withBase, statusEl) {
    const say = (s) => { statusEl.textContent = s; };
    const rowsX = [];
    const sections = [];
    let lastCols = null;
    let n = 0;
    for (let i = 0; i < picked.length; i++) {
      const { w, list } = picked[i];
      say(`מכין: ${w.title} (${i + 1}/${picked.length})…`);
      let base = null;
      if (w.kind === 'text' && withBase) {
        if (w.key === state.key && state.base) base = state.base;
        else {
          const lines = await Host.bookLines(w.work.bookId);
          base = lines ? A.prepareBase(lines) : null;
        }
      }
      const headsOf = (at) => (base ? base.heads.filter((h) => h.line <= at && at < h.end).map((h) => h.text).filter((x, k) => !(k === 0 && T.norm(x) === T.norm(w.title))) : []);
      const cat = (w.work.cat || w.idx.cat || '').slice(1).split('/').join(' / ');
      const titleA = (w.work.titles && w.work.titles.a) || 'מדור א';
      const titleB = (w.work.titles && w.work.titles.b) || 'מדור ב';
      // כותרות הטורים של הספר הזה — שם הספר ושם הפירוש שקבע הכותב
      const bookCols = exportColTitles(w.work, w.title);
      if (!withBase) bookCols.base = w.title;
      lastCols = bookCols;
      // כתיבות על אותו מקום — שורה אחת
      const groups = [];
      for (const e of list) {
        const g = groups[groups.length - 1];
        if (g && g.at === e.at && (w.kind !== 'pdf' || g.y === e.y)) g.items.push(e); else groups.push({ at: e.at, y: e.y, items: [e] });
      }
      for (const g of groups) {
        const hb = headsOf(g.at);
        const heads = w.kind === 'pdf' ? ['עמוד ' + g.at] : (hb.length ? hb : (g.items[0].loc ? g.items[0].loc.split(' · ') : []));
        const p = base && base.parsed[g.at];
        const baseText = w.kind === 'pdf' ? `בגובה ${Math.round((g.y || 0) * 100)}% מראש העמוד` : (p && p.kind === 'p' ? p.text : '');
        const baseHtml = w.kind === 'pdf' ? `<small>${T.escapeHtml(baseText)}</small>` : (p && p.kind === 'p' ? p.html : '');
        const html = g.items.map((e) => (e.col === 'b' ? `<p><small>[${T.escapeHtml(titleB)}]</small></p>` : '') + e.html).join('');
        const last = sections[sections.length - 1];
        const path = [w.title, ...heads];
        if (last && last.path.join('\u0001') === path.join('\u0001')) last.rows.push({ baseHtml, a: html, b: '' });
        else sections.push({ path, colTitles: bookCols, rows: [{ baseHtml, a: html, b: '' }] });
        for (const e of g.items) {
          rowsX.push([w.title, cat, (heads.join(' · ') || (w.kind === 'pdf' ? '' : 'פסקה ' + g.at)), withBase ? baseText : '', T.htmlToText(e.html), e.col === 'b' ? titleB : titleA, dateHe(e.t)]);
          n++;
        }
      }
    }
    say('כותב את הקובץ…');
    const single = picked.length === 1 ? lastCols : null;
    const oneBook = picked.length === 1 ? picked[0].w.title : '';
    let blob;
    if (fmt === 'xlsx') {
      const cols = [{ title: 'ספר', width: 22 }, { title: 'מדף', width: 22 }, { title: 'מקום', width: 26 }, { title: single ? single.base : 'לשון הספר', width: 60 }, { title: single ? single.a : COMM_FALLBACK, width: 70 }, { title: 'מדור', width: 12 }, { title: 'תאריך', width: 12 }];
      if (!withBase) cols[3].width = 8;
      blob = new Blob([window.ChelkiXlsx.buildXlsx({ name: 'כתיבותיי', columns: cols, rows: rowsX })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    } else {
      const model = Object.assign(textExportFrame(), {
        tagline: 'אוסף הכתיבות',
        bookTitle: `${n} כתיבות · ${picked.length} ספרים · ${hebDate()}`,
        layout: 'one', hasB: false,
        colTitles: single || { base: 'לשון הספר', a: COMM_FALLBACK, b: '' },
        sections: withBase ? sections : sections.map((s) => ({ path: s.path, colTitles: s.colTitles, rows: s.rows.map((r) => Object.assign({}, r, { baseHtml: '' })) })),
      });
      blob = new Blob([D.buildDocx(model)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    }
    const res = await Host.writeUserFile(blob, exportFileName(oneBook || 'אוסף הכתיבות', withBase), null, fmt, 'שמירת אוסף הכתיבות');
    if (res.cancelled) { say('לא נשמר.'); return null; }
    if (res.error) { say('השמירה נכשלה: ' + ((res.error && (res.error.message || res.error.code)) || '')); return null; }
    say(`נשמר: ${res.name} — ${n} כתיבות מ-${picked.length} ספרים.`);
    toast('אוסף הכתיבות נשמר.');
    return { blob, n };
  }

  // ── מאגר החיפוש: כל הכתיבות כספר אישי של אוצריא, שמנוע החיפוש שלה מאנדקס ──
  const SEARCH_TITLE = 'חלקי בתורה — כתיבותיי';
  /** שורות המאגר ומפתח המיפוי: שורה ← { key, bookId, kind, at, loc }. */
  async function buildSearchCorpus() {
    const works = await loadAllWorks();
    const lines = [`<h1>${T.escapeHtml(SEARCH_TITLE)}</h1>`];
    const map = [null];
    for (const w of works) {
      const list = workEntries(w.work);
      if (!list.length) continue;
      const ref = { key: w.key, bookId: w.work.bookId, kind: w.kind, title: w.title };
      lines.push(`<h2>${T.escapeHtml(w.title)}</h2>`);
      map.push(Object.assign({ at: null }, ref));
      let lastLoc = null;
      for (const e of list) {
        const loc = e.loc || (w.kind === 'pdf' ? '' : 'פסקה ' + e.at);
        if (loc !== lastLoc) { lines.push(`<h3>${T.escapeHtml(loc || w.title)}</h3>`); map.push(Object.assign({ at: e.at, loc }, ref)); lastLoc = loc; }
        for (const para of T.htmlToText(e.html).split(/\n+/)) {
          const s = para.trim();
          if (!s) continue;
          lines.push(T.escapeHtml(s));
          map.push(Object.assign({ at: e.at, loc, col: e.col }, ref));
        }
      }
    }
    return { lines, map };
  }
  let searchSyncTimer = null;
  let searchSyncAt = 0;
  function scheduleSearchSync() {
    if (!state.prefs.searchBook || !state.prefs.searchBook.token) return;
    clearTimeout(searchSyncTimer);
    searchSyncTimer = setTimeout(() => syncSearchCorpus(false, true), Math.max(30000, 120000 - (Date.now() - searchSyncAt)));
  }
  /** כותב את המאגר (בפעם הראשונה — דיאלוג «שמור בשם») ומבקש מאוצריא לסרוק את התיקיות האישיות. */
  async function syncSearchCorpus(saveAs, silent) {
    const { lines, map } = await buildSearchCorpus();
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/plain' });
    const sb = state.prefs.searchBook || {};
    const res = await Host.writeUserFile(blob, SEARCH_TITLE, saveAs ? null : sb.token, 'txt', 'שמירת מאגר החיפוש — לתיקייה אישית של אוצריא');
    if (res.cancelled) return false;
    if (res.error) { if (!silent) toast('כתיבת המאגר נכשלה: ' + ((res.error && (res.error.message || res.error.code)) || '')); return false; }
    const renamed = sb.name && res.name && sb.name !== res.name;
    state.prefs.searchBook = Object.assign({}, sb, { token: res.token, name: res.name, at: Date.now(), lines: lines.length });
    if (saveAs || renamed) delete state.prefs.searchBook.id; // ספר אחר — מזהה חדש
    savePrefs();
    await Host.writeWork('search/map.json', { title: SEARCH_TITLE, map, at: Date.now() });
    searchSyncAt = Date.now();
    const r = await Host.refreshUserBooks();
    if (!silent) toast(r ? `המאגר עודכן (${lines.length} שורות); אוצריא סרקה את התיקיות האישיות.` : `המאגר נכתב (${lines.length} שורות). הסריקה של אוצריא לא אושרה — רענן ידנית בהגדרות.`, 6000);
    return true;
  }
  /** שם הספר האישי באוצריא — שם הקובץ שנשמר (הלומד רשאי לשנותו בדיאלוג). */
  const searchTitle = () => String((state.prefs.searchBook && state.prefs.searchBook.name) || SEARCH_TITLE).replace(/\.txt$/i, '');
  async function searchBookIdentity() {
    const sb = state.prefs.searchBook;
    if (sb && sb.id != null) return sb;
    const title = searchTitle();
    const found = await Host.findBooks(title);
    const hit = found.find((b) => (b.title || b.bookId) === title);
    if (!hit) return null;
    const meta = await Host.bookMeta(hit.bookId || hit.title);
    if (meta && meta.id != null && sb) { sb.id = meta.id; savePrefs(); }
    return meta ? Object.assign({}, sb, { id: meta.id, bookId: hit.bookId || hit.title }) : null;
  }

  /** חיפוש פשוט בתוך התוסף — כשאין מאגר במנוע של אוצריא. */
  async function localSearch(query, phrase) {
    const words = T.words(query);
    if (!words.length) return [];
    const nq = words.join(' ');
    const out = [];
    for (const w of await loadAllWorks()) {
      for (const e of workEntries(w.work)) {
        const text = T.htmlToText(e.html);
        const nt = T.norm(text);
        const ok = phrase ? nt.includes(nq) : words.every((x) => nt.includes(x));
        if (ok) out.push({ bookId: w.work.bookId, kind: w.kind, title: w.title, at: e.at, loc: e.loc, text });
        if (out.length >= 300) return out;
      }
    }
    return out;
  }

  const reEsc = (c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  async function openSearch() {
    if (state.editing) finishEdit(true);
    if (state.dirty) await saveWork();
    const sb = state.prefs.searchBook;
    const q = el('input', { class: 'input', type: 'search', placeholder: 'מה לחפש בכתיבותיי…', 'aria-label': 'חיפוש', style: 'flex: 1; min-width: 14rem' });
    const mode = el('select', { class: 'select' }, [['exact', 'מדויק'], ['advanced', 'מתקדם'], ['fuzzy', 'מקורב']].map(([v, l]) => el('option', { value: v, text: l })));
    const dist = el('input', { class: 'input', type: 'number', min: '0', max: '30', value: '0', style: 'width: 4.5rem', 'aria-label': 'מרווח מילים' });
    const neg = el('input', { class: 'input', type: 'text', placeholder: 'בלי המילים…', style: 'width: 10rem', 'aria-label': 'מילים שלא יופיעו' });
    const optsBox = el('div', { class: 'field-row search-opts' });
    const results = el('div', { class: 'search-results' });
    const info = el('p', { class: 'small' });
    let options = null;
    const drawOpts = () => {
      optsBox.replaceChildren();
      neg.hidden = mode.value !== 'advanced';
      if (!options || !options.wordOptions) return;
      const list = mode.value === 'fuzzy' ? [] : (options.wordOptions[mode.value] || []);
      for (const name of list) optsBox.append(el('label', {}, [el('input', { type: 'checkbox', 'data-opt': name }), name]));
    };
    mode.addEventListener('change', drawOpts);
    const settings = () => {
      const o = {};
      for (const c of optsBox.querySelectorAll('input[data-opt]')) if (c.checked) o[c.dataset.opt] = true;
      const s = { mode: mode.value };
      if (Number(dist.value) > 0) s.distance = mode.value === 'fuzzy' ? Math.min(2, Number(dist.value)) : Number(dist.value);
      if (Object.keys(o).length) s.options = o;
      if (mode.value === 'advanced' && neg.value.trim()) s.negativeQuery = neg.value.trim();
      return s;
    };
    const show = (items, note) => {
      results.replaceChildren();
      info.textContent = note || '';
      if (!items.length) { results.append(el('p', { class: 'small', text: 'לא נמצא.' })); return; }
      const words = T.words(q.value);
      for (const r of items) {
        const snip = el('div', { class: 'sr-text' });
        const text = String(r.text || '').replace(/<[^>]*>/g, '');
        // הדגשה פשוטה של מילות החיפוש (הניקוד בין האותיות מותר)
        let html = T.escapeHtml(text.length > 400 ? text.slice(0, 400) + '…' : text);
        for (const wd of words) {
          if (wd.length < 2) continue;
          const pat = wd.split('').map((c) => reEsc(c) + '[\\u0591-\\u05C7]*').join('');
          html = html.replace(new RegExp('(' + pat + ')', 'g'), '<mark>$1</mark>');
        }
        snip.innerHTML = html;
        results.append(el('button', { class: 'sr-item', type: 'button', onclick: () => { closeOverlays(); openAny(r.bookId, r.kind, r.at, r.title); } }, [
          el('span', { class: 'sr-place', text: r.title + (r.loc ? ' · ' + r.loc : '') }), snip,
        ]));
      }
    };
    const run = async () => {
      const query = q.value.trim();
      if (!query) return;
      results.replaceChildren(el('p', { class: 'small', text: 'מחפש…' }));
      if (sb && sb.token && Host.inOtzaria) {
        const ident = await searchBookIdentity();
        const mapDoc = await Host.readWork('search/map.json');
        const map = (mapDoc && mapDoc.map) || [];
        const params = Object.assign({ query, limit: 300, order: 'catalogue' }, settings());
        let res = ident && ident.id != null ? await Host.searchQuery(Object.assign({ books: [{ id: ident.id, type: 'text' }] }, params), 500) : { error: { code: 'no-book' } };
        if (res.error) res = await Host.searchQuery(params, 500); // בלי היקף — ומסננים לספר המאגר
        if (!res.error) {
          const items = [];
          for (const r of res.results) {
            if ((r.book || r.bookId) !== searchTitle()) continue;
            let m = null;
            for (let k = Math.min(Number(r.index) || 0, map.length - 1); k >= 0 && !m; k--) if (map[k] && map[k].at != null) m = map[k];
            if (m) items.push({ bookId: m.bookId, kind: m.kind, title: m.title, at: m.at, loc: m.loc, text: r.text });
          }
          if (items.length || !res.results.length) {
            show(items, `במנוע החיפוש של אוצריא · ${items.length} תוצאות${res.truncated ? ' (חלקי — צמצם את החיפוש)' : ''}. המאגר עודכן ${dateHe(sb.at)}.`);
            return;
          }
        }
        show(await localSearch(query, mode.value === 'exact'), 'המאגר טרם נמצא במנוע של אוצריא (אולי טרם אונדקס) — חיפוש פשוט בתוך התוסף.');
        return;
      }
      show(await localSearch(query, mode.value === 'exact'), 'חיפוש פשוט בתוך התוסף. לחיפוש המלא של אוצריא — הגדר את מאגר החיפוש (למטה).');
    };
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
    const setup = el('div', { class: 'search-setup' }, sb && sb.token ? [
      el('p', { class: 'small', text: `מאגר החיפוש: «${sb.name}» — ${sb.lines || 0} שורות, עודכן ${dateHe(sb.at)}; מתעדכן מעצמו אחרי שמירה.` }),
      el('div', { class: 'field-row' }, [
        el('button', { class: 'btn', type: 'button', text: 'עדכון המאגר עכשיו', onclick: () => syncSearchCorpus(false, false) }),
        el('button', { class: 'btn', type: 'button', text: 'פתח במסך החיפוש של אוצריא', title: 'החיפוש המלא של אוצריא — בכל הספרייה ובכתיבותיך יחד', onclick: () => { if (q.value.trim()) Host.openSearchTab(q.value.trim(), settings()); else toast('כתוב מה לחפש.'); } }),
      ]),
    ] : [
      el('h3', { text: 'חיפוש מלא במנוע של אוצריא' }),
      el('p', { class: 'small', text: 'כדי שמנוע החיפוש של אוצריא — מדויק, מתקדם, מקורב, מרווחים, קידומות ושאר אפשרויותיו — יחפש בכתיבותיך, התוסף שומר אותן כ«ספר אישי» ומעדכן אותו מעצמו:' }),
      el('p', { class: 'small', text: '1. באוצריא: הגדרות ← ספרייה ← תיקיות אישיות — הוסף תיקייה (למשל «מסמכים\\חלקי בתורה»).  2. כאן: «שמירת מאגר החיפוש…» — ושמור לתוך אותה תיקייה.' }),
      el('div', { class: 'field-row' }, [el('button', { class: 'btn primary', type: 'button', text: 'שמירת מאגר החיפוש…', onclick: async () => { if (await syncSearchCorpus(true, false)) openSearch(); } })]),
    ]);
    overlay('חיפוש בכל הכתיבות', [
      el('div', { class: 'field-row' }, [q, el('button', { class: 'btn primary', type: 'button', text: 'חיפוש', onclick: run })]),
      el('div', { class: 'field-row' }, [el('label', {}, ['אופן', mode]), el('label', {}, ['מרווח', dist]), neg]),
      optsBox, info, results, setup,
    ]);
    drawOpts();
    q.focus();
    Host.searchOptions().then((o) => { options = o; drawOpts(); });
  }

  // ══ כפתור בקורא של אוצריא ══
  let booted = false;
  let pendingToolbar = null;
  function handleToolbar(ev) {
    if (!ev) return;
    const id = ev.currentBookId || ev.currentBook;
    if (!id) return;
    const pdf = ev.currentType === 'pdf' || ev.context === 'reader-pdf';
    openAny(id, pdf ? 'pdf' : 'text', ev.currentIndex, ev.currentBook || ev.currentBookId);
  }
  Host.onEvent('reader.toolbar_item_clicked', (ev) => {
    if (ev && ev.itemId && ev.itemId !== 'chelki-patuach') return;
    if (booted) handleToolbar(ev); else pendingToolbar = ev;
  });

  // ══ האתחול ══
  async function boot(payload) {
    buildShell();
    const saved = await Host.load('prefs');
    if (saved && typeof saved === 'object') {
      state.prefs = Object.assign(JSON.parse(JSON.stringify(DEFAULT_PREFS)), saved);
      state.prefs.dh = Object.assign({}, DEFAULT_PREFS.dh, saved.dh || {});
      state.prefs.backup = Object.assign({}, DEFAULT_PREFS.backup, saved.backup || {});
    }
    state.prefs.onlyCommented = false; // לשעת העבודה בלבד
    if (!['open', 'lib', 'works'].includes(state.prefs.sideTab)) state.prefs.sideTab = 'open';
    applyTheme(payload && payload.theme);
    if (Host.inOtzaria && !(payload && payload.theme)) applyTheme(await Host.getTheme());
    applyPrefsCss();
    $('#side').hidden = !state.prefs.nav;
    applyOnly();
    state.index = (await Host.load('works')) || {};
    extendFonts();
    booted = true;
    if (pendingToolbar) { const ev = pendingToolbar; pendingToolbar = null; handleToolbar(ev); renderSide(); return; }
    let opened = false;
    if (state.prefs.startup === 'reader') {
      const st = await Host.readerState();
      if (st && st.currentBookId && (st.currentType === 'text' || st.currentType === 'pdf')) { await openAny(st.currentBookId, st.currentType, st.currentIndex, st.currentBook); opened = true; }
    }
    if (!opened) {
      const last = await Host.load('last');
      if (last && last.bookId) { await openAny(last.bookId, last.kind, last.line, last.title); opened = true; }
    }
    if (!opened) {
      $('#page').replaceChildren(el('div', { class: 'empty-state' }, [
        el('h2', { text: 'חלקי בתורה' }),
        el('p', { text: 'בחר ספר יסוד מן הספרים הפתוחים באוצריא, מאילן הספרייה או מעבודותיך — וכתוב את פירושך מול כל פסקה.' }),
        el('p', { text: 'אפשר גם לפתוח מתוך הקורא של אוצריא, בכפתור «חלקי בתורה» שבסרגל — הספר ייפתח כאן במקום שבו אתה אוחז.' }),
      ]));
    }
    renderSide();
  }

  Host.start((payload) => { boot(payload).catch((e) => { console.error(e); const p = $('#page'); if (p) p.replaceChildren(el('div', { class: 'status error', text: 'שגיאה בפתיחה: ' + (e && e.message) })); }); }, applyTheme);

  window.ChelkiApp = { state, openBook, jumpTo, exportModel, runBackup, buildSearchCorpus, localSearch, buildCollection, loadAllWorks, VERSION };
})();
