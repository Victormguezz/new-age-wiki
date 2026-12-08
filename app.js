(() => {
'use strict';

const TABS = ['overview', 'plot', 'relationships', 'gallery'];
const TAB_LABEL = {overview: 'Overview', plot: 'Plot', relationships: 'Relationships', gallery: 'Gallery'};

// Spanish interface strings (content lives in data.es.json). Keys are the English text.
const UI_ES = {
  "Contents": "Índice",
  "[hide]": "[ocultar]",
  "[show]": "[mostrar]",
  "in:": "en:",
  "[Expand]": "[Expandir]",
  "[Collapse]": "[Contraer]",
  "[Show]": "[Mostrar]",
  "[Hide]": "[Ocultar]",
  "Show more": "Ver más",
  "Show less": "Ver menos",
  "Search…": "Buscar…",
  "No results": "Sin resultados",
  "[close]": "[cerrar]",
  "Close": "Cerrar",
  "Previous": "Anterior",
  "Next": "Siguiente",
  "Loading…": "Cargando…",
  "Character information": "Información del personaje",
  "Page sections": "Secciones de la página",
  "Media": "Medios",
  "Gallery type": "Tipo de galería",
  "Toggle theme": "Cambiar tema",
  "Search the wiki": "Buscar en la wiki",
  "Main": "Principal",
  "Version": "Versión",
  "Failed to load data.json": "No se pudo cargar data.json",
  "Fan-made wiki about an original character. All content is original.": "Wiki hecha por fans sobre un personaje original. Todo el contenido es original.",
  "Character wiki for Kamiya Ren (Genesis) from Into the New Age of Heroes.": "Wiki del personaje Kamiya Ren (Genesis) de Into the New Age of Heroes.",
  "Overview": "Resumen",
  "Plot": "Historia",
  "Relationships": "Relaciones",
  "Gallery": "Galería",
  "Scale:": "Escala:",
  "Language": "Idioma"
};

const store = {
  get(k, d) { try { const v = localStorage.getItem('nw:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('nw:' + k, JSON.stringify(v)); } catch {} }
};

const urlLang = (() => { try { return new URLSearchParams(location.search).get('lang'); } catch { return null; } })();
const state = {
  data: null,
  datas: {en: null, es: null},
  lang: ['en', 'es'].includes(urlLang) ? urlLang : store.get('lang', 'en'),
  tab: 'overview',
  theme: store.get('theme', 'dark'),
  portrait: store.get('portrait', 'anime'),
  version: store.get('version', 'standard'),
  galleryTab: 'anime',
  statTab: 0
};

const tr = s => (state.lang === 'es' && UI_ES[s]) || s;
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
    `<button type="button" data-expand="${id}" aria-expanded="false" aria-controls="${id}">${tr('[Expand]')}</button></div>` +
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
  return `<div class="wk-statswrap" data-stats>${tabs}<div class="wk-tablewrap"><table class="wk-stats"><thead><tr>${tab.cells.map(c => `<th scope="col">${esc(c.k)}</th>`).join('')}</tr></thead><tbody><tr>${tab.cells.map(c => `<td>${esc(c.v)}</td>`).join('')}</tr></tbody></table></div><p class="wk-scale">${tab.note ? esc(tab.note) + ' · ' : ''}${esc(tr('Scale:'))} ${esc(tab.scale)}</p></div>`;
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
    return `<div class="wk-exprow"><div class="wk-exp-main"><span>${md(row.v)}</span><button type="button" class="wk-link" data-rowtoggle aria-expanded="false">${tr('[Show]')}</button></div><ul class="wk-restlist" hidden>${row.more.map(i => `<li>${md(i)}</li>`).join('')}</ul></div>`;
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
    return `<ul>${shown.join('')}</ul>` + (long ? `<ul class="wk-restlist" hidden>${rest.join('')}</ul><button type="button" class="wk-more" data-more aria-expanded="false">${tr('Show more')}</button>` : '');
  }
  return `<span${row.italic ? ' style="font-style:italic"' : ''}>${md(row.v)}</span>`;
}

function infobox() {
  const c = state.data.character;
  const p = c.portraits.find(x => x.id === state.portrait) || c.portraits[0];
  const vs = enabledVersions();
  const tabs = `<div class="wk-mtabs" role="tablist" aria-label="${tr('Media')}">${c.portraits.map(x => `<button type="button" class="wk-mtab" role="tab" aria-selected="${x.id === p.id}" data-portrait="${x.id}">${esc(x.label)}</button>`).join('')}</div>`;
  const sub = vs.length > 1 ? `<div class="wk-mtabs sub" role="tablist" aria-label="${tr('Version')}">${vs.map(v => `<button type="button" class="wk-mtab" role="tab" aria-selected="${v.id === currentVersion().id}" data-version="${v.id}">${esc(v.label)}</button>`).join('')}</div>` : '';
  const groups = c.infobox.map(g => `<div class="wk-group" data-open="${g.open !== false}"><button type="button" aria-expanded="${g.open !== false}">${esc(g.title)}<span class="chev" aria-hidden="true">⌃</span></button><div class="wk-rows">${g.rows.map(r => `<div class="wk-row"><b>${esc(r.k)}</b><div>${infoValue(r)}</div></div>`).join('')}</div></div>`).join('');
  return `<aside class="wk-infobox" aria-label="${tr('Character information')}"><div class="wk-ib-title">${esc(c.name)}</div>${tabs}${sub}<div class="wk-portrait${p.light ? ' light' : ''}"><img data-lb data-cap="${esc(p.alt)}" src="${esc(p.src)}" alt="${esc(p.alt)}"></div>${groups}</aside>`;
}

// ---------- page ----------
function tocShell() {
  return `<nav class="wk-toc" id="toc" aria-label="${tr('Contents')}"><div class="wk-toc-head"><strong>${tr('Contents')}</strong><button type="button" id="toc-toggle" aria-expanded="true">${tr('[hide]')}</button></div><div id="toc-list"></div></nav>`;
}

function head() {
  const c = state.data.character;
  return `<div class="wk-cats">${tr('in:')} ${c.categories.map(x => `<a>${esc(x)}</a>`).join(', ')}</div>` +
    `<h1 class="wk-title">${esc(c.title)}</h1>` +
    `<div class="wk-notice" role="note"><span class="ico" aria-hidden="true">⚠️</span><div>${md(c.spoilerNotice)}</div></div>` +
    `<div class="wk-tabs" role="tablist" aria-label="${tr('Page sections')}">${TABS.map(id => `<button type="button" class="wk-tab" role="tab" id="tab-${id}" aria-selected="${id === state.tab}" data-nav="${id}">${tr(TAB_LABEL[id])}</button>`).join('')}</div>`;
}

function overview() {
  const c = state.data.character;
  return `<div class="wk-cols">${infobox()}<div class="wk-main">` +
    c.intro.map(p => `<p>${md(p)}</p>`).join('') + expandBlock(c.spoilerIntro) + tocShell() +
    state.data.sections.map(s => section(s)).join('') + `</div></div>`;
}

function gallery() {
  const g = state.data.gallery, tab = g.tabs.find(t => t.id === state.galleryTab) || g.tabs[0];
  return `<div class="wk-mtabs" role="tablist" aria-label="${tr('Gallery type')}">${g.tabs.map(t => `<button type="button" class="wk-mtab" role="tab" aria-selected="${t.id === tab.id}" data-gtab="${t.id}">${esc(t.label)}</button>`).join('')}</div>` +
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
  document.documentElement.lang = state.lang;
  $('#site-name').textContent = d.site.name;
  $('#site-series').textContent = d.site.series;
  $('#theme-btn').textContent = state.theme === 'dark' ? '☾' : '☀';
  $('#main-menu').innerHTML = d.site.menu.map(m => `<button type="button" data-nav="${m.id}">${esc(m.label)}</button>`).join('');
  $$('#main-menu button').forEach(b => b.setAttribute('aria-current', String(b.dataset.nav === state.tab)));
  $$('[data-i18n]').forEach(e => { e.textContent = tr(e.dataset.i18n); });
  $$('[data-i18n-ph]').forEach(e => { e.placeholder = tr(e.dataset.i18nPh); });
  $$('[data-i18n-aria]').forEach(e => e.setAttribute('aria-label', tr(e.dataset.i18nAria)));
  const meta = $('meta[name="description"]');
  if (meta) meta.content = tr('Character wiki for Kamiya Ren (Genesis) from Into the New Age of Heroes.');
  $$('[data-lang]').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang));
    b.disabled = !state.datas[b.dataset.lang];
  });
}

