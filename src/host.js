/**
 * שכבת המארח של «חלקי בתורה»: כל מה שתלוי בסביבה — ערכת נושא, העדפות, קבצי העבודה,
 * קריאת ספרי הספרייה, מצב הקורא, קבצי הלומד (ייבוא וגיבוי) — נמצא כאן, ושאר הקוד אינו
 * פונה ל-window.Otzaria ישירות. המבנה כב«המשנה המסורה» (host.js שם).
 *
 * מחוץ לאוצריא (פתיחת הדף בדפדפן לבדיקה) — ברירות מחדל: העדפות וקבצי העבודה
 * ב-localStorage, ספר לדוגמה מ-window.CHELKI_DEMO (build/demo.js), ובחירת קבצים בדפדפן.
 */
(function (root) {
  'use strict';

  const O = root.Otzaria;
  const inOtzaria = !!(O && typeof O.call === 'function' && typeof O.on === 'function');
  const LOCAL_PREFIX = 'chelki-batorah:';
  const BOOT_WAIT_MS = 4000;
  const CHUNK = 5000; // תקרת library.getBookContent

  /** קריאה למארח שלעולם אינה זורקת: { success, data, error }. */
  async function call(method, payload) {
    if (!inOtzaria) return { success: false, data: null, error: { code: 'no-host', message: 'אין מארח' } };
    try {
      const res = await O.call(method, payload || {});
      return res && typeof res === 'object' ? res : { success: false, data: null, error: { code: 'bad-response', message: '' } };
    } catch (e) {
      return { success: false, data: null, error: { code: 'exception', message: String((e && e.message) || e) } };
    }
  }

  const lsGet = (k) => { try { const v = root.localStorage.getItem(LOCAL_PREFIX + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { root.localStorage.setItem(LOCAL_PREFIX + k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  // בדפדפן: קבצים שנבחרו נשמרים בזיכרון לפי אסימון מדומה
  const browserFiles = new Map();

  const Host = {
    inOtzaria,
    call,

    start(onBoot, onTheme) {
      let booted = false;
      const boot = (payload) => {
        if (booted) { if (payload && payload.theme) onTheme(payload.theme); return; }
        booted = true;
        onBoot(payload || {});
      };
      if (!inOtzaria) { setTimeout(() => boot({ standalone: true }), 0); return; }
      try {
        O.on('plugin.boot', boot);
        O.on('theme.changed', (theme) => onTheme(theme));
      } catch (e) { setTimeout(() => boot({}), 0); return; }
      setTimeout(() => { if (!booted) boot({ late: true }); }, BOOT_WAIT_MS);
    },

    onEvent(name, fn) {
      if (!inOtzaria) return;
      try { O.on(name, fn); } catch (e) { /* אירוע לא נתמך */ }
    },

    async getTheme() {
      const res = await call('app.getTheme');
      return res.success ? res.data : null;
    },

    // ── העדפות (storage) ──
    async load(key) {
      if (inOtzaria) { const res = await call('storage.get', { key }); return res.success ? res.data : null; }
      return lsGet(key);
    },
    async save(key, value) {
      if (value == null) return false;
      if (inOtzaria) { const res = await call('storage.set', { key, value }); return !!res.success; }
      return lsSet(key, value);
    },

    // ── קבצי העבודה: המרחב הפרטי של התוסף (fs.writeFile / readFile — בלי הרשאה) ──
    async readWork(path) {
      if (!inOtzaria) return lsGet('file:' + path);
      const res = await call('fs.readFile', { path });
      if (!res.success || !res.data) return null;
      try { return JSON.parse(res.data.content); } catch (e) { return null; }
    },
    async writeWork(path, obj) {
      const content = JSON.stringify(obj);
      if (!inOtzaria) return lsSet('file:' + path, obj);
      const res = await call('fs.writeFile', { path, content });
      return !!res.success;
    },
    async listWorks(dir) {
      if (!inOtzaria) {
        const out = [];
        try {
          for (let i = 0; i < root.localStorage.length; i++) {
            const k = root.localStorage.key(i);
            if (k && k.startsWith(LOCAL_PREFIX + 'file:' + dir + '/')) out.push({ path: k.slice((LOCAL_PREFIX + 'file:').length), modified: '' });
          }
        } catch (e) { /* אין אחסון */ }
        return out;
      }
      const res = await call('fs.listDir', { path: dir });
      return res.success && res.data ? (res.data.entries || []).filter((e) => e.type === 'file') : [];
    },
    async deleteWork(path) {
      if (!inOtzaria) { try { root.localStorage.removeItem(LOCAL_PREFIX + 'file:' + path); } catch (e) { /**/ } return true; }
      const res = await call('fs.deleteEntry', { path });
      return !!res.success;
    },

    // ── הספרייה ──
    /** כל שורות הספר (שורת מסד = מקום במערך). onProgress(n) — מספר התווים שנקראו. */
    async bookLines(bookId, onProgress) {
      if (!inOtzaria) {
        const demo = root.CHELKI_DEMO && root.CHELKI_DEMO.books[bookId];
        return demo ? demo.lines.slice() : null;
      }
      let text = '';
      let offset = 0;
      for (let guard = 0; guard < 20000; guard++) {
        const res = await call('library.getBookContent', { bookId, offset, limit: CHUNK });
        if (!res.success) { if (offset === 0) return null; break; }
        const chunk = res.data;
        if (typeof chunk !== 'string' || !chunk.length) break;
        text += chunk;
        offset += chunk.length;
        if (onProgress) onProgress(offset);
        if (chunk.length < CHUNK) break;
      }
      return text.split(/\r?\n/);
    },
    async bookToc(bookId) {
      if (!inOtzaria) { const d = root.CHELKI_DEMO && root.CHELKI_DEMO.books[bookId]; return d ? d.toc || [] : []; }
      const res = await call('library.getBookToc', { bookId });
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
    async findBooks(query) {
      if (!inOtzaria) {
        const books = (root.CHELKI_DEMO && root.CHELKI_DEMO.books) || {};
        return Object.keys(books).filter((t) => t.includes(query)).map((t) => ({ bookId: t, title: t }));
      }
      const res = await call('library.findBooks', { query, limit: 40 });
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
    async libraryTree(path) {
      if (!inOtzaria) return root.CHELKI_DEMO ? root.CHELKI_DEMO.tree : null;
      const res = await call('library.getTree', path ? { path, includeBooks: true } : { includeBooks: true });
      return res.success ? res.data : null;
    },

    // ── הקורא ──
    async readerState() {
      if (!inOtzaria) return root.CHELKI_DEMO ? root.CHELKI_DEMO.reader : null;
      const res = await call('reader.getCurrentState');
      return res.success ? res.data : null;
    },
    async openAt(bookId, index) {
      const res = await call('reader.openBook', { bookId, index });
      return !!(res.success && res.data !== false);
    },

    // ── קבצי הלומד: ייבוא (קריאה) וגיבוי (כתיבה) ──
    /** בחירת קובץ: { token, name } או null. */
    async pickFile(extensions, access) {
      if (!inOtzaria) {
        return new Promise((resolve) => {
          const inp = document.createElement('input');
          inp.type = 'file';
          inp.accept = extensions.map((e) => '.' + e).join(',');
          inp.onchange = () => {
            const f = inp.files && inp.files[0];
            if (!f) return resolve(null);
            const token = 'local-' + Date.now();
            browserFiles.set(token, f);
            resolve({ token, name: f.name });
          };
          inp.click();
        });
      }
      const res = await call('fs.pickUserFile', { title: 'בחירת קובץ הערות', extensions, access: access || 'read' });
      if (!res.success || !res.data || res.data.cancelled) return res.success ? null : { error: res.error };
      return { token: res.data.token, name: res.data.name, url: res.data.url };
    },
    /** בתי הקובץ (ArrayBuffer) לפי אסימון שמור, או null. */
    async fileBytes(token) {
      if (!inOtzaria) { const f = browserFiles.get(token); return f ? f.arrayBuffer() : null; }
      const res = await call('fs.resolveFileUrl', { token });
      if (!res.success || !res.data || !res.data.url) return null;
      try {
        const r = await fetch(res.data.url);
        return r.ok ? await r.arrayBuffer() : null;
      } catch (e) { return null; }
    },
    /** פרטי ספר בספרייה (categoryPath וכו'), או null. */
    async bookMeta(bookId) {
      if (!inOtzaria) return root.CHELKI_DEMO && root.CHELKI_DEMO.meta ? root.CHELKI_DEMO.meta[bookId] || null : null;
      const res = await call('library.getBookMetadata', { bookId });
      return res.success ? res.data : null;
    },
    /** העתקה ללוח; true כשהצליחה. */
    async copy(text) {
      try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* ננסה בדרך הישנה */ }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.append(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) { return false; }
    },
    /** כתובת לטעינת קובץ שנבחר (PDF), לפי אסימון שמור; null כשאינו נגיש. */
    async fileUrl(token) {
      if (!inOtzaria) { const f = browserFiles.get(token); return f ? URL.createObjectURL(f) : null; }
      const res = await call('fs.resolveFileUrl', { token });
      return res.success && res.data && res.data.url ? res.data.url : null;
    },
    /**
     * כתיבת קובץ בינארי (docx) אל קובץ הלומד. בלי targetToken — דיאלוג «שמור בשם»;
     * עם targetToken — כתיבה במקום, בלי דיאלוג. מחזיר { token, name } / { cancelled } / { error }.
     */
    async writeUserFile(blob, suggestedName, targetToken, ext, dialogTitle) {
      const extension = ext || 'docx';
      if (!inOtzaria) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = suggestedName + '.' + extension;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        return { token: 'local-download', name: a.download };
      }
      const begin = await call('fs.beginBinaryWrite', { purpose: 'user-file', expectedSize: blob.size });
      if (!begin.success || !begin.data) return { error: begin.error };
      try {
        const put = await fetch(begin.data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream' }, body: blob });
        if (!put.ok) { await call('fs.abortBinaryWrite', { writeToken: begin.data.writeToken }); return { error: { code: 'put-' + put.status } }; }
      } catch (e) {
        await call('fs.abortBinaryWrite', { writeToken: begin.data.writeToken });
        return { error: { code: 'put', message: String(e) } };
      }
      const payload = { writeToken: begin.data.writeToken };
      if (targetToken) payload.targetToken = targetToken;
      else Object.assign(payload, { suggestedName, extension, title: dialogTitle || 'גיבוי הפירוש לקובץ וורד' });
      const res = await call('fs.commitUserFileWrite', payload);
      if (!res.success) return { error: res.error };
      if (res.data && res.data.cancelled) return { cancelled: true };
      return { token: res.data.token, name: res.data.name };
    },

    /** סריקה מחדש של התיקיות האישיות של אוצריא; { addedBooks, updatedBooks } או null. */
    async refreshUserBooks() {
      const res = await call('library.refreshUserBooks');
      return res.success ? res.data : null;
    },
    async searchOptions() {
      const res = await call('search.getOptions', {});
      return res.success ? res.data : null;
    },
    /** חיפוש במנוע של אוצריא; מחזיר { results, total, truncated } או { error }. */
    async searchQuery(params, max) {
      if (!inOtzaria || typeof O.call !== 'function') return { error: { code: 'no-host' } };
      const out = { results: [], total: 0, truncated: false };
      try {
        const it = O.call('search.query', params);
        if (it && typeof it[Symbol.asyncIterator] === 'function') {
          for await (const chunk of it) {
            if (chunk.total != null) out.total = chunk.total;
            if (chunk.truncated) out.truncated = true;
            if (chunk.results) out.results.push(...chunk.results);
            if (out.results.length >= (max || 500)) break;
          }
        } else {
          const res = await it;
          if (res && res.success === false) return { error: res.error };
          const d = res && res.data ? res.data : res;
          if (d && d.results) { out.results = d.results; out.total = d.total || d.results.length; }
        }
      } catch (e) { return { error: { code: 'exception', message: String((e && e.message) || e) } }; }
      return out;
    },
    async openSearchTab(query, settings) {
      const res = await call('reader.openSearchTab', { query, autoSearch: true, settings: settings || undefined });
      return !!res.success;
    },
    async unsaved(on) {
      await call('ui.setUnsavedChanges', on ? { hasChanges: true, message: 'הפירוש שבעריכה טרם נשמר' } : { hasChanges: false });
    },
    async installedFonts() {
      const res = await call('fonts.listInstalled');
      return res.success && res.data && Array.isArray(res.data.families) ? res.data.families : null;
    },
  };

  root.ChelkiHost = Host;
})(typeof self !== 'undefined' ? self : this);
