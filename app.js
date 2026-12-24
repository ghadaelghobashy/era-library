/* ERA library — multi-page renderer, driven by data.json */

(function () {
  var THEME_KEY = 'era-theme';

  /* page map: labels and navigation live here, content lives in data.json */
  var PAGES = {
    'index.html': { kind: 'home', title: 'ERA library', family: 'pdfs' },
    'pdfs.html': { kind: 'hub', title: 'PDFs', family: 'pdfs', parent: null, children: ['pdfs-exams.html', 'pdfs-lessons.html'] },
    'pdfs-exams.html': { kind: 'pdfs', title: 'PDFs امتحانات', family: 'pdfs', parent: 'pdfs.html', data: 'pdfsExams' },
    'pdfs-lessons.html': { kind: 'hub', title: 'PDFs حصص', family: 'pdfs', parent: 'pdfs.html', children: ['pdfs-lessons-solutions.html', 'pdfs-lessons-explanations.html'] },
    'pdfs-lessons-solutions.html': { kind: 'pdfs', title: 'حل اسئلة', family: 'pdfs', parent: 'pdfs-lessons.html', data: 'pdfsLessonSolutions' },
    'pdfs-lessons-explanations.html': { kind: 'pdfs', title: 'شرح', family: 'pdfs', parent: 'pdfs-lessons.html', data: 'pdfsLessonExplanations' },
    'links.html': { kind: 'hub', title: 'LINKs', family: 'links', parent: null, children: ['links-exams.html', 'links-drills.html'] },
    'links-exams.html': { kind: 'links', title: 'حل امتحانات', family: 'links', parent: 'links.html', data: 'linksExams' },
    'links-drills.html': { kind: 'links', title: 'حل تدريبات', family: 'links', parent: 'links.html', data: 'linksDrills' }
  };
  var SECTIONS = ['pdfs.html', 'links.html'];

  var ICON = {
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
    view: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.3 1.3"/><path d="M14 10.5a4 4 0 0 0-5.7 0L5.7 13.1a4 4 0 0 0 5.7 5.7l1.3-1.3"/></svg>',
    open: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    folder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5A2 2 0 0 1 5 5.5h4l2 2.5h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>'
  };

  /* ---------------- theme ---------------- */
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

  /* ---------------- helpers ---------------- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function fileName(path) {
    var parts = String(path || '').split('/');
    return parts[parts.length - 1] || 'file.pdf';
  }

  /* media may be written as /pdfs/x.pdf by the CMS: keep it relative */
  function relative(path) {
    return String(path || '').replace(/^\/+/, '');
  }

  function items(pageKey, data) {
    var p = PAGES[pageKey];
    if (!p || !p.data) return [];
    var list = data[p.data];
    return Array.isArray(list) ? list : [];
  }

  function countFor(pageKey, data) {
    var p = PAGES[pageKey];
    if (!p) return 0;
    if (p.data) return items(pageKey, data).length;
    if (p.children) {
      return p.children.reduce(function (n, child) { return n + countFor(child, data); }, 0);
    }
    return 0;
  }

  function countLabel(pageKey, data) {
    var p = PAGES[pageKey] || {};
    var isLinks = p.family === 'links';
    var n = countFor(pageKey, data);
    if (!n) return 'فاضي';
    if (n === 1) return isLinks ? 'رابط واحد' : 'ملف واحد';
    if (n === 2) return isLinks ? 'رابطين' : 'ملفين';
    if (n <= 10) return n + (isLinks ? ' روابط' : ' ملفات');
    return n + (isLinks ? ' رابط' : ' ملف');
  }

  /* ---------------- pieces ---------------- */
  function pdfCard(item) {
    var card = el('article', 'card');
    var top = el('div', 'card-top');
    var icon = el('div', 'card-icon');
    icon.innerHTML = ICON.pdf;
    var head = el('div');
    head.appendChild(el('h3', 'card-title', item.title || fileName(item.file)));
    if (item.note) head.appendChild(el('p', 'card-note', item.note));
    top.appendChild(icon);
    top.appendChild(head);
    card.appendChild(top);

    var href = relative(item.file);
    var actions = el('div', 'card-actions');

    var view = el('a', 'btn btn-view');
    view.href = href;
    view.target = '_blank';
    view.rel = 'noopener';
    view.setAttribute('aria-label', 'View — عرض');
    view.innerHTML = ICON.view + '<span>عرض</span>';

    var dl = el('a', 'btn btn-download');
    dl.href = href;
    dl.setAttribute('download', fileName(href));
    dl.setAttribute('aria-label', 'Download — تحميل');
    dl.innerHTML = ICON.download + '<span>تحميل</span>';

    actions.appendChild(view);
    actions.appendChild(dl);
    card.appendChild(actions);
    return card;
  }

  function pdfList(list) {
    if (!list || !list.length) return el('p', 'empty', 'مفيش ملفات هنا لسه');
    var wrap = el('div', 'cards');
    list.forEach(function (item) { wrap.appendChild(pdfCard(item)); });
    return wrap;
  }

  function linkCard(item) {
    var a = el('a', 'link-card');
    a.href = item.url || '#';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    var icon = el('div', 'link-icon');
    icon.innerHTML = ICON.link;
    var body = el('div', 'link-body');
    body.appendChild(el('div', 'link-title', item.title || item.url || ''));
    if (item.description) body.appendChild(el('p', 'link-desc', item.description));
    var open = el('div', 'link-open');
    open.innerHTML = ICON.open;
    a.appendChild(icon);
    a.appendChild(body);
    a.appendChild(open);
    return a;
  }

  function linkList(list) {
    if (!list || !list.length) return el('p', 'empty', 'مفيش روابط هنا لسه');
    var ul = el('ul', 'links');
    list.forEach(function (item) {
      var li = el('li');
      li.appendChild(linkCard(item));
      ul.appendChild(li);
    });
    return ul;
  }

  function hubCard(childKey, data) {
    var child = PAGES[childKey];
    var a = el('a', 'hub-card');
    a.href = childKey;
    var icon = el('div', 'hub-icon');
    icon.innerHTML = child.kind === 'links' ? ICON.link : (child.kind === 'hub' ? ICON.folder : ICON.pdf);
    var body = el('div', 'hub-body');
    body.appendChild(el('span', 'hub-title', child.title));
    body.appendChild(el('span', 'hub-count', countLabel(childKey, data)));
    var arrow = el('div', 'hub-arrow');
    arrow.innerHTML = ICON.arrow;
    a.appendChild(icon);
    a.appendChild(body);
    a.appendChild(arrow);
    return a;
  }

  /* ---------------- pages ---------------- */
  function renderHome(main, data) {
    var hero = el('div', 'home-hero');
    hero.appendChild(el('h1', 'home-name', (data.home && data.home.title) || data.siteName || 'ERA library'));
    if (data.home && data.home.subtitle) hero.appendChild(el('p', 'home-sub', data.home.subtitle));
    main.appendChild(hero);

    var actions = el('div', 'home-actions');
    SECTIONS.forEach(function (key) {
      var section = PAGES[key];
      var a = el('a', 'home-btn home-' + section.family);
      a.href = key;
      var icon = el('div', 'hb-icon');
      icon.innerHTML = section.family === 'links' ? ICON.link : ICON.pdf;
      var body = el('div', 'hb-body');
      body.appendChild(el('span', 'hb-title', section.title));
      body.appendChild(el('span', 'hb-count', countLabel(key, data)));
      var arrow = el('div', 'hb-arrow');
      arrow.innerHTML = ICON.arrow;
      a.appendChild(icon);
      a.appendChild(body);
      a.appendChild(arrow);
      actions.appendChild(a);
    });
    main.appendChild(actions);
  }

  function renderNode(main, page, data) {
    var node = PAGES[page];
    var parent = node.parent ? PAGES[node.parent] : null;

    var crumbs = el('div', 'crumbs');
    var crumb = el('a', 'crumb');
    crumb.href = node.parent || 'index.html';
    crumb.innerHTML = ICON.arrow + '<span>' + (parent ? parent.title : 'الرئيسية') + '</span>';
    crumbs.appendChild(crumb);
    main.appendChild(crumbs);

    var head = el('div', 'page-head');
    head.appendChild(el('h1', 'page-title', node.title));
    if (node.kind !== 'hub') head.appendChild(el('p', 'page-sub', countLabel(page, data)));
    main.appendChild(head);

    if (node.kind === 'hub') {
      var hub = el('div', 'hub');
      (node.children || []).forEach(function (child) { hub.appendChild(hubCard(child, data)); });
      if (!hub.children.length) hub.appendChild(el('p', 'empty', 'مفيش صفحات هنا لسه'));
      main.appendChild(hub);
      return;
    }

    if (node.kind === 'links') {
      main.appendChild(linkList(items(page, data)));
      return;
    }

    main.appendChild(pdfList(items(page, data)));
  }

  /* ---------------- drawer ---------------- */
  function buildDrawer(activePage) {
    var nav = document.getElementById('drawerNav');
    if (!nav) return;
    nav.textContent = '';

    function entry(label, page, dotClass) {
      var li = el('li');
      var a = el('a', 'drawer-link');
      a.href = page;
      if (page === activePage) {
        a.className += ' active';
        a.setAttribute('aria-current', 'page');
      }
      a.appendChild(el('span', 'drawer-dot' + (dotClass ? ' ' + dotClass : '')));
      a.appendChild(el('span', null, label));
      li.appendChild(a);
      return li;
    }

    function branch(page, ul, dotClass) {
      var node = PAGES[page];
      var li = entry(node.title, page, dotClass);
      ul.appendChild(li);
      if (node.children && node.children.length) {
        var sub = el('ul', 'drawer-list');
        node.children.forEach(function (child) { branch(child, sub, dotClass); });
        li.appendChild(sub);
      }
    }

    var root = el('ul', 'drawer-list');
    root.appendChild(entry('الرئيسية', 'index.html'));
    SECTIONS.forEach(function (key) {
      root.appendChild(el('li', 'drawer-sep'));
      branch(key, root, PAGES[key].family === 'links' ? 'links' : null);
    });
    nav.appendChild(root);
  }

  function initDrawer() {
    var drawer = document.getElementById('drawer');
    var overlay = document.getElementById('drawerOverlay');
    var openBtn = document.getElementById('menuBtn');
    var closeBtn = document.getElementById('drawerClose');
    if (!drawer || !overlay || !openBtn) return;

    function open() {
      drawer.classList.add('open');
      overlay.classList.add('open');
      document.body.classList.add('no-scroll');
      openBtn.setAttribute('aria-expanded', 'true');
      if (closeBtn) closeBtn.focus();
    }
    function close() {
      drawer.classList.remove('open');
      overlay.classList.remove('open');
      document.body.classList.remove('no-scroll');
      openBtn.setAttribute('aria-expanded', 'false');
    }

    openBtn.addEventListener('click', open);
    overlay.addEventListener('click', close);
    if (closeBtn) closeBtn.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
    drawer.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('a')) close();
    });
  }

  /* ---------------- boot ---------------- */
  function render(data) {
    var main = document.getElementById('site');
    var page = document.documentElement.getAttribute('data-page') || 'index.html';
    var node = PAGES[page];

    var brand = document.getElementById('brandName');
    if (brand) brand.textContent = data.siteName || 'ERA library';

    var top = document.getElementById('topLine');
    if (top) top.textContent = data.headerLine || 'ERA in chemistry';

    var footer = document.getElementById('footerText');
    if (footer) footer.textContent = data.footer || '';

    if (!node) {
      main.appendChild(el('p', 'empty', 'مفيش صفحة بالاسم ده'));
      buildDrawer(page);
      return;
    }

    main.className = 'section-' + node.family;

    if (node.kind === 'home') {
      renderHome(main, data);
      document.title = ((data.home && data.home.title) || data.siteName || 'ERA library') + ' — مكتبة الكيمياء';
    } else {
      renderNode(main, page, data);
      document.title = node.title + ' — ' + (data.siteName || 'ERA library');
    }

    buildDrawer(page);
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initDrawer();
    fetch('data.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('data.json ' + r.status);
        return r.json();
      })
      .then(render)
      .catch(function (err) {
        var main = document.getElementById('site');
        if (main) {
          main.textContent = '';
          main.appendChild(el('p', 'empty', 'مش قادر أحمّل محتوى المكتبة (' + err.message + ')'));
        }
        console.error(err);
      });
  });
})();