// ---------- language switch (same page, no reload) ----------
function captureUi() {
  let anchor = null;
  for (const sec of $$('#article .wk-sec')) {
    const r = sec.getBoundingClientRect();
    if (r.bottom > 90) { anchor = {id: sec.id, top: r.top}; break; }
  }
  const idx = (sel, attr, val) => $$(sel).map((b, i) => b.getAttribute(attr) === val ? i : -1).filter(i => i >= 0);
  return {
    anchor, y: window.scrollY,
    expanded: $$('[data-expand][aria-expanded="true"]').map(b => b.dataset.expand),
    closedSecs: $$('#article .wk-sec[data-open="false"]').map(x => x.id),
    closedGroups: $$('.wk-group').map((g, i) => g.dataset.open === 'false' ? i : -1).filter(i => i >= 0),
    more: idx('[data-more]', 'aria-expanded', 'true'),
    rows: idx('[data-rowtoggle]', 'aria-expanded', 'true'),
    tocHidden: !!($('#toc-list') && $('#toc-list').hidden)
  };
}
function restoreUi(u) {
  u.expanded.forEach(id => {
    const b = $(`[data-expand="${id}"]`), body = document.getElementById(id);
    if (b && body) { body.hidden = false; b.setAttribute('aria-expanded', 'true'); b.textContent = tr('[Collapse]'); }
  });
  u.closedSecs.forEach(id => {
    const sec = document.getElementById(id);
    if (sec) { sec.dataset.open = 'false'; const h = $(':scope > .wk-hw > .wk-h', sec); h && h.setAttribute('aria-expanded', 'false'); }
  });
  const groups = $$('.wk-group');
  u.closedGroups.forEach(i => { const g = groups[i]; if (g) { g.dataset.open = 'false'; g.firstElementChild.setAttribute('aria-expanded', 'false'); } });
  const mores = $$('[data-more]');
  u.more.forEach(i => { const b = mores[i]; if (b) { b.previousElementSibling.hidden = false; b.textContent = tr('Show less'); b.setAttribute('aria-expanded', 'true'); } });
  const rows = $$('[data-rowtoggle]');
  u.rows.forEach(i => { const b = rows[i]; if (b) { b.closest('.wk-exprow').querySelector('.wk-restlist').hidden = false; b.textContent = tr('[Hide]'); b.setAttribute('aria-expanded', 'true'); } });
  if (u.tocHidden && $('#toc-list')) { $('#toc-list').hidden = true; $('#toc-toggle').textContent = tr('[show]'); $('#toc-toggle').setAttribute('aria-expanded', 'false'); }
  let top = u.y;
  if (u.anchor) {
    const el = document.getElementById(u.anchor.id);
    if (el) top = window.scrollY + el.getBoundingClientRect().top - u.anchor.top;
  }
  window.scrollTo({top, behavior: 'instant'});
}
function setLang(l) {
  if (!['en', 'es'].includes(l) || l === state.lang || !state.datas[l]) return;
  const snap = captureUi();
  closePanel(); closeLb();
  $('#search-results').hidden = true; $('#search').value = '';
  state.lang = l; store.set('lang', l); state.data = state.datas[l];
  try {
    const u = new URL(location.href);
    if (l === 'es') u.searchParams.set('lang', 'es'); else u.searchParams.delete('lang');
    history.replaceState(null, '', u);
  } catch {}
  chrome(); render(); restoreUi(snap);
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
  }).join('') : `<div style="padding:.6rem .8rem">${esc(tr('No results'))}</div>`;
  box.hidden = false;
}

