/* ERA library — renders the site from data.json */

(function () {
  var THEME_KEY = 'era-theme';

  /* ---------- theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0A0A0A' : '#1F3D1A');
    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.setAttribute('aria-label', theme === 'dark' ? 'تبديل الوضع النهاري' : 'تبديل الوضع الليلي');
      btn.setAttribute('title', theme === 'dark' ? 'Light mode' : 'Dark mode');
    }
  }

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function initTheme() {
    applyTheme(currentTheme());
    var btn = document.getElementById('themeToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  }

  /* ---------- icons ---------- */
  var ICON_PDF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
  var ICON_VIEW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/></svg>';
  var ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg>';
  var ICON_LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.3 1.3"/><path d="M14 10.5a4 4 0 0 0-5.7 0L5.7 13.1a4 4 0 0 0 5.7 5.7l1.3-1.3"/></svg>';
  var ICON_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>';

  /* ---------- helpers ---------- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function fileName(path) {
    var parts = String(path).split('/');
    return parts[parts.length - 1] || 'file.pdf';
  }

  function countPdfs(section) {
    var total = 0;
    (section.groups || []).forEach(function (g) {
      total += (g.pdfs || []).length;
      (g.subgroups || []).forEach(function (sg) { total += (sg.pdfs || []).length; });
    });
    return total;
  }

  function countLinks(section) {
    var total = 0;
    (section.groups || []).forEach(function (g) { total += (g.links || []).length; });
    return total;
  }

  /* ---------- pieces ---------- */
  function pdfCard(item) {
    var card = el('article', 'card');

    var top = el('div', 'card-top');
    var icon = el('div', 'card-icon');
    icon.innerHTML = ICON_PDF;
    var head = el('div');
    head.appendChild(el('h4', 'card-title', item.title || fileName(item.file)));
    if (item.note) head.appendChild(el('p', 'card-note', item.note));
    top.appendChild(icon);
    top.appendChild(head);
    card.appendChild(top);

    var actions = el('div', 'card-actions');

    var view = el('a', 'btn btn-view');
    view.href = item.file;
    view.target = '_blank';
    view.rel = 'noopener';
    view.setAttribute('aria-label', 'View — عرض');
    view.innerHTML = ICON_VIEW + '<span>عرض</span>';

    var dl = el('a', 'btn btn-download');
    dl.href = item.file;
    dl.setAttribute('download', fileName(item.file));
    dl.setAttribute('aria-label', 'Download — تحميل');
    dl.innerHTML = ICON_DOWNLOAD + '<span>تحميل</span>';

    actions.appendChild(view);
    actions.appendChild(dl);
    card.appendChild(actions);
    return card;
  }

  function pdfBlock(items) {
    if (!items || !items.length) return el('p', 'empty', 'مفيش ملفات هنا لسه');
    var wrap = el('div', 'cards');
    items.forEach(function (item) { wrap.appendChild(pdfCard(item)); });
    return wrap;
  }

  function linkCard(item) {
    var a = el('a', 'link-card');
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    var icon = el('div', 'link-icon');
    icon.innerHTML = ICON_LINK;

    var body = el('div', 'link-body');
    body.appendChild(el('div', 'link-title', item.title || item.url));
    if (item.description) body.appendChild(el('p', 'link-desc', item.description));

    var open = el('div', 'link-open');
    open.innerHTML = ICON_OPEN;

    a.appendChild(icon);
    a.appendChild(body);
    a.appendChild(open);
    return a;
  }

  function linkBlock(items) {
    if (!items || !items.length) return el('p', 'empty', 'مفيش روابط هنا لسه');
    var ul = el('ul', 'links');
    items.forEach(function (item) {
      var li = el('li');
      li.appendChild(linkCard(item));
      ul.appendChild(li);
    });
    return ul;
  }

  function groupBlock(group, section) {
    var box = el('div', 'group');
    box.appendChild(el('h3', 'group-title', group.title));

    var hasSubgroups = (group.subgroups || []).length > 0;
    if (group.pdfs && group.pdfs.length) box.appendChild(pdfBlock(group.pdfs));
    if (group.links) box.appendChild(linkBlock(group.links));
    if (!hasSubgroups && !(group.pdfs && group.pdfs.length) && !group.links) box.appendChild(pdfBlock([]));

    (group.subgroups || []).forEach(function (sg) {
      var sub = el('div', 'subgroup');
      sub.appendChild(el('h4', 'subgroup-title', sg.title));
      sub.appendChild(pdfBlock(sg.pdfs || []));
      box.appendChild(sub);
    });

    return box;
  }

  function sectionBlock(section) {
    var wrap = el('section', 'section section-' + section.family);
    wrap.id = section.id;

    var head = el('div', 'section-head');
    head.appendChild(el('h2', null, section.title));
    var n = section.family === 'pdfs' ? countPdfs(section) : countLinks(section);
    head.appendChild(el('span', 'section-count', n ? n + (section.family === 'pdfs' ? ' ملف' : ' رابط') : 'فاضي'));
    wrap.appendChild(head);

    (section.groups || []).forEach(function (g) { wrap.appendChild(groupBlock(g, section)); });
    return wrap;
  }

  /* ---------- boot ---------- */
  function render(data) {
    var main = document.getElementById('site');
    main.textContent = '';
    (data.sections || []).forEach(function (section) { main.appendChild(sectionBlock(section)); });

    var footer = document.getElementById('footerText');
    if (footer) footer.textContent = data.footer || '';

    document.title = (data.siteName || 'ERA library') + ' — مكتبة الكيمياء';
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    fetch('data.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('data.json ' + r.status);
        return r.json();
      })
      .then(render)
      .catch(function (err) {
        var main = document.getElementById('site');
        main.innerHTML = '';
        main.appendChild(el('p', 'empty', 'مش قادر أحمّل محتوى المكتبة (' + err.message + ')'));
        console.error(err);
      });
  });
})();
