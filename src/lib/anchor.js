/**
 * עיגון מסמך הערות רציף אל ספר היסוד — בלי תלות בממשק (נבדק גם מחוץ לדפדפן).
 *
 * שתי דרכים, לפי הסדר:
 *  1. כותרות — כותרת במסמך (סגנון כותרת, או שורה קצרה) שתואמת כותרת בספר («פרק ג»,
 *     «סימן יב», «הלכות שבת»), או ציון מובנה («פרק ג פסוק ה», «סימן יב סעיף ד») —
 *     הכותרת שבספר, ואחריה הפסקה ה-N בתוכה כשהציון האחרון אינו כותרת בספר.
 *  2. דיבור המתחיל — ראש הפסקה (עד המקף או הנקודה, ולכל היותר שמונה מילים) נמצא
 *     ברצף בפסקה של הספר; החיפוש מתקדם לפי סדר הספר: קודם בטווח הכותרת הנוכחית
 *     ומן המקום האחרון והלאה, אחר כך בכל הטווח, ולבסוף בכל הספר.
 * פסקה שלא עוגנה — המשך לעוגן שלפניה. הקוד אינו משנה את נוסח ההערות.
 */
(function (root) {
  'use strict';

  const T = root.ChelkiText;
  const UNIT_WORDS = ['פרק', 'פרקים', 'סימן', 'סימנים', 'סעיף', 'סעיפים', 'פסוק', 'פסוקים', 'הלכה', 'הלכות', 'משנה', 'משניות', 'דף', 'עמוד', 'אות', 'מאמר', 'שער', 'פרשה', 'פרשת', 'מצוה', 'שאלה', 'תשובה', 'חלק', 'מדור', 'ענף', 'כלל', 'דרוש', 'עמ'];
  const UNIT_SET = new Set(UNIT_WORDS.map((w) => T.norm(w)));
  const isNumeral = (w) => /^[א-ת]{1,4}$/.test(w) && T.gem(w) > 0 && T.gem(w) < 1000 && !/^(של|את|על|אל|כי|לא|גם|זה|זו|הוא|היא|אם|או|כל|מה|מי)$/.test(w);

  /** מבנה הספר: שורות מפוענחות, כותרות עם טווחיהן, ומפתח מילים. */
  function prepareBase(lines) {
    const parsed = lines.map((l) => T.parseLine(l));
    const heads = [];
    parsed.forEach((p, i) => { if (p && p.kind === 'h') heads.push({ line: i, level: p.level, text: p.text, norm: T.norm(p.text) }); });
    // טווח כל כותרת: עד הכותרת הבאה שרמתה שווה לה או גבוהה ממנה
    for (let k = 0; k < heads.length; k++) {
      let end = lines.length;
      for (let j = k + 1; j < heads.length; j++) if (heads[j].level <= heads[k].level) { end = heads[j].line; break; }
      heads[k].end = end;
    }
    const lineWords = parsed.map((p) => (p && p.kind === 'p' ? T.words(p.text) : null));
    const index = new Map();
    lineWords.forEach((ws, line) => {
      if (!ws) return;
      ws.forEach((w, pos) => {
        let arr = index.get(w);
        if (!arr) index.set(w, (arr = []));
        arr.push(line * 4096 + Math.min(pos, 4095));
      });
    });
    return { lines, parsed, heads, lineWords, index };
  }

  /** ראש הפסקה לחיפוש: עד המקף / הנקודה / הנקודתיים, לכל היותר 8 מילים. */
  function diburWords(text) {
    const t = String(text || '').replace(/^\s*[([]?[א-ת]{1,3}[)\].]\s+/, ''); // «(ג)» / «ג.» בראש
    let end = T.diburEnd(t, 'dash', 90);
    if (end < 0) end = T.diburEnd(t, 'period', 90);
    let ws = T.words(end > 0 ? t.slice(0, end) : t);
    // «וכו'», «כו'», «וגו'» אינם חלק מן הציטוט
    ws = ws.filter((w) => !/^(וכו|כו|וגו|גו|וכולי|וכו׳)$/.test(w));
    return ws.slice(0, 8);
  }

  /** מחפש את המילים ברצף בשורות [from, to); מחזיר { line, len } — ההתאמה הארוכה ביותר (מינימום minLen). */
  function findSeq(base, ws, from, to, minLen) {
    if (ws.length < minLen) return null;
    // המילה הנדירה מבין שלוש הראשונות — עוגן החיפוש
    let pivot = 0;
    let best = Infinity;
    for (let k = 0; k < Math.min(3, ws.length); k++) {
      const n = (base.index.get(ws[k]) || []).length;
      if (n && n < best) { best = n; pivot = k; }
    }
    const hits = base.index.get(ws[pivot]);
    if (!hits) return null;
    let found = null;
    for (const code of hits) {
      const line = Math.floor(code / 4096);
      if (line < from || line >= to) continue;
      const pos = (code % 4096) - pivot;
      if (pos < 0) continue;
      const lw = base.lineWords[line];
      let len = 0;
      while (len < ws.length && pos + len < lw.length && (lw[pos + len] === ws[len] || (ws[len].length > 3 && lw[pos + len].startsWith(ws[len])))) len++;
      if (len < Math.max(minLen, pivot + 1)) continue;
      if (!found || len > found.len) found = { line, len };
      if (len === ws.length) break; // ההתאמה הראשונה המלאה, לפי סדר הספר
    }
    return found;
  }

  /** ציון מובנה: [{ unit, n }] מתוך «פרק ג פסוק ה» / «סימן יב סעיף ד» / «פרק ג, ה». */
  function parseRef(text) {
    const ws = T.words(text);
    const out = [];
    for (let i = 0; i < ws.length; i++) {
      if (UNIT_SET.has(ws[i]) && i + 1 < ws.length && isNumeral(ws[i + 1])) { out.push({ unit: ws[i], n: T.gem(ws[i + 1]) }); i++; }
      else if (isNumeral(ws[i]) && out.length && i === ws.length - 1) out.push({ unit: '', n: T.gem(ws[i]) });
    }
    return out;
  }

  /** הכותרת בספר שמתאימה לטקסט (שווה, או מסתיימת בו), בעדיפות לזו שבטווח ושאחרי המקום. */
  function matchHeading(base, text, within, after) {
    const n = T.norm(text);
    if (!n) return null;
    const cand = base.heads.filter((h) => h.norm === n || h.norm.endsWith(' ' + n) || (n.length > 6 && n.endsWith(' ' + h.norm)));
    if (!cand.length) return null;
    const inRange = (h) => !within || (h.line >= within.line && h.line < within.end);
    return cand.find((h) => inRange(h) && h.line >= after) || cand.find(inRange) || cand.find((h) => h.line >= after) || cand[0];
  }

  /** הפסקה ה-n (1 ואילך) בטווח הכותרת (כותרות משנה שבתוכו — אינן נמנות); null כשאין. */
  function nthParagraph(base, head, n) {
    let k = 0;
    for (let i = head.line + 1; i < head.end; i++) {
      const p = base.parsed[i];
      if (p && p.kind === 'p' && ++k === n) return i;
    }
    return null;
  }
  /** תת-כותרת ה-n בטווח (לפי סדר), ברמה הבאה. */
  function nthSubHeading(base, head, n) {
    const subs = base.heads.filter((h) => h.line > head.line && h.line < head.end);
    if (!subs.length) return null;
    const lvl = Math.min(...subs.map((h) => h.level));
    const direct = subs.filter((h) => h.level === lvl);
    return direct[n - 1] || null;
  }

  /** פותר ציון מובנה ← { head, line } או null. */
  function resolveRef(base, refs, ctx) {
    let head = null;
    let line = null;
    for (let k = 0; k < refs.length; k++) {
      const r = refs[k];
      const label = r.unit ? r.unit + ' ' + T.numeral(r.n) : T.numeral(r.n);
      const h = matchHeading(base, label, head || (k === 0 ? ctx.section : null), head ? head.line : ctx.pos);
      if (h && (!head || (h.line > head.line && h.line < head.end))) { head = h; line = h.line; continue; }
      const scope = head || ctx.section;
      if (!scope) return head ? { head, line } : null;
      const sub = nthSubHeading(base, scope, r.n);
      const para = nthParagraph(base, scope, r.n);
      if (para != null && (!sub || k === refs.length - 1)) { line = para; break; }
      if (sub) { head = sub; line = sub.line; continue; }
      break;
    }
    return head || line != null ? { head, line } : null;
  }

  const looksLikeHeading = (p) => {
    if (p.heading) return true;
    const t = String(p.text || '').trim();
    if (!t || t.length > 60) return false;
    if (/[.:;,]$/.test(t)) return false;
    return T.words(t).length <= 7;
  };

  /**
   * paragraphs: [{ text, html, heading }] (heading — רמת כותרת במסמך, 0 לפסקה)
   * מחזיר: { items: [{ i, html, text, anchor, method, isHeading }], stats }
   *   method: 'heading' · 'ref' · 'dibur' · 'marker' · 'continue' · 'none'
   */
  function anchorDocument(baseLines, paragraphs, opts) {
    const base = baseLines.heads ? baseLines : prepareBase(baseLines);
    const o = Object.assign({ useHeadings: true, useDibur: true }, opts || {});
    const ctx = { pos: 0, section: null, last: null, pending: null };
    const items = [];
    const stats = { heading: 0, ref: 0, dibur: 0, marker: 0, continue: 0, none: 0 };

    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i];
      const text = String(p.text || '').trim();
      if (!text) continue;

      // 1. כותרות וציונים
      if (o.useHeadings && looksLikeHeading(p)) {
        const refs = parseRef(text);
        let res = null;
        let method = 'heading';
        const h = matchHeading(base, text, null, ctx.pos);
        if (h) res = { head: h, line: h.line };
        else if (refs.length) { res = resolveRef(base, refs, ctx); method = 'ref'; }
        if (res) {
          if (res.head) { ctx.section = res.head; }
          // עוגן של כותרת — הפסקה הראשונה שבטווחה (פירוש נכתב מול פסקה ולא מול כותרת)
          let line = res.line;
          const pl = base.parsed[line];
          if (pl && pl.kind === 'h') {
            for (let k = line + 1; k < base.lines.length; k++) { const q = base.parsed[k]; if (q && q.kind === 'p') { line = k; break; } }
          }
          res.line = line;
          ctx.pos = line;
          ctx.pending = line;
          stats[method]++;
          items.push({ i, html: p.html, text, anchor: res.line, method, isHeading: true });
          continue;
        }
      }

      // 2. דיבור המתחיל
      let anchor = null;
      let method = null;
      if (o.useDibur) {
        const ws = diburWords(text);
        const sec = ctx.section;
        const end = base.lines.length;
        const tries = [];
        if (sec) tries.push([Math.max(ctx.pos, sec.line), sec.end, 2], [sec.line, sec.end, 2]);
        tries.push([ctx.pos, end, 3], [0, end, 4]);
        // התאמה מלאה (כל מילות הדיבור) — הראשונה לפי סדר החיפוש; חלקית (60% לפחות) — רק כשאין מלאה בשום מקום
        const need = Math.max(2, Math.ceil(ws.length * 0.6));
        let partial = null;
        for (const [from, to, min] of tries) {
          const f = findSeq(base, ws, from, to, Math.min(Math.max(min, need), Math.max(2, ws.length)));
          if (!f) continue;
          if (f.len === ws.length) { anchor = f.line; method = 'dibur'; partial = null; break; }
          if (!partial || f.len > partial.len) partial = f;
        }
        if (anchor == null && partial) { anchor = partial.line; method = 'dibur'; }
      }
      // 3. אות בראש הפסקה — «(ג)» / «ג.» — הפסקה ה-N בטווח הכותרת
      if (anchor == null && ctx.section) {
        const m = /^\s*[([]([א-ת]{1,3})[)\]]|^\s*([א-ת]{1,3})[.)]\s/.exec(text);
        if (m) {
          const n = T.gem(m[1] || m[2]);
          const line = n ? nthParagraph(base, ctx.section, n) : null;
          if (line != null) { anchor = line; method = 'marker'; }
        }
      }
      if (anchor == null && ctx.pending != null) { anchor = ctx.pending; method = 'heading'; }
      else if (anchor == null && ctx.last != null) { anchor = ctx.last; method = 'continue'; }
      if (anchor == null) { method = 'none'; }
      else { ctx.pos = anchor; ctx.last = anchor; }
      ctx.pending = null;
      // כותרת הטווח מתעדכנת לפי מקום העוגן
      if (anchor != null && method === 'dibur') {
        const inner = base.heads.filter((h) => h.line <= anchor && anchor < h.end);
        if (inner.length) ctx.section = inner[inner.length - 1];
      }
      stats[method]++;
      items.push({ i, html: p.html, text, anchor, method, isHeading: false });
    }
    return { items, stats, base };
  }

  /** קיבוץ לפי עוגן: Map(שורה ← [html, …]); כותרות שנפתרו אינן נכנסות כתוכן אלא אם keepHeadings. */
  function groupByAnchor(items, keepHeadings) {
    const out = new Map();
    for (const it of items) {
      if (it.anchor == null) continue;
      if (it.isHeading && !keepHeadings) continue;
      if (!out.has(it.anchor)) out.set(it.anchor, []);
      out.get(it.anchor).push(it.html);
    }
    return out;
  }

  root.ChelkiAnchor = { prepareBase, anchorDocument, groupByAnchor, diburWords, parseRef, findSeq };
})(typeof self !== 'undefined' ? self : this);
