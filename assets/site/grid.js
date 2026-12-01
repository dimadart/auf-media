import { openEvent, isEventOpen } from './detail.js';
import * as When from './when.js';

const batchSize = 30;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function previewCard(project, eager) {
  const {title, image, hover, url, services, caption, tag} = project;
  const tags = project.tags || [];
  const picture = image
    ? `<img class="pf-cover" src="${escapeHtml(image)}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`
      + (hover ? `<img class="pf-hover" src="${escapeHtml(hover)}" alt="" loading="lazy" decoding="async">` : '')
    : `<span class="pf-blank" aria-hidden="true">${escapeHtml(tag || 'AUF')}</span>`;
  const open = url ? `<a href="${escapeHtml(url)}">` : `<div class="pf-link" tabindex="0" role="button" aria-haspopup="dialog" aria-label="${escapeHtml(title)}">`;
  return `<article class="pf-tile" data-slug="${escapeHtml(project.slug)}">${open}
    <div class="pf-picture">${picture}</div>
    <div class="pf-label">${tags.length ? `<ul class="pf-tags">${tags.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul>` : ''}<h2>${escapeHtml(title)}</h2>
    ${services.length ? `<ul class="pf-services">${services.map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ul>` : ''}
    ${caption ? `<p class="pf-caption">${escapeHtml(caption)}</p>` : ''}</div>
  ${url ? '</a>' : '</div>'}</article>`;
}

function columnCount(width) {
  if (width <= 640) return 1;
  if (width <= 1024) return 2;
  if (width <= 1280) return 3;
  if (width <= 1536) return 4;
  return 5;
}

export function mountGrid(root, data) {
  const itemsBySlug = new Map(data.projects.map(item => [item.slug, item]));
  const filterBySlug = new Map(data.filters.map(f => [f.slug, f]));
  const readFormats = () => (new URL(location.href).searchParams.get('filter') || '').split(',').filter(s => filterBySlug.has(s));
  let formats = readFormats();
  let visible = batchSize;
  let columns = 0;
  let loaded = 0;
  let items = [];
  const getWhen = () => new URL(location.href).searchParams.get('when') || data.defaultWhen || 'all';
  let when = data.dates ? getWhen() : 'all';
  root.classList.add('pf');
  const pickers = (data.filters.length || data.dates) ? `<div class="pf-pick">
      <div class="pf-pick-row">
        ${data.filters.length ? `<span class="pf-fmt-title">${escapeHtml(data.filterLabel || 'Выбери формат')}</span>` : ''}
        ${data.dates ? `<button class="pf-when" type="button" aria-expanded="false" aria-controls="pf-whenpanel"><img src="/assets/site/icons/calendar.svg" alt="" width="20" height="20"><span class="pf-when-v"></span><span class="pf-caret" aria-hidden="true">▾</span></button><div class="pf-whenpanel" id="pf-whenpanel" hidden></div>` : ''}
      </div>
      ${data.filters.length ? `<ul class="pf-fmtlist">${data.filters.map(f => `<li><button type="button" data-fmt="${escapeHtml(f.slug)}" aria-pressed="false">${f.icon ? `<img src="${escapeHtml(f.icon)}" alt="" width="22" height="22">` : ''}<span>${escapeHtml(f.label)}</span></button></li>`).join('')}</ul>` : ''}
    </div>` : '';
  root.innerHTML = `<div class="pf-intro"><div class="pf-statement"><p><span>${escapeHtml(data.statement)}</span></p>${data.note ? `<p class="pf-note">${escapeHtml(data.note)}</p>` : ''}</div>${pickers}</div>
    <div class="pf-stage"><div class="pf-columns"></div><div class="pf-none" hidden><p>Под этот выбор пока ничего нет.</p><button type="button" data-reset>Показать всё</button></div>${data.projects.length ? '' : `<p class="pf-empty">${escapeHtml(data.empty || 'Пока пусто.')}</p>`}</div>
    <div class="pf-pager"><button type="button">Показать ещё</button></div>`;
  const grid = root.querySelector('.pf-columns');
  const pager = root.querySelector('.pf-pager button');
  const none = root.querySelector('.pf-none');
  const fmtValue = root.querySelector('.pf-fmt-v');
  const whenValue = root.querySelector('.pf-when-v');

  function updateColumns(force = false) {
    const count = columnCount(window.innerWidth);
    if (force || count !== columns) {
      columns = count;
      loaded = 0;
      grid.replaceChildren();
      grid.style.setProperty('--pf-cols', count);
    }
    const end = Math.min(items.length, visible);
    for (let i = loaded; i < end; i++) grid.insertAdjacentHTML('beforeend', previewCard(items[i], i < count * 2));
    loaded = end;
    pager.hidden = end >= items.length;
  }
  function syncUrl() {
    const url = new URL(location.href);
    if (formats.length) url.searchParams.set('filter', formats.join(',')); else url.searchParams.delete('filter');
    if (when === (data.defaultWhen || 'all')) url.searchParams.delete('when'); else url.searchParams.set('when', when);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }
  function inFormats(p) {
    if (!formats.length) return true;
    return formats.some(slug => filterBySlug.get(slug).ids.includes(p.slug));
  }
  function applyFilter() {
    items = data.projects.filter(p => inFormats(p) && (!data.dates || When.matches(p, when)));
    visible = batchSize;
    root.querySelectorAll('.pf-fmtlist [data-fmt]').forEach(b => b.setAttribute('aria-pressed', String(formats.includes(b.dataset.fmt))));
    if (whenValue) whenValue.textContent = When.label(when);
    none.hidden = Boolean(items.length) || !data.projects.length;
    updateColumns(true);
  }

  // ───────── Шторка (формат и даты): снизу на телефоне, окно на компьютере ─────────
  let sheet = null, sheetKind = '';
  function dayCounts() {
    const c = {};
    for (const p of data.projects) {
      if (!inFormats(p) || (!p.date && !p.end_date)) continue;
      const d0 = p.date || p.end_date, d1 = p.end_date || p.date;
      for (const d of When.days(28)) if (d.iso >= d0 && d.iso <= d1) c[d.iso] = (c[d.iso] || 0) + 1;
    }
    return c;
  }
  function sheetBody(kind) {
    if (kind === 'fmt') {
      const count = slug => data.projects.filter(p => filterBySlug.get(slug).ids.includes(p.slug) && (!data.dates || When.matches(p, when))).length;
      return `<div class="pf-sheet-head"><span>Формат</span><button type="button" data-sheet-close aria-label="Закрыть">×</button></div>
        <ul class="pf-fmts">${data.filters.map(f => `<li><button type="button" data-fmt="${escapeHtml(f.slug)}" aria-pressed="${formats.includes(f.slug)}">${f.icon ? `<img src="${escapeHtml(f.icon)}" alt="" width="24" height="24">` : '<span class="pf-noico"></span>'}<span class="l">${escapeHtml(f.label)}</span><span class="n">${count(f.slug) || ''}</span></button></li>`).join('')}</ul>
        <div class="pf-sheet-foot"><button type="button" class="ghost" data-fmt-clear>Сбросить</button><button type="button" data-sheet-close>Показать${items.length ? ` · ${items.length}` : ''}</button></div>`;
    }
    const c = dayCounts();
    return `<div class="pf-sheet-head"><span>Когда</span><button type="button" data-sheet-close aria-label="Закрыть">×</button></div>
      <ul class="pf-presets">${When.PRESETS.map(([k, l]) => `<li><button type="button" data-when="${k}" aria-pressed="${when === k}">${l}</button></li>`).join('')}</ul>
      <p class="pf-sheet-sub">Или выбери день или период: начало и конец</p>
      <div class="pf-days">${When.days(28).map(d => `<button type="button" data-day="${d.iso}" aria-pressed="${dayState(d.iso) !== ''}" class="${c[d.iso] ? 'has' : 'no'}${d.weekend ? ' we' : ''} ${dayState(d.iso)}"><span class="wd">${d.wd}</span><span class="dn">${d.day}</span><span class="mo">${d.first ? d.mon : ''}</span><i aria-hidden="true"></i></button>`).join('')}</div>
      <div class="pf-apply"><span>${pick.a ? When.span(...[pick.a, pick.b || pick.a].sort()) : 'Дни не выбраны'}</span><button type="button" data-apply${pick.a ? '' : ' disabled'}>Применить</button></div>`;
  }
  // Период: первый клик — начало, второй — конец; «Применить» закрывает.
  let pick = {a: '', b: ''};
  function syncPick() { const r = When.range(when); pick = r && !When.PRESETS.some(([k]) => k === when) ? {a: r[0], b: r[1] === r[0] ? '' : r[1]} : {a: '', b: ''}; }
  function dayState(iso) {
    if (!pick.a) return '';
    const [lo, hi] = [pick.a, pick.b || pick.a].sort();
    if (iso === lo && iso === hi) return 'sel-one';
    if (iso === lo) return 'sel-start';
    if (iso === hi) return 'sel-end';
    return iso > lo && iso < hi ? 'sel-mid' : '';
  }
  function openSheet(kind) {
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'pf-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      sheet.innerHTML = '<div class="pf-sheet-in"></div>';
      document.body.append(sheet);
      sheet.addEventListener('click', sheetClick);
    }
    sheetKind = kind;
    sheet.setAttribute('aria-label', kind === 'fmt' ? 'Формат' : 'Когда');
    sheet.firstChild.innerHTML = sheetBody(kind);
    sheet.classList.add('open');
    document.documentElement.classList.add('pf-sheet-open');
    const cur = sheet.querySelector('[aria-pressed="true"]') || sheet.querySelector('[data-fmt],[data-when]');
    if (cur) { cur.focus({preventScroll: true}); cur.scrollIntoView({block: 'nearest', inline: 'center'}); }
  }
  function closeSheet() {
    if (!sheet || !sheet.classList.contains('open')) return;
    sheet.classList.remove('open');
    document.documentElement.classList.remove('pf-sheet-open');
    root.querySelector(sheetKind === 'fmt' ? '.pf-fmt' : '.pf-when')?.focus({preventScroll: true});
  }
  function sheetClick(event) {
    if (event.target === sheet || event.target.closest('[data-sheet-close]')) return closeSheet();
    const f = event.target.closest('[data-fmt]');
    if (f) {
      const slug = f.dataset.fmt;
      formats = formats.includes(slug) ? formats.filter(s => s !== slug) : [...formats, slug];
      syncUrl(); applyFilter();
      const keep = slug;
      sheet.firstChild.innerHTML = sheetBody('fmt');
      sheet.querySelector(`[data-fmt="${CSS.escape(keep)}"]`)?.focus({preventScroll: true});
      return;
    }
    if (event.target.closest('[data-fmt-clear]')) { formats = []; syncUrl(); applyFilter(); sheet.firstChild.innerHTML = sheetBody('fmt'); return; }
    const w = event.target.closest('[data-when]');
    if (w) { when = w.dataset.when; syncUrl(); applyFilter(); closeSheet(); }
  }
  // Даты выпадают прямо под кнопкой.
  const panel = root.querySelector('.pf-whenpanel');
  const whenButton = root.querySelector('.pf-when');
  const panelOpen = () => panel && !panel.hidden;
  function renderPanel() { panel.innerHTML = sheetBody('when').replace(/<div class="pf-sheet-head">[\s\S]*?<\/div>/, ''); }
  function togglePanel(force) {
    if (!panel) return;
    const open = force === undefined ? panel.hidden : force;
    if (open) { syncPick(); renderPanel(); }
    panel.hidden = !open;
    whenButton.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('[aria-pressed="true"]')?.scrollIntoView({block: 'nearest', inline: 'center'});
  }
  const outside = event => { if (panelOpen() && !event.target.closest('.pf-whenpanel, .pf-when')) togglePanel(false); };
  document.addEventListener('click', outside);
  const sheetKeys = event => { if (event.key === 'Escape') { closeSheet(); if (panelOpen()) { togglePanel(false); whenButton.focus(); } } };
  document.addEventListener('keydown', sheetKeys);

  function openTile(tile) {
    if (tile && !isEventOpen()) openEvent(tile, itemsBySlug.get(tile.dataset.slug), root);
  }
  function keydown(event) {
    const link = event.target.closest('.pf-link');
    if (link && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openTile(link.closest('.pf-tile')); }
  }
  function click(event) {
    const card = event.target.closest('.pf-tile .pf-link');
    if (card) return openTile(card.closest('.pf-tile'));
    const fmt = event.target.closest('.pf-fmtlist [data-fmt]');
    if (fmt) { const slug = fmt.dataset.fmt; formats = formats.includes(slug) ? formats.filter(s => s !== slug) : [...formats, slug]; syncUrl(); applyFilter(); if (panelOpen()) renderPanel(); return; }
    if (event.target.closest('.pf-when')) return togglePanel();
    const day = event.target.closest('.pf-whenpanel [data-day]');
    if (day) {
      const iso = day.dataset.day;
      if (!pick.a || pick.b) pick = {a: iso, b: ''};
      else if (iso === pick.a) pick = {a: '', b: ''};
      else pick.b = iso;
      return renderPanel();
    }
    if (event.target.closest('.pf-whenpanel [data-apply]')) {
      if (!pick.a) return;
      const [lo, hi] = [pick.a, pick.b || pick.a].sort();
      when = lo === hi ? lo : `${lo}_${hi}`;
      syncUrl(); applyFilter(); return togglePanel(false);
    }
    const w = event.target.closest('.pf-whenpanel [data-when]');
    if (w) { when = w.dataset.when; syncUrl(); applyFilter(); return togglePanel(false); }
    if (event.target.closest('[data-reset]')) { formats = []; when = 'all'; syncUrl(); return applyFilter(); }
    if (event.target.closest('.pf-pager button')) { visible += batchSize; updateColumns(); }
  }
  const resize = () => { if (!isEventOpen()) updateColumns(); };
  const historyChange = () => { formats = readFormats(); when = data.dates ? getWhen() : 'all'; applyFilter(); };
  applyFilter();
  root.addEventListener('click', click);
  root.addEventListener('keydown', keydown);
  const startEvent = new URL(location.href).searchParams.get('event');
  if (startEvent) setTimeout(() => openTile(root.querySelector(`.pf-tile[data-slug="${CSS.escape(startEvent)}"]`)), 350);
  addEventListener('resize', resize);
  addEventListener('popstate', historyChange);
  return () => {
    root.removeEventListener('click', click);
    document.removeEventListener('keydown', sheetKeys);
    removeEventListener('resize', resize);
    removeEventListener('popstate', historyChange);
  };
}
