(() => {
'use strict';

const TABS = ['overview', 'plot', 'relationships', 'gallery'];
const TAB_LABEL = {overview: 'Overview', plot: 'Plot', relationships: 'Relationships', gallery: 'Gallery'};

const store = {
  get(k, d) { try { const v = localStorage.getItem('nw:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('nw:' + k, JSON.stringify(v)); } catch {} }
};

const state = {
  data: null,
  tab: 'overview',
  theme: store.get('theme', 'dark'),
  portrait: store.get('portrait', 'anime'),
  version: store.get('version', 'standard'),
  galleryTab: 'anime',
  statTab: 0
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const plain = s => String(s).replace(/\*+/g, '').replace(/\[\[[^|\]]*\|([^\]]*)\]\]/g, '$1');

// inline markup: **bold**, *italic*, [[sectionId|label]] internal link
const md = s => esc(s)
  .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '<span role="link" tabindex="0" class="wk-link wk-goto" data-goto="$1">$2</span>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>');

let uid = 0;
const nextId = p => p + '-' + (++uid);

// ---------- components ----------
function expandBlock(sp) {
  const id = nextId('exp');
  return `<div class="wk-expand" data-open="false"><div class="wk-expand-head"><strong>${esc(sp.title)}</strong>` +
    `<button type="button" data-expand="${id}" aria-expanded="false" aria-controls="${id}">[Expand]</button></div>` +
    `<div class="wk-expand-body" id="${id}" hidden>${[].concat(sp.text).map(t => `<p>${md(t)}</p>`).join('')}</div></div>`;
}

function section(s, depth = 2) {
  const title = s.title || s.name;
  const kanji = s.kanji ? ` <span class="wk-kanji">(${esc(s.kanji)})</span>` : '';
  const parts = [
    s.stub ? `<div class="wk-stub">${esc(s.stub)}</div>` : '',
    (s.paras || []).map(p => `<p>${md(p)}</p>`).join(''),
    s.list ? `<ul>${s.list.map(i => `<li>${md(i)}</li>`).join('')}</ul>` : '',
    s.stats ? statsBlock() : '',
    s.table ? rosterTable(s.table) : '',
    s.address ? addressTable(s.address) : '',
    s.spoiler ? expandBlock(s.spoiler) : '',
    (s.children || []).map(c => section(c, depth + 1)).join('')
  ].join('');
  return `<section class="wk-sec" id="${esc(s.id)}" data-d="${depth}" data-open="true">` +
    `<h${Math.min(depth, 4)} class="wk-hw"><button type="button" class="wk-h" aria-expanded="true">${esc(title)}${kanji}<span class="chev" aria-hidden="true">▼</span></button></h${Math.min(depth, 4)}>` +
    `<div class="wk-body">${parts}</div></section>`;
}

function rosterTable(t) {
  const cell = r => {
    const kanji = r.kanji ? ` <span class="wk-kanji">(${esc(r.kanji)})</span>` : '';
    const nm = r.link ? `<span role="link" tabindex="0" class="wk-link wk-person" data-person="${esc(r.link)}">${esc(r.name)}</span>` : esc(r.name);
    return nm + kanji;
  };
  return `<div class="wk-tablewrap"><table class="wk-roster"><thead><tr>${t.columns.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>` +
    t.rows.map(r => `<tr${r.id ? ` id="${esc(r.id)}"` : ''}><td>${r.n}</td><td>${cell(r)}</td><td>${esc(r.g)}</td></tr>`).join('') +
    `</tbody></table></div>`;
}

function addressTable(t) {
  const initials = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const dash = '<span class="wk-empty">—</span>';
  const row = r => {
    const pic = r.img
      ? `<img data-lb data-cap="${esc(r.name)}" class="wk-avatar" src="${esc(r.img)}" alt="${esc(r.name)}" loading="lazy">`
      : `<span class="wk-avatar ph" aria-hidden="true">${esc(initials(r.name))}</span>`;
    const nm = r.link ? `<span role="link" tabindex="0" class="wk-link wk-person" data-person="${esc(r.link)}">${esc(r.name)}</span>` : esc(r.name);
    return `<tr><td>${pic}</td><td>${nm}</td><td>${r.callRen ? esc(r.callRen) : dash}</td><td>${r.renCalls ? esc(r.renCalls) : dash}</td></tr>`;
  };
  return `<div class="wk-tablewrap"><table class="wk-roster wk-address"><thead><tr>${t.columns.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row).join('')}</tbody></table></div>`;
}

function statsBlock() {
  const st = state.data.stats, tab = st.tabs[state.statTab] || st.tabs[0];
  const tabs = st.tabs.length > 1
    ? `<div class="wk-minitabs" role="tablist">${st.tabs.map((t, i) => `<button type="button" class="wk-mtab" role="tab" aria-selected="${i === state.statTab}" data-stat="${i}">${esc(t.label)}</button>`).join('')}</div>`
    : '';
  return `<div class="wk-statswrap" data-stats>${tabs}<div class="wk-tablewrap"><table class="wk-stats"><thead><tr>${tab.cells.map(c => `<th scope="col">${esc(c.k)}</th>`).join('')}</tr></thead><tbody><tr>${tab.cells.map(c => `<td>${esc(c.v)}</td>`).join('')}</tr></tbody></table></div><p class="wk-scale">${tab.note ? esc(tab.note) + ' · ' : ''}Scale: ${esc(tab.scale)}</p></div>`;
}

// ---------- infobox ----------
const enabledVersions = () => state.data.character.versions.filter(v => v.enabled);
const currentVersion = () => enabledVersions().find(v => v.id === state.version) || enabledVersions()[0];

function infoValue(row) {
  const vs = enabledVersions();
  if (row.versionField && vs.length > 1) {
    const v = currentVersion(), o = v && v.overrides && v.overrides[row.versionField];
    if (o) return `<span>${md(o)}</span>`;
  }
  if (row.more) {
    return `<div class="wk-exprow"><div class="wk-exp-main"><span>${md(row.v)}</span><button type="button" class="wk-link" data-rowtoggle aria-expanded="false">[Show]</button></div><ul class="wk-restlist" hidden>${row.more.map(i => `<li>${md(i)}</li>`).join('')}</ul></div>`;
  }
  if (row.list) {
    const items = row.list.map(i => {
      const m = /^@(\S+)\s+(.*)$/.exec(i);
      if (m) return `<li><span role="link" tabindex="0" class="wk-link wk-person" data-person="${esc(m[1])}">${md(m[2])}</span></li>`;
      return row.link ? `<li><span role="link" tabindex="0" class="wk-link wk-goto" data-goto="${esc(row.link)}">${md(i)}</span></li>` : `<li>${md(i)}</li>`;
    });
    const long = items.length > 5;
    const shown = long ? items.slice(0, 3) : items;
    const rest = long ? items.slice(3) : [];
    return `<ul>${shown.join('')}</ul>` + (long ? `<ul class="wk-restlist" hidden>${rest.join('')}</ul><button type="button" class="wk-more" data-more aria-expanded="false">Show more</button>` : '');
  }
  return `<span${row.italic ? ' style="font-style:italic"' : ''}>${md(row.v)}</span>`;
}

function infobox() {
  const c = state.data.character;
  const p = c.portraits.find(x => x.id === state.portrait) || c.portraits[0];
  const vs = enabledVersions();
  const tabs = `<div class="wk-mtabs" role="tablist" aria-label="Media">${c.portraits.map(x => `<button type="button" class="wk-mtab" role="tab" aria-selected="${x.id === p.id}" data-portrait="${x.id}">${esc(x.label)}</button>`).join('')}</div>`;
  const sub = vs.length > 1 ? `<div class="wk-mtabs sub" role="tablist" aria-label="Version">${vs.map(v => `<button type="button" class="wk-mtab" role="tab" aria-selected="${v.id === currentVersion().id}" data-version="${v.id}">${esc(v.label)}</button>`).join('')}</div>` : '';
  const groups = c.infobox.map(g => `<div class="wk-group" data-open="${g.open !== false}"><button type="button" aria-expanded="${g.open !== false}">${esc(g.title)}<span class="chev" aria-hidden="true">⌃</span></button><div class="wk-rows">${g.rows.map(r => `<div class="wk-row"><b>${esc(r.k)}</b><div>${infoValue(r)}</div></div>`).join('')}</div></div>`).join('');
  return `<aside class="wk-infobox" aria-label="Character information"><div class="wk-ib-title">${esc(c.name)}</div>${tabs}${sub}<div class="wk-portrait${p.light ? ' light' : ''}"><img data-lb data-cap="${esc(p.alt)}" src="${esc(p.src)}" alt="${esc(p.alt)}"></div>${groups}</aside>`;
}

// ---------- page ----------
function tocShell() {
  return `<nav class="wk-toc" id="toc" aria-label="Contents"><div class="wk-toc-head"><strong>Contents</strong><button type="button" id="toc-toggle" aria-expanded="true">[hide]</button></div><div id="toc-list"></div></nav>`;
}

function head() {
  const c = state.data.character;
  return `<div class="wk-cats">in: ${c.categories.map(x => `<a>${esc(x)}</a>`).join(', ')}</div>` +
    `<h1 class="wk-title">${esc(c.title)}</h1>` +
    `<div class="wk-notice" role="note"><span class="ico" aria-hidden="true">⚠️</span><div>${md(c.spoilerNotice)}</div></div>` +
    `<div class="wk-tabs" role="tablist" aria-label="Page sections">${TABS.map(id => `<button type="button" class="wk-tab" role="tab" id="tab-${id}" aria-selected="${id === state.tab}" data-nav="${id}">${TAB_LABEL[id]}</button>`).join('')}</div>`;
}

function overview() {
  const c = state.data.character;
  return `<div class="wk-cols">${infobox()}<div class="wk-main">` +
    c.intro.map(p => `<p>${md(p)}</p>`).join('') + expandBlock(c.spoilerIntro) + tocShell() +
    state.data.sections.map(s => section(s)).join('') + `</div></div>`;
}

function gallery() {
  const g = state.data.gallery, tab = g.tabs.find(t => t.id === state.galleryTab) || g.tabs[0];
  return `<div class="wk-mtabs" role="tablist" aria-label="Gallery type">${g.tabs.map(t => `<button type="button" class="wk-mtab" role="tab" aria-selected="${t.id === tab.id}" data-gtab="${t.id}">${esc(t.label)}</button>`).join('')}</div>` +
    `<div class="wk-gallery">${tab.items.map(i => `<figure class="wk-gitem"><div class="box${i.light ? ' light' : ''}"><img data-lb data-cap="${esc(i.caption)}" src="${esc(i.src)}" alt="${esc(i.caption)}" loading="lazy"></div><figcaption>${esc(i.caption)}</figcaption></figure>`).join('')}</div>`;
}

function render() {
  uid = 0;
  const d = state.data;
  let body;
  if (state.tab === 'overview') body = overview();
  else if (state.tab === 'plot') body = tocShell() + d.plot.map(s => section(s)).join('');
  else if (state.tab === 'relationships') body = tocShell() + d.relationships.map(s => section(s)).join('');
  else body = gallery();
  $('#article').innerHTML = head() + body;
  document.title = `${d.character.title} | ${d.site.name}`;
  buildToc();
  observe();
  $$('#main-menu button').forEach(b => b.setAttribute('aria-current', String(b.dataset.nav === state.tab)));
  $('#toc-fab').hidden = !$('#toc');
}

function chrome() {
  const d = state.data;
  document.documentElement.dataset.theme = state.theme;
  $('#site-name').textContent = d.site.name;
  $('#site-series').textContent = d.site.series;
  $('#theme-btn').textContent = state.theme === 'dark' ? '☾' : '☀';
  $('#main-menu').innerHTML = d.site.menu.map(m => `<button type="button" data-nav="${m.id}">${esc(m.label)}</button>`).join('');
}

// ---------- TOC ----------
function tocFor(container, prefix) {
  const secs = $$(':scope > .wk-sec, :scope > .wk-body > .wk-sec', container);
  if (!secs.length) return '';
  return '<ol>' + secs.map((s, i) => {
    const n = prefix + (i + 1);
    const label = $('.wk-h', s).firstChild.textContent;
    return `<li><button type="button" class="wk-tocl" data-goto="${s.id}"><span class="n">${n}.</span>${esc(label)}</button>${tocFor(s, n + '.')}</li>`;
  }).join('') + '</ol>';
}
function buildToc() {
  const holder = $('#toc-list'); if (!holder) return;
  const root = $('#article .wk-main') || $('#article');
  holder.innerHTML = tocFor(root, '');
}

function goto(id) {
  const el = document.getElementById(id); if (!el) return;
  for (let p = el.closest('.wk-sec'); p; p = p.parentElement && p.parentElement.closest('.wk-sec')) {
    p.dataset.open = 'true';
    const b = $(':scope > .wk-hw > .wk-h', p); b && b.setAttribute('aria-expanded', 'true');
  }
  el.scrollIntoView({behavior: 'smooth', block: el.tagName === 'TR' ? 'center' : 'start'});
  if (el.tagName === 'TR') { el.classList.add('wk-flash'); setTimeout(() => el.classList.remove('wk-flash'), 1800); }
}

let io;
function observe() {
  io && io.disconnect();
  if (!('IntersectionObserver' in window)) return;
  io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$('#toc .wk-tocl, .wk-panel .wk-tocl').forEach(a => a.classList.toggle('active', a.dataset.goto === e.target.id));
  }), {rootMargin: '-90px 0px -65% 0px'});
  $$('#article .wk-sec').forEach(s => io.observe(s));
}

