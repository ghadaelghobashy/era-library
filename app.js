/* ERA library — multi-page renderer with student groups
   Groups: pick a group on index.html, everything after carries ?g=<groupId>.
   Lesson PDFs are stored per group; exam PDFs and the links are stored once
   and shared by every group. */

(function () {
  var THEME_KEY = 'era-theme';

  var SITE_NAME = 'ERA library';
  var TOP_LINE = 'ERA in chemistry';
  var HOME_SUB = 'مكتبة الكيمياء — ملفات وروابط';
  var FOOTER = 'this website was made by "GHada elGHobashy"';

  var GROUP_ORDER = ['sat-10', 'sat-12', 'ahad-12', 'ahad-2'];
  var GROUP_NAMES = {
    'sat-10': 'مجموعة سبت و اتنين و اربع 10',
    'sat-12': 'مجموعة سبت و اتنين و اربع 12',
    'ahad-12': 'مجموعة احد و ثلاثاء و خميس 12',
    'ahad-2': 'مجموعة احد و ثلاثاء و خميس 2'
  };

  /* page map: labels and navigation live here, content lives in data/ */
  var PAGES = {
    'index.html': { kind: 'groups', title: SITE_NAME, family: 'pdfs' },
    'group.html': { kind: 'group', family: 'pdfs' },
    'pdfs.html': { kind: 'hub', title: 'PDFs', family: 'pdfs', parent: 'group.html', children: ['pdfs-exams.html', 'pdfs-lessons.html'] },
    'pdfs-exams.html': { kind: 'pdfs', title: 'PDFs امتحانات', family: 'pdfs', parent: 'pdfs.html', section: 'exams' },
    'pdfs-lessons.html': { kind: 'hub', title: 'PDFs حصص', family: 'pdfs', parent: 'pdfs.html', children: ['pdfs-lessons-solutions.html', 'pdfs-lessons-explanations.html'] },
    'pdfs-lessons-solutions.html': { kind: 'pdfs', title: 'حل اسئلة', family: 'pdfs', parent: 'pdfs-lessons.html', section: 'solutions' },
    'pdfs-lessons-explanations.html': { kind: 'pdfs', title: 'شرح', family: 'pdfs', parent: 'pdfs-lessons.html', section: 'explanations' },
    'links.html': { kind: 'hub', title: 'LINKs', family: 'links', parent: 'group.html', children: ['links-exams.html', 'links-drills.html'] },
    'links-exams.html': { kind: 'links', title: 'حل امتحانات', family: 'links', parent: 'links.html', section: 'exams' },
    'links-drills.html': { kind: 'links', title: 'حل تدريبات', family: 'links', parent: 'links.html', section: 'drills' }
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

  /* ---------------- group state ---------------- */
  var GID = null;
  try { GID = new URLSearchParams(location.search).get('g'); } catch (e) { GID = null; }
  if (GID && GROUP_ORDER.indexOf(GID) < 0) GID = null;

  function withG(href) {
    if (!GID) return href;
    return href + (href.indexOf('?') < 0 ? '?' : '&') + 'g=' + encodeURIComponent(GID);
  }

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

  function relative(path) {
    return String(path || '').replace(/^\/+/, '');
  }

  function getJSON(url, fallback) {
    return fetch(url + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return r.json();
      })
      .catch(function () { return fallback; });
  }

  function items(section) {
    return section && Array.isArray(section.items) ? section.items : [];
  }

  function loadAll() {
    var tasks = {
      names: getJSON('data/groups.json', null),
      shared: getJSON('era-shared-links.json', null),
      sharedExams: getJSON('era-shared-exams.json', null)
    };
    if (GID) tasks.group = getJSON('era-sections-' + GID + '.json', null);
    var keys = Object.keys(tasks);
    return Promise.all(keys.map(function (k) { return tasks[k]; })).then(function (vals) {
      var out = {};
      keys.forEach(function (k, i) { out[k] = vals[i]; });
      if (out.names && typeof out.names === 'object') {
        GROUP_ORDER.forEach(function (id) {
          if (typeof out.names[id] === 'string' && out.names[id].trim()) GROUP_NAMES[id] = out.names[id];
        });
      }
      var sharedItems = out.shared && Array.isArray(out.shared.items) ? out.shared.items : [];
      /* exam PDFs are entered once and shown in every group; only lesson files stay per group */
      var sharedExams = out.sharedExams && Array.isArray(out.sharedExams.items) ? out.sharedExams.items : null;
      out.exams = sharedExams !== null ? sharedExams : items(out.group && out.group.exams);
      ['solutions', 'explanations'].forEach(function (key) {
        out[key] = items(out.group && out.group[key]);
      });
      out.linksExams = sharedItems.filter(function (item) { return item && item.category === 'حل امتحانات'; });
      out.linksDrills = sharedItems.filter(function (item) { return item && item.category === 'حل تدريبات'; });
      return out;
    });
  }

  function groupPdfs(data) {
    return (data.exams || []).length + (data.solutions || []).length + (data.explanations || []).length;
  }

  function groupLinks(data) {
    return (data.linksExams || []).length + (data.linksDrills || []).length;
  }

  function countLabel(n, isLinks) {
    if (!n) return 'فاضي';
    if (n === 1) return isLinks ? 'رابط واحد' : 'ملف واحد';
    if (n === 2) return isLinks ? 'رابطين' : 'ملفين';
    if (n <= 10) return n + (isLinks ? ' روابط' : ' ملفات');
    return n + (isLinks ? ' رابط' : ' ملف');
  }

  function sectionCount(pageKey, data) {
    var node = PAGES[pageKey];
    var isLinks = node.family === 'links';
    if (node.children) {
      return node.children.reduce(function (n, child) { return n + sectionCount(child, data); }, 0);
    }
    if (isLinks) return node.section === 'exams' ? data.linksExams.length : data.linksDrills.length;
    return (data[node.section] || []).length;
  }

  function groupName() {
    return GROUP_NAMES[GID] || '';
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
    a.href = withG(childKey);
    var icon = el('div', 'hub-icon');
    icon.innerHTML = child.kind === 'links' ? ICON.link : (child.kind === 'hub' ? ICON.folder : ICON.pdf);
    var body = el('div', 'hub-body');
    body.appendChild(el('span', 'hub-title', child.title));
    body.appendChild(el('span', 'hub-count', countLabel(sectionCount(childKey, data), child.family === 'links')));
    var arrow = el('div', 'hub-arrow');
    arrow.innerHTML = ICON.arrow;
    a.appendChild(icon);
    a.appendChild(body);
    a.appendChild(arrow);
    return a;
  }

  function bigButton(pageKey, data) {
    var section = PAGES[pageKey];
    var isLinks = section.family === 'links';
    var a = el('a', 'home-btn home-' + section.family);
    a.href = withG(pageKey);
    var icon = el('div', 'hb-icon');
    icon.innerHTML = isLinks ? ICON.link : ICON.pdf;
    var body = el('div', 'hb-body');
    body.appendChild(el('span', 'hb-title', section.title));
    body.appendChild(el('span', 'hb-count', countLabel(sectionCount(pageKey, data), isLinks)));
    var arrow = el('div', 'hb-arrow');
    arrow.innerHTML = ICON.arrow;
    a.appendChild(icon);
    a.appendChild(body);
    a.appendChild(arrow);
    return a;
  }

  /* ---------------- pages ---------------- */
  function renderChooser(main, data) {
    var hero = el('div', 'home-hero');
    hero.appendChild(el('h1', 'home-name', SITE_NAME));
    hero.appendChild(el('p', 'home-sub', HOME_SUB));
    main.appendChild(hero);

    var head = el('div', 'choose-head');
    head.appendChild(el('h2', 'choose-title', 'اختار مجموعتك'));
    main.appendChild(head);

    var grid = el('div', 'groups');
    GROUP_ORDER.forEach(function (id) {
      var a = el('a', 'group-card');
      a.href = 'group.html?g=' + encodeURIComponent(id);
      var badge = el('span', 'group-badge');
      badge.innerHTML = ICON.folder;
      var body = el('span', 'group-body');
      body.appendChild(el('span', 'group-name', GROUP_NAMES[id]));
      body.appendChild(el('span', 'group-meta', 'PDFs ولينكات'));
      var arrow = el('span', 'group-arrow');
      arrow.innerHTML = ICON.arrow;
      a.appendChild(badge);
      a.appendChild(body);
      a.appendChild(arrow);
      grid.appendChild(a);
    });
    main.appendChild(grid);

    main.appendChild(el('p', 'groups-note', 'اللينكات وملفات الامتحانات موجودة في كل المجموعات. ملفات الحصص بس هي اللي مختلفة.'));
    document.title = SITE_NAME + ' — اختار مجموعتك';
  }

  function renderGroup(main, data) {
    var crumbs = el('div', 'crumbs');
    var crumb = el('a', 'crumb');
    crumb.href = 'index.html';
    crumb.innerHTML = ICON.arrow + '<span>المجموعات</span>';
    crumbs.appendChild(crumb);
    main.appendChild(crumbs);

    var head = el('div', 'page-head');
    head.appendChild(el('h1', 'page-title', groupName()));
    head.appendChild(el('p', 'page-sub', 'اختار القسم اللي عايزه'));
    main.appendChild(head);

    var actions = el('div', 'home-actions');
    SECTIONS.forEach(function (key) { actions.appendChild(bigButton(key, data)); });
    main.appendChild(actions);

    document.title = groupName() + ' — ' + SITE_NAME;
  }

  function renderNode(main, page, data) {
    var node = PAGES[page];
    var parent = node.parent ? PAGES[node.parent] : null;
    var parentLabel = node.parent === 'group.html' ? groupName() : (parent ? parent.title : 'المجموعات');

    var crumbs = el('div', 'crumbs');
    var crumb = el('a', 'crumb');
    crumb.href = node.parent ? withG(node.parent) : 'index.html';
    crumb.innerHTML = ICON.arrow + '<span>' + parentLabel + '</span>';
    crumbs.appendChild(crumb);
    main.appendChild(crumbs);

    var head = el('div', 'page-head');
    head.appendChild(el('h1', 'page-title', node.title));
    if (node.kind !== 'hub') {
      head.appendChild(el('p', 'page-sub', countLabel(sectionCount(page, data), node.family === 'links')));
    }
    main.appendChild(head);

    if (node.kind === 'hub') {
      var hub = el('div', 'hub');
      (node.children || []).forEach(function (child) { hub.appendChild(hubCard(child, data)); });
      if (!hub.children.length) hub.appendChild(el('p', 'empty', 'مفيش صفحات هنا لسه'));
      main.appendChild(hub);
    } else if (node.kind === 'links') {
      main.appendChild(linkList(node.section === 'exams' ? data.linksExams : data.linksDrills));
    } else {
      main.appendChild(pdfList(data[node.section] || []));
    }

    document.title = node.title + ' — ' + (groupName() ? groupName() + ' — ' : '') + SITE_NAME;
  }

  /* ---------------- drawer ---------------- */
  function buildDrawer(activePage) {
    var nav = document.getElementById('drawerNav');
    if (!nav) return;
    nav.textContent = '';

    function entry(label, href, dotClass) {
      var li = el('li');
      var a = el('a', 'drawer-link');
      a.href = href;
      if (href === activePage) {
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
      var li = entry(node.title, withG(page), dotClass);
      ul.appendChild(li);
      if (node.children && node.children.length) {
        var sub = el('ul', 'drawer-list');
        node.children.forEach(function (child) { branch(child, sub, dotClass); });
        li.appendChild(sub);
      }
    }

    var root = el('ul', 'drawer-list');
    root.appendChild(entry('المجموعات', 'index.html'));
    if (GID) {
      root.appendChild(entry('مجموعتي: ' + groupName(), withG('group.html')));
      SECTIONS.forEach(function (key) {
        root.appendChild(el('li', 'drawer-sep'));
        branch(key, root, PAGES[key].family === 'links' ? 'links' : null);
      });
    }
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
    if (brand) brand.textContent = SITE_NAME;
    var top = document.getElementById('topLine');
    if (top) top.textContent = TOP_LINE;
    var footer = document.getElementById('footerText');
    if (footer) footer.textContent = FOOTER;

    if (!node) {
      main.appendChild(el('p', 'empty', 'مفيش صفحة بالاسم ده'));
      buildDrawer(page);
      return;
    }

    /* any page except the chooser needs a valid group */
    if (node.kind !== 'groups' && !GID) {
      location.replace('index.html');
      return;
    }

    main.className = 'section-' + node.family;

    if (node.kind === 'groups') {
      renderChooser(main, data);
    } else if (node.kind === 'group') {
      renderGroup(main, data);
    } else {
      renderNode(main, page, data);
    }

    buildDrawer(page);
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initDrawer();
    loadAll().then(render).catch(function (err) {
      var main = document.getElementById('site');
      if (main) {
        main.textContent = '';
        main.appendChild(el('p', 'empty', 'مش قادر أحمّل محتوى المكتبة (' + err.message + ')'));
      }
      console.error(err);
    });
  });
})();
