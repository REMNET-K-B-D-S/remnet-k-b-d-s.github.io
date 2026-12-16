/* ============================================================
   REMNET OS — HP全体を「古いパソコンのデスクトップ」にする殻
   - 中身は今までのページ（site/各フォルダの .html）をそのまま窓に入れる
   - ページの一覧は自動生成の pages.js（window.REMNET_PAGES）から作る
   - 着せ替えは body[data-os-theme] を変えるだけ（os-themes.css）
   ============================================================ */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const phone = () => matchMedia('(max-width: 740px)').matches;

  const pages = window.REMNET_PAGES || [];
  const byId = new Map(pages.map(p => [p.id, p]));
  const KEY = 'remnet-preferences-v1';
  const read = (n, f) => { try { return JSON.parse(localStorage.getItem(KEY + n)) ?? f; } catch { return f; } };
  const store = (n, v) => { try { localStorage.setItem(KEY + n, JSON.stringify(v)); } catch {} };

  /* ---------- テーマ ---------- */
  const THEMES = [
    { id: 'dusk',   name: '🪦 夕闇の墓地', mode: 'dark' },
    { id: 'forest', name: '🌲 森の窓',     mode: 'light' },
    { id: 'y2k',    name: '💗 Y2Kピンク',  mode: 'light' },
    { id: 'term',   name: '🖥 ターミナル', mode: 'dark' },
  ];
  let theme = read('os-theme', 'dusk');
  let look = read('look', {}); if (!look || typeof look !== 'object') look = {};

  /* ---------- デスクトップの並び ---------- */
  // 種類: page = そのページを窓で開く / folder = 分類の中身を一覧する窓
  const DESKTOP = [
    { id: 'home', icon: '🏠', label: 'Home' },
    { id: 'about', icon: '👤', label: 'About Me' },
    { id: 'readme', icon: '📄', label: 'README.md' },
    { id: 'site-policy', icon: '📜', label: 'Site Policy' },
    { folder: '日記', icon: '📁', list: 'diary' },
    { folder: '記録', icon: '📁', list: 'notes' },
    { folder: '記事', icon: '📁', list: 'articles', view: 'tile' },
    { folder: '文献・問い', icon: '📚' },
    { folder: '制作', icon: '🛠', list: 'lab' },
    { id: 'works', icon: '🖼', label: '作品' },
    { folder: 'つながり', icon: '🔗' },
    { id: 'contact', icon: '✉', label: '連絡先' },
    { id: 'search', icon: '🔍', label: '検索' },
    { href: 'classic.html', icon: '💾', label: 'REMNET 2026秋' },
  ];
  const LABEL = Object.fromEntries(DESKTOP.filter(d => d.id).map(d => [d.id, d.label]));
  const ICON = { 日記: '📝', 記事: '📰', 記録: '🗂', 制作: '🧪', 案内: '📄' };

  function fileHref(p) { return p.source ? encodeURI(p.source) : 'pages/' + encodeURIComponent(p.file); }
  function dateOf(p) { const m = (p.source || '').match(/(\d{4}-\d\d-\d\d)/) || (p.text || '').match(/(\d{4}-\d\d-\d\d)/); return m ? m[1] : ''; }
  function coverOf(p) {
    if (p.group !== '記事' || !p.id.startsWith('article-')) return '';
    const base = p.source ? '共通/images/articles/' : 'assets/images/articles/';
    return encodeURI(base + p.id + '/cover');
  }

  /* ---------- 窓 ---------- */
  const wins = new Map();  // key -> {el, task, frame}
  let z = 10, cascade = 0;

  function folderItems(group) {
    const listId = DESKTOP.find(d => d.folder === group)?.list;
    const items = pages.filter(p => p.group === group && p.id !== listId && p.id !== 'search');
    items.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
    const head = listId && byId.get(listId) ? [byId.get(listId)] : [];
    return head.concat(items);
  }
  function folderHTML(group, view) {
    const items = folderItems(group);
    return `<div class="folder" data-view="${view}">
      <table class="details"><thead><tr><th>名前</th><th>日付</th><th>タグ</th></tr></thead><tbody>
      ${items.map(p => `<tr data-open="${esc(p.id)}" tabindex="0"><td><span class="fi">${ICON[p.group] || '📄'}</span>${esc(p.title)}</td><td>${p.id === DESKTOP.find(d => d.folder === group)?.list ? '' : dateOf(p)}</td><td>${(p.tags || []).filter(t => t !== p.group && t !== '公開').slice(0, 3).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</td></tr>`).join('')}
      </tbody></table>
      <div class="tiles">${items.map(p => { const c = coverOf(p); return `<button class="tile" data-open="${esc(p.id)}">
        ${c ? `<img src="${c}.png" data-alt="${c}.jpg" alt="" loading="lazy">` : `<span class="tile-ph">${ICON[p.group] || '📄'}</span>`}
        <span class="tile-t">${esc(p.title)}</span><span class="tile-d">${p.id === DESKTOP.find(d => d.folder === group)?.list ? '一覧ページ' : dateOf(p)}</span></button>`; }).join('')}</div>
    </div>`;
  }

  function spec(key) {
    if (key === 'os:theme') return { icon: '🎨', title: 'テーマ', html: themeHTML(), status: 'このブラウザだけに保存されます', menu: '' };
    if (key.startsWith('folder:')) {
      const g = key.slice(7), d = DESKTOP.find(x => x.folder === g); if (!d) return null;
      const n = folderItems(g).length;
      return { icon: '📂', title: g, wide: true, html: folderHTML(g, d.view || 'list'), status: `${n} 個のオブジェクト`,
        menu: `<span>File</span><span>View:</span><button class="mb" data-act="view-list">≣ 詳細</button><button class="mb" data-act="view-tile">▦ カード</button>` };
    }
    const p = byId.get(key); if (!p) return null;
    return { icon: ICON[p.group] || '📄', title: LABEL[key] || p.title, wide: true, page: p, status: `${p.group} ／ ${p.title}`,
      menu: `<span>File</span><button class="mb" data-act="tile">並べて読む</button><a class="mb" href="${fileHref(p)}" target="_blank" rel="noopener">別タブで開く</a>` };
  }

  function open(key, opts = {}) {
    if (key.startsWith('href:')) { location.href = key.slice(5); return; }
    const sp = spec(key); if (!sp) return;
    if (wins.has(key)) { const w = wins.get(key); w.el.classList.remove('min'); focus(key); if (opts.anchor) jump(key, opts.anchor); return; }
    const el = document.createElement('section');
    el.className = 'win'; el.dataset.key = key;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', sp.title);
    el.innerHTML = `
      <div class="titlebar">
        <span aria-hidden="true">${sp.icon}</span><span class="t">${esc(sp.title)}</span>
        <button class="b-min" aria-label="最小化">_</button>
        <button class="b-max" aria-label="最大化">□</button>
        <button class="b-close" aria-label="閉じる">×</button>
      </div>
      ${sp.menu ? `<div class="menubar">${sp.menu}</div>` : ''}
      <div class="body${sp.page ? ' frame' : ''}"></div>
      <div class="status">${esc(sp.status)}</div>`;
    let frame = null;
    if (sp.page) {
      frame = document.createElement('iframe');
      frame.title = sp.page.title + 'の本文';
      frame.src = fileHref(sp.page) + (opts.query || '');
      frame.dataset.key = key;
      $('.body', el).append(frame);
    } else {
      $('.body', el).innerHTML = sp.html;
      $$('img[data-alt]', el).forEach(img => img.addEventListener('error', () => { if (img.dataset.alt) { img.src = img.dataset.alt; img.dataset.alt = ''; } else img.remove(); }));
    }
    if (key === 'os:theme') bindTheme(el);

    const vw = innerWidth, vh = $('#desktop').clientHeight;
    const w = Math.min(sp.wide ? 760 : 520, vw - 40), h = Math.min(sp.wide ? 560 : 420, vh - 30);
    const off = (cascade++ % 6) * 28;
    Object.assign(el.style, {
      width: w + 'px', height: h + 'px',
      left: Math.max(8, Math.min(vw - w - 8, 200 + off)) + 'px',
      top: Math.max(8, Math.min(vh - h - 8, 24 + off)) + 'px',
    });

    el.addEventListener('click', e => {
      const o = e.target.closest('[data-open]'); if (o) return open(o.dataset.open);
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'tile') tile(key);
      if (act === 'view-list' || act === 'view-tile') $('.folder', el).dataset.view = act.slice(5);
    });
    el.addEventListener('keydown', e => { const o = e.target.closest('tr[data-open]'); if (o && e.key === 'Enter') open(o.dataset.open); });
    $('.b-min', el).onclick = e => { e.stopPropagation(); minimize(key); };
    $('.b-max', el).onclick = e => { e.stopPropagation(); el.classList.remove('tiled'); el.classList.toggle('max'); };
    $('.b-close', el).onclick = e => { e.stopPropagation(); close(key); };
    $('.titlebar', el).addEventListener('dblclick', () => { if (!phone()) { el.classList.remove('tiled'); el.classList.toggle('max'); } });
    el.addEventListener('pointerdown', () => focus(key));
    drag(el);

    const task = document.createElement('button');
    task.className = 'task'; task.textContent = `${sp.icon} ${sp.title}`;
    task.onclick = () => {
      if (el.classList.contains('active') && !el.classList.contains('min')) minimize(key);
      else { el.classList.remove('min'); focus(key); }
    };
    $('#tasks').append(task);
    $('#windows').append(el);
    wins.set(key, { el, task, frame, anchor: opts.anchor });
    focus(key);
  }
  function minimize(key) { const w = wins.get(key); w.el.classList.add('min'); w.el.classList.remove('active'); refresh(); }
  function close(key) {
    const w = wins.get(key); if (!w) return;
    w.el.remove(); w.task.remove(); wins.delete(key);
    const top = [...wins.entries()].filter(([, x]) => !x.el.classList.contains('min')).sort((a, b) => b[1].el.style.zIndex - a[1].el.style.zIndex)[0];
    if (top) focus(top[0]); else refresh();
  }
  function focus(key) {
    for (const [k, w] of wins) w.el.classList.toggle('active', k === key);
    const w = wins.get(key); if (w) w.el.style.zIndex = ++z;
    refresh();
  }
  function refresh() {
    let activeKey = null;
    for (const [k, w] of wins) {
      const on = w.el.classList.contains('active') && !w.el.classList.contains('min');
      w.task.classList.toggle('active', on); if (on) activeKey = k;
    }
    const want = activeKey && byId.has(activeKey) ? '#' + activeKey : (activeKey?.startsWith('folder:') ? '#folder-' + encodeURIComponent(activeKey.slice(7)) : '');
    if (location.hash !== want) history.replaceState(null, '', want || location.pathname + location.search);
  }
  function tile(key) {
    const others = [...wins.entries()].filter(([k, w]) => k !== key && !w.el.classList.contains('min'))
      .sort((a, b) => b[1].el.style.zIndex - a[1].el.style.zIndex);
    const me = wins.get(key).el, other = others[0]?.[1].el;
    const W = innerWidth, H = $('#desktop').clientHeight;
    const put = (el, x, y, w, h) => { el.classList.remove('max'); el.classList.add('tiled'); Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); };
    if (!other) { put(me, 0, 0, W / 2, H); return; }
    if (phone()) { put(other, 0, 0, W, H / 2); put(me, 0, H / 2, W, H / 2); }
    else { put(other, 0, 0, W / 2, H); put(me, W / 2, 0, W / 2, H); }
    other.style.zIndex = ++z; focus(key);
  }
  function drag(el) {
    const bar = $('.titlebar', el);
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || phone() || el.classList.contains('max')) return;
      el.classList.remove('tiled');
      const sx = e.clientX - el.offsetLeft, sy = e.clientY - el.offsetTop;
      bar.setPointerCapture(e.pointerId); el.classList.add('dragging');
      const move = ev => {
        el.style.left = Math.max(-el.offsetWidth + 60, Math.min(innerWidth - 60, ev.clientX - sx)) + 'px';
        el.style.top = Math.max(0, Math.min(innerHeight - 80, ev.clientY - sy)) + 'px';
      };
      const up = () => { bar.removeEventListener('pointermove', move); el.classList.remove('dragging'); };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up, { once: true });
      bar.addEventListener('pointercancel', up, { once: true });
    });
  }

  /* ---------- 窓の中のページとのやりとり（reader.js と同じ約束） ---------- */
  function preferences() {
    const mode = (THEMES.find(t => t.id === theme) || THEMES[0]).mode;
    return { type: 'remnet-settings', mode, size: Math.max(14, Math.min(24, Number(look.size) || 16)),
      readingStyle: look.readingStyle || 'notebook', calloutStyle: look.calloutStyle || 'frame', grid: look.grid !== false };
  }
  function sendAll() { for (const w of wins.values()) w.frame?.contentWindow?.postMessage(preferences(), '*'); }
  function jump(key, id) { wins.get(key)?.frame?.contentWindow?.postMessage({ type: 'remnet-jump', id }, '*'); }
  addEventListener('message', e => {
    const w = [...wins.entries()].find(([, x]) => x.frame && x.frame.contentWindow === e.source);
    if (!w || !e.data) return;
    const [key, info] = w, d = e.data;
    if (d.type === 'remnet-ready') { e.source.postMessage(preferences(), '*'); if (info.anchor) { jump(key, info.anchor); info.anchor = ''; } }
    if (d.type === 'remnet-open' && byId.has(d.id)) {
      const query = typeof d.query === 'string' && /^\?tag=[a-z-]+$/.test(d.query) ? d.query : '';
      open(d.id, { anchor: d.anchor, query });
    }
  });

  /* ---------- テーマの窓 ---------- */
  function themeHTML() {
    return `<h1>着せ替え</h1>
      <p>壁紙と窓の服をまとめて変えます。</p>
      <div class="theme-list">${THEMES.map(t => `<button class="theme-card" data-theme-id="${t.id}" aria-pressed="${t.id === theme}">
        <span class="swatch" data-os-theme="${t.id}" style="display:block"></span><span class="name">${t.name}</span></button>`).join('')}</div>
      <h1 style="margin-top:18px">本文の読みやすさ</h1>
      <label class="settings-row">本文のデザイン <select id="os-reading">
        <option value="notebook">いつものノート</option><option value="letter">余白の手紙</option>
        <option value="graph">方眼のノート</option><option value="ledger">記録の台帳</option></select></label>
      <label class="settings-row">文字の大きさ <input id="os-size" type="range" min="14" max="24" step="1"> <span id="os-size-v"></span></label>
      <h1 style="margin-top:18px">住人</h1>
      <label class="settings-row"><input id="os-alien" type="checkbox"> 👽 エイリアンをデスクトップに出す</label>`;
  }
  function bindTheme(el) {
    $$('.theme-card', el).forEach(b => b.onclick = () => setTheme(b.dataset.themeId));
    const r = $('#os-reading', el), s = $('#os-size', el), v = $('#os-size-v', el);
    r.value = look.readingStyle || 'notebook'; s.value = look.size || 16; v.textContent = s.value + 'px';
    const al = $('#os-alien', el);
    if (window.REMNET_ALIEN) { al.checked = window.REMNET_ALIEN.shown; al.onchange = () => window.REMNET_ALIEN.set(al.checked); }
    else al.closest('label').hidden = true;
    r.onchange = () => { look.readingStyle = r.value; store('look', look); sendAll(); };
    s.oninput = () => { look.size = Number(s.value); v.textContent = s.value + 'px'; store('look', look); sendAll(); };
  }
  function setTheme(id) {
    if (!THEMES.some(t => t.id === id)) id = 'dusk';
    theme = id; document.body.dataset.osTheme = id; store('os-theme', id);
    $$('.theme-card').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.themeId === id)));
    sendAll();
  }

  /* ---------- デスクトップ・スタートメニュー・時計 ---------- */
  function keyOf(d) { return d.href ? 'href:' + d.href : d.folder ? 'folder:' + d.folder : d.id; }
  function nameOf(d) { return d.folder || d.label || byId.get(d.id)?.title; }
  function buildDesktop() {
    const ul = $('#icons'); ul.replaceChildren();
    for (const d of DESKTOP) {
      if (d.id && !byId.has(d.id)) continue;
      const li = document.createElement('li'), b = document.createElement('button');
      b.className = 'icon'; b.dataset.key = keyOf(d);
      b.innerHTML = `<span class="glyph" aria-hidden="true">${d.icon}</span><span class="label">${esc(nameOf(d))}</span>`;
      b.addEventListener('click', () => {
        if (phone()) return open(keyOf(d));
        $$('.icon.selected').forEach(x => x.classList.remove('selected')); b.classList.add('selected');
      });
      b.addEventListener('dblclick', () => open(keyOf(d)));
      b.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); open(keyOf(d)); } });
      li.append(b); ul.append(li);
    }
  }
  function buildStart() {
    const m = $('#start-menu');
    m.innerHTML = `<div class="side">REMNET OS</div><ul>
      ${DESKTOP.filter(d => !d.id || byId.has(d.id)).map(d => `<li><button data-open="${esc(keyOf(d))}">${d.icon} ${esc(nameOf(d))}</button></li>`).join('')}
      <li><hr></li><li><button data-open="os:theme">🎨 テーマを着せ替え</button></li></ul>`;
    m.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (!b) return; open(b.dataset.open); startMenu(false); });
    $('#start').onclick = e => { e.stopPropagation(); startMenu(m.hidden); };
    document.addEventListener('pointerdown', e => { if (!m.hidden && !e.target.closest('#start-menu,#start')) startMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') startMenu(false); });
  }
  function startMenu(show) { $('#start-menu').hidden = !show; $('#start').setAttribute('aria-expanded', String(show)); }
  function tick() { $('#clock').textContent = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }); }

  /* ---------- 起動 ---------- */
  setTheme(theme);
  buildDesktop(); buildStart();
  $('#theme-btn').onclick = () => open('os:theme');
  tick(); setInterval(tick, 30000);
  const h = decodeURIComponent(location.hash.slice(1));
  if (byId.has(h)) open(h);
  else if (h.startsWith('folder-') && DESKTOP.some(d => d.folder === h.slice(7))) open('folder:' + h.slice(7));
  else if (!phone()) open('home');
})();
