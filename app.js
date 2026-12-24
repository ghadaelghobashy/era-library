/* ERA library — multi-page renderer, driven by data.json */

(function () {
  var THEME_KEY = 'era-theme';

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
    var parts = String(path).split('/');
    return parts[parts.length - 1] || 'file.pdf';
  }

  function countPdfs(node) {
    var n = (node.pdfs || []).length;
    (node.children || []).forEach(function (c) { n += countPdfs(c); });
    return n;
  }

  function countLinks(node) {
    var n = (node.links || []).length;
    (node.children || []).forEach(function (c) { n += countLinks(c); });
    return n;
  }

  function countLabel(node) {
    var isLinks = node.family === 'links' || node.kind === 'links';
    var n = isLinks ? countLinks(node) : countPdfs(node);
    if (!n) return 'فاضي';
    if (n === 1) return isLinks ? 'رابط واحد' : 'ملف واحد';
    if (n === 2) return isLinks ? 'رابطين' : 'ملفين';
    if (n <= 10) return n + (isLinks ? ' روابط' : ' ملفات');
    return n + (isLinks ? ' رابط' : ' ملف');
  }

  /* walk the tree: returns {node, parent, section} */
  function findPage(sections, page) {
    var found = null;
    function walk(node, parent, section) {
      if (found) return;
      if (node.page === page) { found = { node: node, parent: parent, section: section }; return; }
      (node.children || []).forEach(function (child) { walk(child, node, section); });
    }
    sections.forEach(function (section) {
      walk(section, null, section);
    });
    return found;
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

    var actions = el('div', 'card-actions');

    var view = el('a', 'btn btn-view');
    view.href = item.file;
    view.target = '_blank';
    view.rel = 'noopener';
    view.setAttribute('aria-label', 'View — عرض');
    view.innerHTML = ICON.view + '<span>عرض</span>';

    var dl = el('a', 'btn btn-download');
    dl.href = item.file;
    dl.setAttribute('download', fileName(item.file));
    dl.setAttribute('aria-label', 'Download — تحميل');
    dl.innerHTML = ICON.download + '<span>تحميل</span>';

    actions.appendChild(view);
    actions.appendChild(dl);
    card.appendChild(actions);
    return card;
  }

  function pdfList(items) {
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
    icon.innerHTML = ICON.link;
    var body = el('div', 'link-body');
    body.appendChild(el('div', 'link-title', item.title || item.url));
    if (item.description) body.appendChild(el('p', 'link-desc', item.description));
    var open = el('div', 'link-open');
    open.innerHTML = ICON.open;
    a.appendChild(icon);
    a.appendChild(body);
    a.appendChild(open);
    return a;
  }

  function linkList(items) {
    if (!items || !items.length) return el('p', 'empty', 'مفيش روابط هنا لسه');
    var ul = el('ul', 'links');
    items.forEach(function (item) {
      var li = el('li');
      li.appendChild(linkCard(item));
      ul.appendChild(li);
    });
    return ul;
  }

  function hubCard(child, section) {
    var a = el('a', 'hub-card');
    a.href = child.page;
    var icon = el('div', 'hub-icon');
    icon.innerHTML = child.kind === 'links' ? ICON.link : (child.kind === 'hub' ? ICON.folder : ICON.pdf);
    var body = el('div', 'hub-body');
    body.appendChild(el('span', 'hub-title', child.title));
    body.appendChild(el('span', 'hub-count', countLabel(child)));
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
    (data.sections || []).forEach(function (section) {
      var a = el('a', 'home-btn home-' + section.family);
      a.href = section.page;
      var icon = el('div', 'hb-icon');
      icon.innerHTML = section.family === 'links' ? ICON.link : ICON.pdf;
      var body = el('div', 'hb-body');
      body.appendChild(el('span', 'hb-title', section.title));
      body.appendChild(el('span', 'hb-count', countLabel(section)));
      var arrow = el('div', 'hb-arrow');
      arrow.innerHTML = ICON.arrow;
      a.appendChild(icon);
      a.appendChild(body);
      a.appendChild(arrow);
      actions.appendChild(a);
    });
    main.appendChild(actions);
  }

  function renderNode(main, found) {
    var node = found.node;
    var section = found.section;

    var crumbs = el('div', 'crumbs');
    var crumb = el('a', 'crumb');
    crumb.href = found.parent ? (found.parent.page || 'index.html') : 'index.html';
    crumb.innerHTML = ICON.arrow + '<span>' + (found.parent ? (found.parent.title || 'رجوع') : 'الرئيسية') + '</span>';
    crumbs.appendChild(crumb);
    main.appendChild(crumbs);

    var head = el('div', 'page-head');
    head.appendChild(el('h1', 'page-title', node.title));
    if (node.kind !== 'hub') head.appendChild(el('p', 'page-sub', countLabel(node)));
    main.appendChild(head);

    if (node.kind === 'hub') {
      var hub = el('div', 'hub');
      (node.children || []).forEach(function (child) { hub.appendChild(hubCard(child, section)); });
      if (!hub.children.length) hub.appendChild(el('p', 'empty', 'مفيش صفحات هنا لسه'));
      main.appendChild(hub);
      return;
    }

    if (node.kind === 'links') {
      main.appendChild(linkList(node.links));
      return;
    }

    main.appendChild(pdfList(node.pdfs));
  }

  /* ---------------- drawer ---------------- */
  function buildDrawer(data, activePage) {
    var nav = document.getElementById('drawerNav');
    if (!nav) return;
    nav.textContent = '';

    function link(label, page, dotClass) {
      var li = el('li');
      var a = el('a', 'drawer-link');
      a.href = page;
      if (page === activePage) {
        a.className += ' active';
        a.setAttribute('aria-current', 'page');
      }
      var dot = el('span', 'drawer-dot' + (dotClass ? ' ' + dotClass : ''));
      a.appendChild(dot);
      a.appendChild(el('span', null, label));
      li.appendChild(a);
      return li;
    }

    function walk(node, ul, dotClass) {
      var li = link(node.title, node.page, dotClass);
      ul.appendChild(li);
      if (node.children && node.children.length) {
        var sub = el('ul', 'drawer-list');
        node.children.forEach(function (child) { walk(child, sub, dotClass); });
        li.appendChild(sub);
      }
    }

    var root = el('ul', 'drawer-list');
    root.appendChild(link('الرئيسية', 'index.html'));
    (data.sections || []).forEach(function (section) {
      root.appendChild(el('li', 'drawer-sep'));
      walk(section, root, section.family === 'links' ? 'links' : null);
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

    var brand = document.getElementById('brandName');
    if (brand) brand.textContent = data.siteName || 'ERA library';

    var top = document.getElementById('topLine');
    if (top) top.textContent = data.headerLine || 'ERA in chemistry';

    var footer = document.getElementById('footerText');
    if (footer) footer.textContent = data.footer || '';

    if (page === 'index.html') {
      renderHome(main, data);
      buildDrawer(data, page);
      document.title = ((data.home && data.home.title) || data.siteName || 'ERA library') + ' — مكتبة الكيمياء';
      return;
    }

    var found = findPage(data.sections || [], page);
    if (!found) {
      main.appendChild(el('p', 'empty', 'مفيش صفحة بالاسم ده'));
      buildDrawer(data, page);
      return;
    }

    if (found.section) main.className = 'section-' + found.section.family;

    renderNode(main, found);

    buildDrawer(data, page);
    document.title = found.node.title + ' — ' + (data.siteName || 'ERA library');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initDrawer();
    fetch('data.json', { cache: 'no-cache' })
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
