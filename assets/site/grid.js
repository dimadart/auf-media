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
  const getFilter = () => {
    const slug = new URL(location.href).searchParams.get('filter');
    return data.filters.find(filter => filter.slug === slug) || null;
  };
  let selected = getFilter();
  let visible = batchSize;
  let columns = 0;
  let loaded = 0;
  let items = [];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const videoObserver = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting && !motion.matches) target.play().catch(() => {});
      else target.pause();
    }
  });
  root.classList.add('pf');
  root.innerHTML = `<div class="pf-intro"><div class="pf-statement"><p><span>${escapeHtml(data.statement)}</span></p>${data.note ? `<p class="pf-note">${escapeHtml(data.note)}</p>` : ''}
    ${data.dates ? `<div class="pf-whenbar"><span class="pf-when-l">Когда</span><button class="pf-when" type="button" aria-haspopup="dialog" aria-controls="pf-sheet"><span class="pf-when-v"></span> <span aria-hidden="true">▾</span></button></div>` : ''}</div>
    ${data.filters.length ? `
    <nav class="pf-filters" aria-label="Фильтры афиши">
      <a class="pf-all" data-pf-filter="" href="?" >${data.all}</a>
      <button class="pf-toggle" type="button" aria-controls="portfolio-filters" aria-expanded="false">${escapeHtml(data.filterLabel || 'Фильтры')} <span aria-hidden="true">+</span></button>
      <ul id="portfolio-filters">${data.filters.map(f => `<li><a data-pf-filter="${f.slug}" href="?filter=${f.slug}">${f.icon ? `<img class="pf-ico" src="${escapeHtml(f.icon)}" alt="" width="22" height="22">` : ''}${escapeHtml(f.label)}</a></li>`).join('')}</ul>
    </nav>` : ''}</div><div class="pf-stage"><div class="pf-columns"></div><div class="pf-none" hidden><p>На эти даты пока ничего нет.</p><button type="button" data-when="all">Показать все даты</button></div>${data.projects.length ? '' : `<p class="pf-empty">${escapeHtml(data.empty || 'Пока пусто.')}</p>`}</div>
    <div class="pf-pager"><button type="button">Показать ещё</button></div>`;
  const grid = root.querySelector('.pf-columns');
  const pager = root.querySelector('.pf-pager button');
  const toggle = root.querySelector('.pf-toggle');
  const filterLinks = [...root.querySelectorAll('[data-pf-filter]')];
  function updateColumns(force = false) {
    const count = columnCount(window.innerWidth);
    if (force || count !== columns) {
      columns = count;
      loaded = 0;
      videoObserver.disconnect();
      grid.replaceChildren();
      grid.style.setProperty('--pf-cols', count);
    }
    const end = Math.min(items.length, visible);
    for (let i = loaded; i < end; i++) {
      const col = grid;
      col.insertAdjacentHTML('beforeend', previewCard(items[i], i < count * 2));
      const video = col.lastElementChild.querySelector('video');
      if (video) videoObserver.observe(video);
    }
    loaded = end;
    pager.hidden = end >= items.length;
  }
  const getWhen = () => new URL(location.href).searchParams.get('when') || data.defaultWhen || 'all';
  let when = data.dates ? getWhen() : 'all';
  const whenValue = root.querySelector('.pf-when-v');
  const none = root.querySelector('.pf-none');
  let sheet = null;
  function counts() {
    const c = {};
    for (const p of data.projects) {
      if (!p.date && !p.end_date) continue;
      const d0 = p.date || p.end_date, d1 = p.end_date || p.date;
      for (const d of When.days(28)) if (d.iso >= d0 && d.iso <= d1) c[d.iso] = (c[d.iso] || 0) + 1;
    }
    return c;
  }
  function buildSheet() {
    const c = counts();
    sheet = document.createElement('div');
    sheet.className = 'pf-sheet';
    sheet.id = 'pf-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Когда');
    sheet.innerHTML = `<div class="pf-sheet-in"><div class="pf-sheet-head"><span>Когда</span><button type="button" data-sheet-close aria-label="Закрыть">×</button></div>
      <ul class="pf-presets">${When.PRESETS.map(([k, l]) => `<li><button type="button" data-when="${k}" aria-pressed="${when === k}">${l}</button></li>`).join('')}</ul>
      <p class="pf-sheet-sub">Или выбери день</p>
      <div class="pf-days">${When.days(28).map(d => `<button type="button" data-when="${d.iso}" aria-pressed="${when === d.iso}" class="${c[d.iso] ? 'has' : 'no'}${d.weekend ? ' we' : ''}"><span class="wd">${d.wd}</span><span class="dn">${d.day}</span><span class="mo">${d.first ? d.mon : ''}</span><i aria-hidden="true"></i></button>`).join('')}</div></div>`;
    document.body.append(sheet);
    sheet.addEventListener('click', event => {
      if (event.target === sheet || event.target.closest('[data-sheet-close]')) return closeSheet();
      const b = event.target.closest('[data-when]');
      if (b) { setWhen(b.dataset.when); closeSheet(); }
    });
  }
  function openSheet() {
    if (!sheet) buildSheet();
    sheet.querySelectorAll('[data-when]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.when === when)));
    sheet.classList.add('open');
    document.documentElement.classList.add('pf-sheet-open');
    const cur = sheet.querySelector('[aria-pressed="true"]') || sheet.querySelector('[data-when]');
    cur.focus({preventScroll: true});
    cur.scrollIntoView({block: 'nearest', inline: 'center'});
  }
  function closeSheet() {
    if (!sheet || !sheet.classList.contains('open')) return;
    sheet.classList.remove('open');
    document.documentElement.classList.remove('pf-sheet-open');
    root.querySelector('.pf-when')?.focus({preventScroll: true});
  }
  function setWhen(key) {
    when = key;
    const url = new URL(location.href);
    if (key === (data.defaultWhen || 'all')) url.searchParams.delete('when'); else url.searchParams.set('when', key);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    applyFilter();
  }
  const sheetKeys = event => { if (event.key === 'Escape') closeSheet(); };
  document.addEventListener('keydown', sheetKeys);
  function applyFilter() {
    items = selected ? selected.ids.map(slug => itemsBySlug.get(slug)).filter(Boolean) : data.projects;
    if (data.dates) {
      items = items.filter(p => When.matches(p, when));
      whenValue.textContent = When.label(when);
      none.hidden = Boolean(items.length) || !data.projects.length;
    }
    visible = batchSize;
    for (const link of filterLinks) {
      const url = new URL(location.href);
      if (link.dataset.pfFilter) url.searchParams.set('filter', link.dataset.pfFilter);
      else url.searchParams.delete('filter');
      link.href = url.pathname + url.search + url.hash;
      if (link.dataset.pfFilter === (selected?.slug || '')) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    updateColumns(true);
  }
  function showFilters(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? '−' : '+';
  }
  function openTile(tile) {
    if (tile && !isEventOpen()) openEvent(tile, itemsBySlug.get(tile.dataset.slug), root);
  }
  function keydown(event) {
    const link = event.target.closest('.pf-link');
    if (link && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openTile(link.closest('.pf-tile')); }
  }
  function click(event) {
    const card = event.target.closest('.pf-tile .pf-link');
    if (card) { openTile(card.closest('.pf-tile')); return; }
    const link = event.target.closest('[data-pf-filter]');
    if (link && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      const next = data.filters.find(f => f.slug === link.dataset.pfFilter) || null;
      if (next !== selected) {
        selected = next;
        history.pushState(null, '', link.href);
        applyFilter();
      }
      showFilters(false);
    } else if (event.target.closest('.pf-when')) {
      openSheet();
    } else if (event.target.closest('.pf-none [data-when]')) {
      setWhen('all');
    } else if (event.target.closest('.pf-toggle')) {
      showFilters(toggle.getAttribute('aria-expanded') !== 'true');
    } else if (event.target.closest('.pf-pager button')) {
      visible += batchSize;
      updateColumns();
    }
  }
  const resize = () => { if (!isEventOpen()) updateColumns(); };
  const historyChange = () => {selected = getFilter(); applyFilter(); showFilters(false);};
  applyFilter();
  root.addEventListener('click', click);
  root.addEventListener('keydown', keydown);
  const startEvent = new URL(location.href).searchParams.get('event');
  if (startEvent) setTimeout(() => openTile(root.querySelector(`.pf-tile[data-slug="${CSS.escape(startEvent)}"]`)), 350);
  addEventListener('resize', resize);
  addEventListener('popstate', historyChange);
  return () => {
    root.removeEventListener('click', click);
    removeEventListener('resize', resize);
    removeEventListener('popstate', historyChange);
    videoObserver.disconnect();
  };
}