function openPanel() {
  const toc = $('#toc-list'); if (!toc) return;
  const p = $('#panel');
  p.innerHTML = `<div class="box"><div class="wk-toc"><div class="wk-toc-head"><strong>${tr('Contents')}</strong><button type="button" data-close>${tr('[close]')}</button></div>${toc.innerHTML}</div></div>`;
  p.hidden = false;
}
const closePanel = () => { $('#panel').hidden = true; };

let lbList = [], lbIdx = 0;
function openLb(i) {
  lbList = $$('#article img[data-lb]'); if (!lbList.length) return;
  lbIdx = (i + lbList.length) % lbList.length;
  const im = lbList[lbIdx], lb = $('#lightbox');
  lb.innerHTML = `<button type="button" style="top:0;right:0" data-lbclose aria-label="${tr('Close')}">✕</button>` +
    (lbList.length > 1 ? `<button type="button" style="left:0" data-lbprev aria-label="${tr('Previous')}">‹</button><button type="button" style="right:0" data-lbnext aria-label="${tr('Next')}">›</button>` : '') +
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

  const lg = t.closest('[data-lang]'); if (lg) return setLang(lg.dataset.lang);

  const nv = t.closest('[data-nav]'); if (nv) { closePanel(); return nav(nv.dataset.nav); }
  const gt = t.closest('[data-goto]'); if (gt) { closePanel(); return goto(gt.dataset.goto); }
  const pr = t.closest('[data-person]'); if (pr) return nav('relationships', pr.dataset.person);

  const ex = t.closest('[data-expand]');
  if (ex) {
    const body = document.getElementById(ex.dataset.expand), open = body.hidden;
    body.hidden = !open;
    ex.setAttribute('aria-expanded', String(open));
    ex.textContent = open ? tr('[Collapse]') : tr('[Expand]');
    return;
  }
  const h = t.closest('.wk-h');
  if (h) { const s = h.closest('.wk-sec'), o = s.dataset.open !== 'true'; s.dataset.open = String(o); h.setAttribute('aria-expanded', String(o)); return; }
  const gh = t.closest('.wk-group > button');
  if (gh) { const g = gh.parentElement, o = g.dataset.open !== 'true'; g.dataset.open = String(o); gh.setAttribute('aria-expanded', String(o)); return; }
  const mr = t.closest('[data-more]');
  if (mr) { const l = mr.previousElementSibling, o = l.hidden; l.hidden = !o; mr.textContent = o ? tr('Show less') : tr('Show more'); mr.setAttribute('aria-expanded', String(o)); return; }

  const rt = t.closest('[data-rowtoggle]');
  if (rt) { const l = rt.closest('.wk-exprow').querySelector('.wk-restlist'), o = l.hidden; l.hidden = !o; rt.textContent = o ? tr('[Hide]') : tr('[Show]'); rt.setAttribute('aria-expanded', String(o)); return; }
  const pt = t.closest('[data-portrait]'); if (pt) { state.portrait = pt.dataset.portrait; store.set('portrait', state.portrait); return refreshInfobox(); }
  const vr = t.closest('[data-version]'); if (vr) { state.version = vr.dataset.version; store.set('version', state.version); return refreshInfobox(); }
  const gtab = t.closest('[data-gtab]'); if (gtab) { state.galleryTab = gtab.dataset.gtab; return render(); }
  const st = t.closest('[data-stat]'); if (st) { state.statTab = +st.dataset.stat; const w = $('[data-stats]'); w.outerHTML = statsBlock(); return; }
  const sr = t.closest('[data-sr-id]'); if (sr) { $('#search-results').hidden = true; $('#search').value = ''; return nav(sr.dataset.srTab, sr.dataset.srId); }
  if (t.closest('#toc-toggle')) { const l = $('#toc-list'); l.hidden = !l.hidden; const b = $('#toc-toggle'); b.textContent = l.hidden ? tr('[show]') : tr('[hide]'); b.setAttribute('aria-expanded', String(!l.hidden)); return; }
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

const getJson = f => fetch(f, {cache: 'no-cache'}).then(r => { if (r.ok === false) throw new Error(f + ' ' + r.status); return r.json(); });
Promise.all([getJson('data.json'), getJson('data.es.json').catch(() => null)])
  .then(([en, es]) => {
    state.datas = {en, es};
    if (state.lang === 'es' && !es) state.lang = 'en';
    state.data = state.datas[state.lang];
    chrome(); route();
  })
  .catch(err => { $('#article').textContent = tr('Failed to load data.json') + ': ' + err; });
})();
