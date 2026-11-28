/* ספר לדוגמה לבדיקת התוסף מחוץ לאוצריא (אינו נארז). הנוסח — משפטים שנכתבו לבדיקה בלבד. */
(function () {
  const lines = ['<h1>ספר הדוגמה</h1>'];
  const topics = ['בעניין לימוד התורה', 'בעניין תפילה בכוונה', 'בעניין גמילות חסדים', 'בעניין שמירת הלשון', 'בעניין כבוד חכמים'];
  const verbs = ['ראוי לאדם', 'חייב כל אחד', 'מצוה על הלומד', 'אמרו חכמים שיש', 'נהגו הראשונים'];
  const objs = ['להתמיד בלימודו בכל יום (ולקבוע עתים לתורה)', 'לכוון את לבו לפני שהוא פותח [כמבואר במקומו]', 'להרבות בחסד עם כל אדם', 'לשמור את פיו מדברים בטלים', 'לכבד את רבותיו ולהקשיב לדבריהם'];
  for (let c = 0; c < 5; c++) {
    lines.push(`<h2>פרק ${['א', 'ב', 'ג', 'ד', 'ה'][c]}</h2>`);
    lines.push(`<h3>${topics[c]}</h3>`);
    for (let s = 0; s < 6; s++) {
      const v = verbs[(c + s) % 5];
      const o = objs[(c * 2 + s) % 5];
      lines.push(`<b>${['א', 'ב', 'ג', 'ד', 'ה', 'ו'][s]}.</b> ${v} ${o}, ומשנה זו היא ${s + 1} במניין הפרק ${c + 1}, ובה דברים של טעם להבין ולהשכיל.`);
    }
  }
  const toc = [];
  lines.forEach((l, i) => { const m = /^<h(\d)>(.*)<\/h\d>$/.exec(l); if (m) toc.push({ text: m[2], index: i, level: Number(m[1]) }); });
  window.CHELKI_DEMO = {
    books: { 'ספר הדוגמה': { lines, toc } },
    meta: { 'קובץ הדוגמה': { title: 'קובץ הדוגמה', categoryPath: '/תלמוד בבלי/סדר מועד' } },
    tree: { title: 'ספריית הדוגמה', categories: [{ title: 'ספרי דוגמה', categories: [], books: [{ bookId: 'ספר הדוגמה', title: 'ספר הדוגמה', type: 'text' }] }], books: [] },
    reader: { currentBook: 'ספר הדוגמה', currentBookId: 'ספר הדוגמה', currentType: 'text', currentIndex: 12, openTabs: [{ id: 1, type: 'text', bookId: 'ספר הדוגמה', book: 'ספר הדוגמה', index: 12, currentRef: 'פרק ב' }, { id: null, type: null, bookId: 'חיפוש: דוגמה', book: 'חיפוש: דוגמה' }, { id: 2, type: 'pdf', bookId: 'קובץ הדוגמה', book: 'קובץ הדוגמה', index: 1 }] },
  };
})();