// ---------- routing, search, panel, lightbox ----------
function route() {
  const t = location.hash.replace(/^#\/?/, '').split('/')[0];
  state.tab = TABS.includes(t) ? t : 'overview';
  render();
  window.scrollTo(0, 0);
}
function nav(tab, anchor) {
  if (state.tab === tab && location.hash === '#/' + tab) { anchor && goto(anchor); return; }
  location.hash = '#/' + tab;
  if (anchor) setTimeout(() => goto(anchor), 60);
}

function searchIndex() {
  const d = state.data, out = [];
  const add = (tab, s) => {
    const title = s.title || s.name;
    const text = [(s.paras || []).join(' '), (s.list || []).join(' '), s.stub || '', s.spoiler ? [].concat(s.spoiler.text).join(' ') : '', s.table ? s.table.rows.map(r => r.name + ' ' + (r.kanji || '')).join(' ') : '', s.address ? s.address.rows.map(r => r.name).join(' ') : ''].join(' ');
    out.push({tab, id: s.id, title, text: plain(text)});
    (s.children || []).forEach(c => add(tab, c));
  };
  d.sections.forEach(s => add('overview', s));
  d.plot.forEach(s => add('plot', s));
  d.relationships.forEach(s => add('relationships', s));
  out.push({tab: 'overview', id: 'appearance', title: d.character.name, text: plain(d.character.intro.join(' '))});
  return out;
}
function doSearch(q) {
  const box = $('#search-results'); q = q.trim().toLowerCase();
  if (!q) { box.hidden = true; return; }
  const res = searchIndex().filter(r => (r.title + ' ' + r.text).toLowerCase().includes(q)).slice(0, 8);
  box.innerHTML = res.length ? res.map(r => {
    const i = r.text.toLowerCase().indexOf(q);
    const snip = i >= 0 ? '…' + r.text.slice(Math.max(0, i - 25), i + 60) + '…' : r.text.slice(0, 70);
    return `<button type="button" data-sr-tab="${r.tab}" data-sr-id="${esc(r.id)}"><strong>${esc(r.title)}</strong><br><small>${esc(snip)}</small></button>`;
  }).join('') : '<div style="padding:.6rem .8rem">No results</div>';
  box.hidden = false;
}

function openPanel() {
  const toc = $('#toc-list'); if (!toc) return;
  const p = $('#panel');
  p.innerHTML = `<div class="box"><div class="wk-toc"><div class="wk-toc-head"><strong>Contents</strong><button type="button" data-close>[close]</button></div>${toc.innerHTML}</div></div>`;
  p.hidden = false;
}
const closePanel = () => { $('#panel').hidden = true; };

let lbList = [], lbIdx = 0;
function openLb(i) {
  lbList = $$('#article img[data-lb]'); if (!lbList.length) return;
  lbIdx = (i + lbList.length) % lbList.length;
  const im = lbList[lbIdx], lb = $('#lightbox');
  lb.innerHTML = `<button type="button" style="top:0;right:0" data-lbclose aria-label="Close">✕</button>` +
    (lbList.length > 1 ? `<button type="button" style="left:0" data-lbprev aria-label="Previous">‹</button><button type="button" style="right:0" data-lbnext aria-label="Next">›</button>` : '') +
    `<figure><img src="${im.getAttribute('src')}" alt="${esc(im.alt)}"><figcaption>${esc(im.dataset.cap || '')}</figcaption></figure>`;
  lb.hidden = false;
}
const closeLb = () => { $('#lightbox').hidden = true; };

function refreshInfobox() {
  const old = $('#article .wk-infobox'); if (!old) return;
  old.outerHTML = infobox();
}

// ---------- events ----------
document.addEventListener('click', e => {
  const t = e.target;
  const img = t.closest('img[data-lb]'); if (img) return openLb($$('#article img[data-lb]').indexOf(img));
  if (t.closest('[data-lbclose]') || t.id === 'lightbox') return closeLb();
  if (t.closest('[data-lbprev]')) return openLb(lbIdx - 1);
  if (t.closest('[data-lbnext]')) return openLb(lbIdx + 1);
  if (t.closest('[data-close]') || t.id === 'panel') return closePanel();

  const nv = t.closest('[data-nav]'); if (nv) { closePanel(); return nav(nv.dataset.nav); }
  const gt = t.closest('[data-goto]'); if (gt) { closePanel(); return goto(gt.dataset.goto); }
  const pr = t.closest('[data-person]'); if (pr) return nav('relationships', pr.dataset.person);

  const ex = t.closest('[data-expand]');
  if (ex) {
    const body = document.getElementById(ex.dataset.expand), open = body.hidden;
    body.hidden = !open;
    ex.setAttribute('aria-expanded', String(open));
    ex.textContent = open ? '[Collapse]' : '[Expand]';
    return;
  }
  const h = t.closest('.wk-h');
  if (h) { const s = h.closest('.wk-sec'), o = s.dataset.open !== 'true'; s.dataset.open = String(o); h.setAttribute('aria-expanded', String(o)); return; }
  const gh = t.closest('.wk-group > button');
  if (gh) { const g = gh.parentElement, o = g.dataset.open !== 'true'; g.dataset.open = String(o); gh.setAttribute('aria-expanded', String(o)); return; }
  const mr = t.closest('[data-more]');
  if (mr) { const l = mr.previousElementSibling, o = l.hidden; l.hidden = !o; mr.textContent = o ? 'Show less' : 'Show more'; mr.setAttribute('aria-expanded', String(o)); return; }

  const rt = t.closest('[data-rowtoggle]');
  if (rt) { const l = rt.closest('.wk-exprow').querySelector('.wk-restlist'), o = l.hidden; l.hidden = !o; rt.textContent = o ? '[Hide]' : '[Show]'; rt.setAttribute('aria-expanded', String(o)); return; }
  const pt = t.closest('[data-portrait]'); if (pt) { state.portrait = pt.dataset.portrait; store.set('portrait', state.portrait); return refreshInfobox(); }
  const vr = t.closest('[data-version]'); if (vr) { state.version = vr.dataset.version; store.set('version', state.version); return refreshInfobox(); }
  const gtab = t.closest('[data-gtab]'); if (gtab) { state.galleryTab = gtab.dataset.gtab; return render(); }
  const st = t.closest('[data-stat]'); if (st) { state.statTab = +st.dataset.stat; const w = $('[data-stats]'); w.outerHTML = statsBlock(); return; }
  const sr = t.closest('[data-sr-id]'); if (sr) { $('#search-results').hidden = true; $('#search').value = ''; return nav(sr.dataset.srTab, sr.dataset.srId); }
  if (t.closest('#toc-toggle')) { const l = $('#toc-list'); l.hidden = !l.hidden; const b = $('#toc-toggle'); b.textContent = l.hidden ? '[show]' : '[hide]'; b.setAttribute('aria-expanded', String(!l.hidden)); return; }
  if (t.closest('#theme-btn')) { state.theme = state.theme === 'dark' ? 'light' : 'dark'; store.set('theme', state.theme); return chrome(); }
  if (t.closest('#toc-fab')) return openPanel();
  if (!t.closest('#search-results') && t.id !== 'search') $('#search-results').hidden = true;
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeLb(); closePanel(); $('#search-results').hidden = true; }
  if (!$('#lightbox').hidden) { if (e.key === 'ArrowLeft') openLb(lbIdx - 1); if (e.key === 'ArrowRight') openLb(lbIdx + 1); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="link"]')) { e.preventDefault(); e.target.click(); }
  const tab = e.target.closest && e.target.closest('.wk-tab');
  if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const i = TABS.indexOf(tab.dataset.nav) + (e.key === 'ArrowRight' ? 1 : -1);
    nav(TABS[(i + TABS.length) % TABS.length]);
    setTimeout(() => { const t2 = $('#tab-' + state.tab); t2 && t2.focus(); }, 80);
  }
});
$('#search').addEventListener('input', e => doSearch(e.target.value));
window.addEventListener('hashchange', route);
window.addEventListener('scroll', () => $('#topbar').classList.toggle('compact', window.scrollY > 60), {passive: true});

fetch('data.json', {cache: 'no-cache'}).then(r => r.json()).then(d => { state.data = d; chrome(); route(); })
  .catch(err => { $('#article').textContent = 'Failed to load data.json: ' + err; });
})();
