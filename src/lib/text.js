/**
 * כלי טקסט של «חלקי בתורה»: נרמול לחיפוש, פענוח שורות ספר היסוד (כותרות ופסקאות),
 * ניקוי הטקסט המעוצב של הפירוש, וקישוטי התצוגה — הקטנת סוגריים ודיבור המתחיל.
 * הקישוטים נעשים בתצוגה ובייצוא בלבד; הנוסח השמור אינו משתנה.
 */
(function (root) {
  'use strict';

  // ── מספרים עבריים ──
  const HEB = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
  const gem = (s) => [...String(s)].reduce((a, c) => a + (HEB[c] || 0), 0);
  function numeral(n) {
    if (n === 15) return 'טו';
    if (n === 16) return 'טז';
    let out = '';
    for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']]) {
      while (n >= v) { out += c; n -= v; }
    }
    return out;
  }

  // ── נרמול לחיפוש: בלי ניקוד וטעמים, בלי פיסוק, אותיות סופיות כרגילות ──
  const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  function norm(s) {
    return String(s || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/[֑-ׇ]/g, (c) => (c === '־' ? ' ' : ''))
      .replace(/[ךםןףץ]/g, (c) => FINALS[c])
      .replace(/[^א-תa-zA-Z0-9]+/g, ' ')
      .trim();
  }
  const words = (s) => { const n = norm(s); return n ? n.split(' ') : []; };

  // ── שורות ספר היסוד ──
  const stripTags = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
  /** { kind:'h', level, text } לכותרת; { kind:'p', text, html } לפסקה; null לשורה ריקה. */
  function parseLine(line) {
    const s = String(line || '').trim();
    if (!s) return null;
    const h = /^<h([1-6])[^>]*>([\s\S]*?)<\/h\1>\s*$/i.exec(s);
    if (h) return { kind: 'h', level: Number(h[1]), text: stripTags(h[2]) };
    return { kind: 'p', text: stripTags(s), html: s };
  }

  /** ניקוי HTML של ספר היסוד להצגה: רק תגיות עיצוב פשוטות; שאר התגיות יורדות. */
  const BASE_ALLOWED = /^(b|strong|i|em|u|small|big|sup|sub|br|span)$/i;
  function cleanBaseHtml(html) {
    return String(html || '')
      .replace(/<(\/?)([a-z0-9]+)([^>]*)>/gi, (m, close, tag) => (BASE_ALLOWED.test(tag) ? `<${close}${tag.toLowerCase()}>` : ''));
  }

  // ── הטקסט המעוצב של הפירוש ──
  const INLINE_OK = new Set(['B', 'I', 'U', 'SPAN', 'SMALL', 'BIG', 'SUP', 'SUB', 'BR']);
  const STYLE_OK = ['font-family', 'font-size', 'font-weight', 'font-style', 'text-decoration', 'text-align', 'color'];
  function cleanStyle(style, block) {
    if (!style) return '';
    const out = [];
    for (const part of String(style).split(';')) {
      const i = part.indexOf(':');
      if (i < 0) continue;
      const k = part.slice(0, i).trim().toLowerCase();
      const v = part.slice(i + 1).trim();
      if (!STYLE_OK.includes(k) || /url\(|expression|javascript/i.test(v)) continue;
      if (k === 'text-align' && !block) continue;
      if (k !== 'text-align' && block) continue;
      out.push(`${k}: ${v}`);
    }
    return out.join('; ');
  }
  /**
   * HTML חופשי (מן העורך או מהדבקה) ← רצף <p> נקי. נשמרים: הדגשה, נטוי, קו תחתון,
   * גופן וגודל, יישור הפסקה, ו-class="dh" (דיבור המתחיל).
   */
  function sanitize(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(html || '');
    const out = document.createElement('div');
    let cur = null;
    const ensureP = () => { if (!cur) { cur = document.createElement('p'); out.appendChild(cur); } return cur; };
    const closeP = () => { cur = null; };
    function copyInline(node, into) {
      for (const ch of [...node.childNodes]) {
        if (ch.nodeType === 3) { into.appendChild(document.createTextNode(ch.nodeValue)); continue; }
        if (ch.nodeType !== 1) continue;
        let tag = ch.tagName;
        if (tag === 'STRONG') tag = 'B';
        if (tag === 'EM') tag = 'I';
        if (tag === 'FONT') tag = 'SPAN';
        if (/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|UL|OL|TABLE|TR|TD)$/.test(tag)) { copyInline(ch, into); into.appendChild(document.createTextNode(' ')); continue; }
        if (!INLINE_OK.has(tag)) { copyInline(ch, into); continue; }
        const n = document.createElement(tag);
        const st = cleanStyle(ch.getAttribute('style'), false);
        if (st) n.setAttribute('style', st);
        if (ch.tagName === 'FONT' && ch.getAttribute('face')) n.style.fontFamily = ch.getAttribute('face');
        if (ch.classList && ch.classList.contains('dh')) n.className = 'dh';
        if (tag === 'SPAN' && !n.getAttribute('style') && !n.className) { copyInline(ch, into); continue; }
        if (tag !== 'BR') copyInline(ch, n);
        into.appendChild(n);
      }
    }
    function walk(node) {
      for (const ch of [...node.childNodes]) {
        if (ch.nodeType === 3) {
          const t = ch.nodeValue;
          if (!t.trim() && !cur) continue;
          const parts = t.split(/\n{2,}/);
          parts.forEach((part, i) => {
            if (i > 0) closeP();
            if (part) ensureP().appendChild(document.createTextNode(part.replace(/\n/g, ' ')));
          });
          continue;
        }
        if (ch.nodeType !== 1) continue;
        if (/^(P|DIV|H[1-6]|LI|BLOCKQUOTE)$/.test(ch.tagName)) {
          closeP();
          const p = ensureP();
          const st = cleanStyle(ch.getAttribute('style'), true);
          if (st) p.setAttribute('style', st);
          if (/^H[1-6]$/.test(ch.tagName)) p.style.fontWeight = '700';
          if (ch.classList && ch.classList.contains('dh')) p.className = 'dh-p';
          const hasBlocks = [...ch.children].some((c) => /^(P|DIV|H[1-6]|LI|BLOCKQUOTE|UL|OL)$/.test(c.tagName));
          if (hasBlocks) { closeP(); walk(ch); } else copyInline(ch, p);
          closeP();
          continue;
        }
        if (/^(UL|OL|TABLE|TBODY|TR|TD|TH|SECTION|ARTICLE)$/.test(ch.tagName)) { closeP(); walk(ch); closeP(); continue; }
        if (ch.tagName === 'BR') {
          const nx = ch.nextSibling;
          if (cur && nx && nx.nodeName === 'BR') { closeP(); continue; }
          ensureP().appendChild(document.createElement('br'));
          continue;
        }
        copyInline({ childNodes: [ch] }, ensureP());
      }
    }
    walk(tpl.content);
    // פסקאות ריקות לגמרי — יורדות
    for (const p of [...out.querySelectorAll('p')]) {
      if (!p.textContent.trim() && !p.querySelector('br')) p.remove();
      else while (p.lastChild && p.lastChild.nodeName === 'BR' && p.childNodes.length > 1) p.lastChild.remove();
    }
    return out.innerHTML;
  }
  const isEmptyHtml = (html) => !String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
  const htmlToText = (html) => {
    const d = document.createElement('div');
    d.innerHTML = String(html || '').replace(/<\/p>/g, '</p>\n');
    return d.textContent.replace(/\n+$/, '');
  };
  const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const textToHtml = (t) => String(t || '').split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${escapeHtml(x.trim())}</p>`).join('');

  // ── קישוטי התצוגה ──
  const paras = (c) => (c.tagName === 'P' ? [c] : [...c.querySelectorAll('p')]);
  /** עוטף כל טקסט בסוגריים עגולים ב-span.br-r ובמרובעים ב-span.br-s (הפנימי גובר). */
  function decorateBrackets(container) {
    for (const p of paras(container)) {
      let round = 0;
      let square = 0;
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const t = node.nodeValue;
        if (!/[()[\]]/.test(t) && !round && !square) continue;
        const frag = document.createDocumentFragment();
        let buf = '';
        let cls = square ? 'br-s' : round ? 'br-r' : '';
        const flush = () => {
          if (!buf) return;
          if (cls) { const s = document.createElement('span'); s.className = cls; s.textContent = buf; frag.appendChild(s); } else frag.appendChild(document.createTextNode(buf));
          buf = '';
        };
        for (const c of t) {
          if (c === '(' || c === '[') {
            flush();
            if (c === '(') round++; else square++;
            cls = square ? 'br-s' : 'br-r';
            buf += c;
          } else if (c === ')' || c === ']') {
            buf += c;
            flush();
            if (c === ')') round = Math.max(0, round - 1); else square = Math.max(0, square - 1);
            cls = square ? 'br-s' : round ? 'br-r' : '';
          } else buf += c;
        }
        flush();
        node.parentNode.replaceChild(frag, node);
      }
    }
  }

  /** נקודת הסיום של הדיבור המתחיל לפי השיטה, בתווים מתחילת הפסקה; -1 כשאין. */
  function diburEnd(text, mode, maxLen) {
    const lim = maxLen || 120;
    if (mode === 'dash') {
      const m = /\s[–—-]\s/.exec(text.slice(0, lim + 3));
      return m ? m.index : -1;
    }
    if (mode === 'period') {
      const m = /[.:]/.exec(text.slice(0, lim));
      return m ? m.index + 1 : -1;
    }
    if (mode === 'words3') {
      const m = /^\s*(\S+\s+){2}\S+/.exec(text);
      return m ? m[0].length : -1;
    }
    return -1;
  }
  /** עוטף את ראש כל פסקה (עד סוף הדיבור) ב-span.dh — כשאין בפסקה סימון ידני. */
  function decorateDibur(container, mode) {
    if (!mode || mode === 'none') return;
    for (const p of paras(container)) {
      if (p.querySelector('.dh')) continue;
      const end = diburEnd(p.textContent, mode);
      if (end <= 0) continue;
      let left = end;
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        if (left <= 0) break;
        const t = node.nodeValue;
        const take = Math.min(left, t.length);
        const span = document.createElement('span');
        span.className = 'dh dh-auto';
        span.textContent = t.slice(0, take);
        const rest = t.slice(take);
        node.parentNode.insertBefore(span, node);
        if (rest) node.nodeValue = rest; else node.remove();
        left -= take;
      }
    }
  }

  root.ChelkiText = { gem, numeral, norm, words, stripTags, parseLine, cleanBaseHtml, sanitize, isEmptyHtml, htmlToText, textToHtml, escapeHtml, decorateBrackets, decorateDibur, diburEnd };
})(typeof self !== 'undefined' ? self : this);
