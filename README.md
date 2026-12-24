# ERA library

مكتبة ملفات وروابط الكيمياء — موقع ثابت على GitHub Pages، صفحات منفصلة لكل قسم.

## الصفحات

| الصفحة | الرابط |
| --- | --- |
| الرئيسية | `index.html` |
| PDFs | `pdfs.html` |
| PDFs امتحانات | `pdfs-exams.html` |
| PDFs حصص | `pdfs-lessons.html` |
| حل اسئلة | `pdfs-lessons-solutions.html` |
| شرح | `pdfs-lessons-explanations.html` |
| LINKs | `links.html` |
| حل امتحانات | `links-exams.html` |
| حل تدريبات | `links-drills.html` |

## الملفات

- `data.json` — كل المحتوى (الملفات والروابط) في مكان واحد
- `styles.css` — التصميم والألوان والوضع الليلي
- `app.js` — بيقرأ `data.json` ويرسم كل صفحة
- `pdfs/` — ملفات الـ PDF نفسها

## إزاي تضيفي ملف PDF

1. ارفعي ملف الـ PDF جوه فولدر `pdfs/`.
2. افتحي `data.json` وزودي سطر واحد في الليسته الصح (مثال: `pdfs-exams` للامتحانات):

```json
{ "title": "امتحان 2025 - دور أول", "note": "امتحان كيمياء سنة 2025", "file": "pdfs/exam-2025.pdf" }
```

## إزاي تضيفي لينك

```json
{ "title": "حل امتحان 2025", "description": "فيديو حل امتحان 2025 كامل", "url": "https://www.youtube.com/watch?v=..." }
```

كل لينك لازم يكون معاه `description` بيقول هو إيه.

## ملاحظة

كل صفحة ليها `data-page` في أول سطر `<html>`، والقائمة الجانبية بتتبني لوحدها من `data.json`.
