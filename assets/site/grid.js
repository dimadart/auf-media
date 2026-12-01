import { openEvent, isEventOpen } from './detail.js';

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
  root.innerHTML = `<div class="pf-intro"><div class="pf-statement"><p><span>${escapeHtml(data.statement)}</span></p>${data.note ? `<p class="pf-note">${escapeHtml(data.note)}</p>` : ''}</div>
    ${data.filters.length ? `
    <nav class="pf-filters" aria-label="Фильтры афиши">
      <a class="pf-all" data-pf-filter="" href="?" >${data.all}</a>
      <button class="pf-toggle" type="button" aria-controls="portfolio-filters" aria-expanded="false">${escapeHtml(data.filterLabel || 'Фильтры')} <span aria-hidden="true">+</span></button>
      <ul id="portfolio-filters">${data.filters.map(f => `<li><a data-pf-filter="${f.slug}" href="?filter=${f.slug}">${f.icon ? `<img class="pf-ico" src="${escapeHtml(f.icon)}" alt="" width="22" height="22">` : ''}${escapeHtml(f.label)}</a></li>`).join('')}</ul>
    </nav>` : ''}</div><div class="pf-stage"><div class="pf-columns"></div>${data.projects.length ? '' : `<p class="pf-empty">${escapeHtml(data.empty || 'Пока пусто.')}</p>`}</div>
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
  function applyFilter() {
    items = selected ? selected.ids.map(slug => itemsBySlug.get(slug)).filter(Boolean) : data.projects;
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
