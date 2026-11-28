/**
 * וורד ל«חלקי בתורה», בלי ספריות חיצוניות:
 *  · readDocx(bytes) — פסקאות המסמך [{ text, html, heading }] לייבוא (הדגשה, נטוי, קו תחתון,
 *    גופן וגודל, יישור; רמת כותרת לפי הסגנון או outlineLvl).
 *  · buildDocx(model) — קובץ הגיבוי: לכל כותרת משנה שיש עליה פירוש — טבלה שקופה, פסקת הספר
 *    מול פסקאות הפירוש, מימין לשמאל, בגופנים ובגדלים שנבחרו.
 */
(function (root) {
  'use strict';

  const Z = root.ChelkiZip;
  const T = root.ChelkiText;
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  // ══ קריאה ══
  const attr = (el, name) => (el ? el.getAttributeNS(W, name) || el.getAttribute('w:' + name) : null);
  const child = (el, name) => (el ? [...el.childNodes].find((c) => c.localName === name) : null);
  const onOff = (el) => !!el && !/^(0|false|off)$/i.test(attr(el, 'val') || '');

  async function readDocx(buffer) {
    const files = Z.read(buffer);
    const get = async (n) => { const f = files.get(n); return f ? new TextDecoder().decode(await f()) : null; };
    const docXml = await get('word/document.xml');
    if (!docXml) throw new Error('לא נמצא word/document.xml');
    const stylesXml = await get('word/styles.xml');
    const parser = new DOMParser();
    const styleLevel = new Map();
    const styleBold = new Set();
    if (stylesXml) {
      const sd = parser.parseFromString(stylesXml, 'application/xml');
      for (const s of sd.getElementsByTagNameNS(W, 'style')) {
        const id = attr(s, 'styleId');
        const name = attr(child(s, 'name'), 'val') || '';
        const ppr = child(s, 'pPr');
        const ol = attr(child(ppr, 'outlineLvl'), 'val');
        let lvl = ol != null && Number(ol) < 9 ? Number(ol) + 1 : 0;
        const m = /(?:heading|כותרת)\s*(\d)/i.exec(name) || /^Heading(\d)$/i.exec(id || '');
        if (!lvl && m) lvl = Number(m[1]);
        if (/^title$/i.test(name) || /^כותרת טקסט$/.test(name)) lvl = 1;
        if (lvl) styleLevel.set(id, lvl);
        const rpr = child(s, 'rPr');
        if (onOff(child(rpr, 'b')) || onOff(child(rpr, 'bCs'))) styleBold.add(id);
      }
    }
    const doc = parser.parseFromString(docXml, 'application/xml');
    const body = doc.getElementsByTagNameNS(W, 'body')[0];
    const out = [];
    const paras = body ? body.getElementsByTagNameNS(W, 'p') : [];
    for (const p of paras) {
      const ppr = child(p, 'pPr');
      const sid = attr(child(ppr, 'pStyle'), 'val');
      let heading = styleLevel.get(sid) || 0;
      const ol = attr(child(ppr, 'outlineLvl'), 'val');
      if (ol != null && Number(ol) < 9) heading = Number(ol) + 1;
      const jc = attr(child(ppr, 'jc'), 'val');
      let html = '';
      let text = '';
      for (const r of p.getElementsByTagNameNS(W, 'r')) {
        const rpr = child(r, 'rPr');
        let t = '';
        for (const c of r.childNodes) {
          if (c.localName === 't') t += c.textContent;
          else if (c.localName === 'tab') t += ' ';
          else if (c.localName === 'br' || c.localName === 'cr') t += '\n';
          else if (c.localName === 'noBreakHyphen') t += '-';
        }
        if (!t) continue;
        text += t;
        const st = [];
        const b = onOff(child(rpr, 'b')) || onOff(child(rpr, 'bCs')) || (styleBold.has(sid) && !child(rpr, 'b'));
        const i = onOff(child(rpr, 'i')) || onOff(child(rpr, 'iCs'));
        const u = child(rpr, 'u') && attr(child(rpr, 'u'), 'val') !== 'none';
        const font = attr(child(rpr, 'rFonts'), 'cs') || attr(child(rpr, 'rFonts'), 'ascii');
        const sz = attr(child(rpr, 'szCs'), 'val') || attr(child(rpr, 'sz'), 'val');
        if (font) st.push(`font-family: '${font.replace(/'/g, '')}'`);
        if (sz) st.push(`font-size: ${Number(sz) / 2}pt`);
        let h = T.escapeHtml(t).replace(/\n/g, '<br>');
        if (st.length) h = `<span style="${st.join('; ')}">${h}</span>`;
        if (u) h = `<u>${h}</u>`;
        if (i) h = `<i>${h}</i>`;
        if (b) h = `<b>${h}</b>`;
        html += h;
      }
      if (!text.trim()) continue;
      const align = { both: 'justify', distribute: 'justify', center: 'center', left: 'left', right: 'right', start: 'right', end: 'left' }[jc];
      out.push({ text, heading, html: `<p${align ? ` style="text-align: ${align}"` : ''}>${html}</p>` });
    }
    return out;
  }

  /** טקסט פשוט / markdown / html ← פסקאות. */
  function readPlain(text, kind) {
    if (kind === 'html') {
      const d = new DOMParser().parseFromString(text, 'text/html');
      const out = [];
      for (const el of d.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,div:not(:has(p,div,h1,h2,h3,h4,li))')) {
        const t = el.textContent.trim();
        if (!t) continue;
        const h = /^H(\d)$/.exec(el.tagName);
        out.push({ text: t, heading: h ? Number(h[1]) : 0, html: T.sanitize(el.outerHTML) });
      }
      return out;
    }
    const out = [];
    for (const raw of String(text).replace(/^﻿/, '').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      const md = /^(#{1,6})\s+(.*)$/.exec(line);
      if (md && kind === 'md') { out.push({ text: md[2], heading: md[1].length, html: `<p><b>${T.escapeHtml(md[2])}</b></p>` }); continue; }
      let h = T.escapeHtml(line);
      if (kind === 'md') h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
      out.push({ text: line.replace(/\*\*?/g, ''), heading: 0, html: `<p>${h}</p>` });
    }
    return out;
  }

  // ══ כתיבה ══
  const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const halfPts = (px) => Math.max(2, Math.round(px * 0.75 * 2)); // px ← חצאי נקודה

  /** גודל CSS ← px (בהקשר גודל בסיס). */
  function cssSizePx(v, basePx) {
    const m = /^([\d.]+)\s*(px|pt|em|rem|%)?$/.exec(String(v || '').trim());
    if (!m) return null;
    const n = Number(m[1]);
    switch (m[2]) {
      case 'pt': return n / 0.75;
      case 'em': return n * basePx;
      case 'rem': return n * 16;
      case '%': return (n / 100) * basePx;
      default: return n;
    }
  }

  /**
   * HTML מעוצב (אחרי קישוט) ← פסקאות w:p. ctx: { font, sizePx, dh: { bold, font, sizePct }, roundPct, squarePct }
   */
  function htmlToParas(html, ctx, decorate) {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    if (decorate) decorate(div);
    const ps = div.querySelectorAll('p').length ? [...div.querySelectorAll('p')] : [div];
    return ps.map((p) => {
      const align = p.style && p.style.textAlign;
      const jc = { justify: 'both', center: 'center', left: 'right', right: '' }[align] || (ctx.justify ? 'both' : '');
      let runs = '';
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (n.nodeType === 1) {
          if (n.tagName === 'BR') runs += '<w:r><w:br/></w:r>';
          continue;
        }
        const t = n.nodeValue;
        if (!t) continue;
        let bold = false; let ital = false; let und = false; let font = ctx.font; let px = ctx.sizePx; let vert = '';
        let scale = 1;
        const chain = [];
        for (let e = n.parentElement; e && e !== p.parentElement; e = e.parentElement) chain.unshift(e);
        for (const e of chain) {
          const tg = e.tagName;
          if (tg === 'B' || tg === 'STRONG') bold = true;
          if (tg === 'I' || tg === 'EM') ital = true;
          if (tg === 'U') und = true;
          if (tg === 'SMALL') scale *= 0.85;
          if (tg === 'BIG') scale *= 1.2;
          if (tg === 'SUP') vert = 'superscript';
          if (tg === 'SUB') vert = 'subscript';
          if (e.classList.contains('dh')) {
            if (ctx.dh.bold) bold = true;
            if (ctx.dh.font) font = ctx.dh.font;
            if (ctx.dh.sizePct) scale *= ctx.dh.sizePct / 100;
          }
          if (e.classList.contains('br-r')) scale *= (ctx.roundPct || 100) / 100;
          if (e.classList.contains('br-s')) scale *= (ctx.squarePct || 100) / 100;
          const s = e.style;
          if (s) {
            if (s.fontFamily) font = s.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
            if (s.fontSize) { const v = cssSizePx(s.fontSize, px); if (v) px = v; }
            if (s.fontWeight) bold = Number(s.fontWeight) >= 600 || s.fontWeight === 'bold';
            if (s.fontStyle === 'italic') ital = true;
            if (/underline/.test(s.textDecoration || '')) und = true;
          }
        }
        const sz = halfPts(px * scale);
        const rpr = `<w:rPr><w:rFonts w:ascii="${xmlEsc(font)}" w:hAnsi="${xmlEsc(font)}" w:cs="${xmlEsc(font)}"/>${bold ? '<w:b/><w:bCs/>' : ''}${ital ? '<w:i/><w:iCs/>' : ''}${und ? '<w:u w:val="single"/>' : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>${vert ? `<w:vertAlign w:val="${vert}"/>` : ''}<w:rtl/></w:rPr>`;
        runs += `<w:r>${rpr}<w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>`;
      }
      return `<w:p><w:pPr><w:bidi/><w:spacing w:after="80" w:line="${ctx.line || 276}" w:lineRule="auto"/>${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${runs}</w:p>`;
    });
  }

  const NO_BORDERS = '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
  /** בטבלה מימין לשמאל (bidiVisual) וורד מחליף בין left ל-right בגבולות התא — לכן «right» הוא הצד הפנימי של העמודה הימנית. */
  /** תא: רוחב ב-twips, תוכן — מערך w:p; גבול צד דק ובהיר (הקו החוצץ) כשמבוקש. */
  function cell(widthTw, paras, opts) {
    const o = opts || {};
    const border = o.divider ? `<w:tcBorders><w:${o.divider} w:val="single" w:sz="4" w:space="0" w:color="D9D2C5"/></w:tcBorders>` : '';
    const span = o.span ? `<w:gridSpan w:val="${o.span}"/>` : '';
    const content = paras.length ? paras.join('') : '<w:p><w:pPr><w:bidi/></w:pPr></w:p>';
    return `<w:tc><w:tcPr><w:tcW w:w="${widthTw}" w:type="dxa"/>${span}${border}<w:tcMar><w:top w:w="40" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar></w:tcPr>${content}</w:tc>`;
  }
  const plainPara = (text, font, halfPt, bold, color, jc) =>
    `<w:p><w:pPr><w:bidi/><w:spacing w:after="60"/>${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="${xmlEsc(font)}" w:hAnsi="${xmlEsc(font)}" w:cs="${xmlEsc(font)}"/>${bold ? '<w:b/><w:bCs/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}<w:sz w:val="${halfPt}"/><w:szCs w:val="${halfPt}"/><w:rtl/></w:rPr><w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r></w:p>`;

  /**
   * model: {
   *   title, tagline, bookTitle, layout ('one'|'both'|'below'),
   *   colTitles: { base, a, b }, hasB,
   *   style: { baseFont, basePx, commFont, commPx, headFont, dh, roundPct, squarePct },
   *   sections: [{ path: ['פרק א', …], rows: [{ baseHtml, a, b }] }],
   *   decorate: fn(div) — קישוט הפירוש (סוגריים, דיבור)
   * } ← Uint8Array (docx)
   */
  function buildDocx(model) {
    const st = model.style;
    const PAGE_W = 11906; const MARGIN = 1000; const usable = PAGE_W - 2 * MARGIN;
    const layout = model.hasB ? model.layout : 'one';
    // רוחב העמודות: הספר ⅖, הפירוש ⅗ (שני מדורים מן הצדדים — 30/40/30)
    const cols = layout === 'both' ? [0.3, 0.4, 0.3] : [0.42, 0.58];
    const widths = cols.map((c) => Math.round(c * usable));
    const baseCtx = { font: st.baseFont, sizePx: st.basePx, dh: {}, justify: true, line: 288 };
    const commCtx = { font: st.commFont, sizePx: st.commPx, dh: st.dh || {}, roundPct: st.roundPct, squarePct: st.squarePct, justify: true, line: 264 };
    const baseParas = (html) => htmlToParas(`<p>${T.cleanBaseHtml(html)}</p>`, baseCtx, (d) => T.decorateBrackets(d));
    const commParas = (html) => (T.isEmptyHtml(html) ? [] : htmlToParas(html, commCtx, model.decorate));

    let body = '';
    body += plainPara(model.title, st.headFont, 40, true, '8A5A1C', 'center');
    if (model.tagline) body += plainPara(model.tagline, st.headFont, 22, false, '7A4F19', 'center');
    body += plainPara(model.bookTitle, st.headFont, 32, true, '', 'center');

    // שורת כותרות הטורים — לכל מקטע כותרותיו (באוסף: שם הספר ושם הפירוש של כל ספר), ואם אין — של הקובץ
    const headRow = (ct) => {
      const hp = (t) => [plainPara(t || '', st.headFont, 24, true, '7A4F19', 'center')];
      const cells = layout === 'both'
        ? [cell(widths[0], hp(ct.a)), cell(widths[1], hp(ct.base)), cell(widths[2], hp(ct.b))]
        : [cell(widths[0], hp(ct.base)), cell(widths[1], hp(ct.a))];
      return `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${cells.join('')}</w:tr>`;
    };

    // כותרת שכבר הודפסה במקטע הקודם (אותו ספר, אותו פרק) — אינה חוזרת; רק הרמות שהשתנו
    let prevPath = [];
    for (const sec of model.sections) {
      let same = 0;
      while (same < sec.path.length && same < prevPath.length && sec.path[same] === prevPath[same]) same++;
      prevPath = sec.path;
      sec.path.forEach((h, k) => {
        if (k < same) return;
        const lvl = Math.min(3, k + 1);
        body += `<w:p><w:pPr><w:pStyle w:val="Heading${lvl}"/><w:bidi/></w:pPr><w:r><w:rPr><w:rtl/></w:rPr><w:t xml:space="preserve">${xmlEsc(h)}</w:t></w:r></w:p>`;
      });
      let rows = '';
      for (const r of sec.rows) {
        if (r.isHeading) {
          const span = widths.length;
          rows += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(usable, [plainPara(r.text, st.headFont, 24, true, '7A4F19', '')], { span })}</w:tr>`;
          continue;
        }
        if (layout === 'both') {
          rows += `<w:tr>${cell(widths[0], commParas(r.a), { divider: 'right' })}${cell(widths[1], baseParas(r.baseHtml))}${cell(widths[2], commParas(r.b), { divider: 'left' })}</w:tr>`;
        } else {
          rows += `<w:tr>${cell(widths[0], baseParas(r.baseHtml), { divider: 'right' })}${cell(widths[1], commParas(r.a))}</w:tr>`;
          if (layout === 'below' && !T.isEmptyHtml(r.b)) {
            const bt = (sec.colTitles || model.colTitles).b;
            const label = bt ? [plainPara(bt, st.headFont, 20, true, '7A4F19', '')] : [];
            rows += `<w:tr>${cell(usable, label.concat(commParas(r.b)), { span: 2 })}</w:tr>`;
          }
        }
      }
      const grid = widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('');
      body += `<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="${usable}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${NO_BORDERS}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${headRow(sec.colTitles || model.colTitles)}${rows}</w:tbl>`;
      body += '<w:p><w:pPr><w:bidi/></w:pPr></w:p>';
    }

    const sect = `<w:sectPr><w:pgSz w:w="${PAGE_W}" w:h="16838"/><w:pgMar w:top="1000" w:right="${MARGIN}" w:bottom="1000" w:left="${MARGIN}" w:header="600" w:footer="600" w:gutter="0"/><w:bidi/></w:sectPr>`;
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${W}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}${sect}</w:body></w:document>`;
    const hf = xmlEsc(st.headFont);
    const bf = xmlEsc(st.commFont);
    const heading = (n, sz) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:rFonts w:ascii="${hf}" w:hAnsi="${hf}" w:cs="${hf}"/><w:b/><w:bCs/><w:color w:val="7A4F19"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr></w:style>`;
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${bf}" w:hAnsi="${bf}" w:cs="${bf}"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="he-IL" w:bidi="he-IL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:bidi/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:bidi/></w:pPr><w:rPr><w:rtl/></w:rPr></w:style>${heading(1, 34)}${heading(2, 30)}${heading(3, 26)}<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/styles.xml', data: stylesXml },
      { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xmlEsc(model.title + ' — ' + model.bookTitle)}</dc:title><dc:creator>חלקי בתורה</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>` },
    ];
    return Z.write(files);
  }

  root.ChelkiDocx = { readDocx, readPlain, buildDocx, htmlToParas };
})(typeof self !== 'undefined' ? self : this);
