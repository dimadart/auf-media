// Раскрытие карточки на месте: остальные карточки разлетаются, выбранная
// перелетает в центр, под ней появляется описание. Закрытие возвращает всё обратно.
const ease = 'cubic-bezier(.7,0,.2,1)'
const goingKey = 'auf-nyc-going'
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
let current = null

// Один главный глагол на событие: ведёт на сайт организатора.
function actionLabel(item) {
  if (item.action) return item.action
  const price = String(item.services[2] || '').toLowerCase()
  const tags = item.tags || [item.tag]
  if (price.includes('запис') || tags.includes('Подвигаться') || tags.includes('С детьми')) return 'Записаться'
  if (price.startsWith('бесплатно')) return 'На сайт события'
  if (tags.includes('Поесть') || tags.includes('Уехать')) return 'Забронировать'
  return 'Купить билет'
}

function readGoing() { try { return new Set(JSON.parse(localStorage.getItem(goingKey) || '[]')) } catch { return new Set() } }
function saveGoing(set) { try { localStorage.setItem(goingKey, JSON.stringify([...set])) } catch {} }
function setEventParam(slug) {
  const url = new URL(location.href)
  if (slug) url.searchParams.set('event', slug); else url.searchParams.delete('event')
  history.replaceState(history.state, '', url.pathname + url.search + url.hash)
}

export function isEventOpen() { return Boolean(current) }

export function openEvent(tile, item, root) {
  if (current || !tile || !item) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const time = ms => reduce ? Math.min(ms, 200) : ms
  const picture = tile.querySelector('.pf-picture')
  const cover = tile.querySelector('.pf-cover')
  const src = cover ? (cover.currentSrc || cover.src) : ''
  const photos = src ? [src, ...[item.hover, ...(item.gallery || [])].filter(p => p && p !== src)] : []
  const from = picture.getBoundingClientRect()
  const center = {x: from.left + from.width / 2, y: from.top + from.height / 2}
  const far = Math.max(innerWidth, innerHeight) * 1.15
  const animations = []

  // Остальные карточки разъезжаются от выбранной.
  for (const other of root.querySelectorAll('.pf-tile')) {
    if (other === tile) continue
    const r = other.getBoundingClientRect()
    const onScreen = r.bottom > -40 && r.top < innerHeight + 40
    if (!onScreen || reduce) {
      animations.push(other.animate([{opacity: 1}, {opacity: 0}], {duration: time(300), fill: 'forwards'}))
      continue
    }
    let dx = r.left + r.width / 2 - center.x
    let dy = r.top + r.height / 2 - center.y
    const length = Math.hypot(dx, dy) || 1
    dx /= length; dy /= length
    animations.push(other.animate([
      {transform: 'none', opacity: 1},
      {transform: `translate(${dx * far}px, ${dy * far}px) rotate(${dx * 8}deg)`, opacity: 0},
    ], {duration: 720, delay: Math.min(length / 10, 90), easing: ease, fill: 'forwards'}))
  }
  for (const part of root.querySelectorAll('.pf-intro, .pf-pager')) {
    animations.push(part.animate([{transform: 'none', opacity: 1}, {transform: 'translateY(-40px)', opacity: 0}],
      {duration: time(500), easing: ease, fill: 'forwards'}))
  }
  const label = tile.querySelector('.pf-label')
  animations.push(label.animate([{opacity: 1}, {opacity: 0}], {duration: time(200), fill: 'forwards'}))
  picture.style.visibility = 'hidden'

  const going = readGoing()
  const overlay = document.createElement('div')
  overlay.className = 'ev'
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-labelledby', 'ev-title')
  overlay.innerHTML = `<article class="ev-card">
      <div class="ev-top">
        <button type="button" class="ev-share">Поделиться</button>
        <button class="ev-close" type="button">Закрыть <span aria-hidden="true">×</span></button>
      </div>
      <figure class="ev-picture">${src ? photos.map((p, i) => `<img src="${esc(p)}" alt=""${i ? ' class="ev-off"' : ''}>`).join('') : `<span class="pf-blank">${esc(item.tag || 'AUF')}</span>`}${photos.length > 1 ? `<div class="ev-bars" aria-hidden="true">${photos.map((p, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div><button type="button" class="ev-prev" aria-label="Предыдущее фото"></button><button type="button" class="ev-next" aria-label="Следующее фото"></button>` : ''}</figure>
      <div class="ev-info">
        ${(item.tags || [item.tag]).filter(Boolean).length ? `<ul class="ev-tags">${(item.tags || [item.tag]).filter(Boolean).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        <h2 id="ev-title">${esc(item.title)}</h2>
        <ul class="ev-meta">${item.services.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <p class="ev-lead">${esc(item.caption)}</p>
        ${item.about ? String(item.about).split(/\n\s*\n/).map(p => `<p class="ev-about">${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('') : ''}
        <div class="ev-actions">
          ${item.link || !item.noSave ? (item.link
            ? `<a class="ev-buy" href="${esc(item.link)}" target="_blank" rel="noopener noreferrer">${actionLabel(item)} <span aria-hidden="true">↗</span></a>`
            : `<button type="button" class="ev-buy" aria-disabled="true">${actionLabel(item)} <span aria-hidden="true">↗</span></button>`) : ''}
          ${item.noSave ? '' : `<button type="button" class="ev-go" aria-pressed="${going.has(item.slug)}">${going.has(item.slug) ? 'Сохранено ✓' : 'Сохранить'}</button>`}
        </div>
        <p class="ev-status" role="status"></p>
      </div>
    </article>`
  document.body.append(overlay)
  const hidden = [document.getElementById('projects'), document.getElementById('footer')]
  hidden.forEach(node => { if (node) node.inert = true })
  document.documentElement.classList.add('ev-open')
  setEventParam(item.slug)

  const card = overlay.querySelector('.ev-card')
  const figure = overlay.querySelector('.ev-picture')
  // Листалка фото: тонкие полоски внизу, нажатие слева/справа, свайп, стрелки.
  let index = 0
  const shots = [...figure.querySelectorAll('img')]
  const bars = [...figure.querySelectorAll('.ev-bars i')]
  function show(n) {
    if (shots.length < 2) return
    index = (n + shots.length) % shots.length
    shots.forEach((img, i) => img.classList.toggle('ev-off', i !== index))
    bars.forEach((bar, i) => bar.classList.toggle('on', i === index))
  }
  let touchX = null
  figure.addEventListener('pointerdown', event => { touchX = event.clientX })
  figure.addEventListener('pointerup', event => {
    if (touchX === null) return
    const dx = event.clientX - touchX
    touchX = null
    if (Math.abs(dx) > 40) { swiped = true; show(index + (dx < 0 ? 1 : -1)); setTimeout(() => { swiped = false }, 0) }
  })
  let swiped = false
  const info = overlay.querySelector('.ev-info')
  const top = overlay.querySelector('.ev-top')
  const closeButton = overlay.querySelector('.ev-close')

  // Всё в один экран: текст по ширине картинки, высота картинки — сколько осталось.
  function layout() {
    const phone = innerWidth < 640
    const padTop = phone ? 74 : 84
    const padBottom = phone ? 16 : 28
    overlay.style.paddingTop = padTop + 'px'
    overlay.style.paddingBottom = padBottom + 'px'
    const available = innerHeight - padTop - padBottom
    // Пропорции картинки как в сетке (4:5), только чуть меньше; текст ниже прокручивается.
    const top = card.querySelector('.ev-top').offsetHeight || 30
    const width = Math.round(Math.min(phone ? innerWidth - 32 : 440, innerWidth - 32, Math.max(260, (available - top) * .8)))
    card.style.width = width + 'px'
    figure.style.height = Math.round(width * 1.25) + 'px'
  }
  layout()
  addEventListener('resize', layout)

  // Картинка перелетает из карточки на своё место: летит копия, меняя размер и пропорции.
  const box = rect => ({left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px'})
  function fly(a, b, duration) {
    const flyer = document.createElement(src ? 'img' : 'span')
    flyer.className = src ? 'ev-flyer' : 'ev-flyer pf-blank'
    if (src) { flyer.alt = ''; flyer.src = src } else flyer.textContent = item.tag || 'AUF'
    document.body.append(flyer)
    const animation = flyer.animate([box(a), box(b)], {duration, easing: ease, fill: 'forwards'})
    return {flyer, animation}
  }
  figure.style.visibility = 'hidden'
  const opening = fly(from, figure.getBoundingClientRect(), time(760))
  opening.animation.finished.then(() => { figure.style.visibility = ''; opening.flyer.remove() }, () => opening.flyer.remove())
  info.animate([{opacity: 0, transform: 'translateY(24px)'}, {opacity: 1, transform: 'none'}],
    {duration: time(520), delay: time(380), easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards'})
  top.animate([{opacity: 0}, {opacity: 1}], {duration: time(300), delay: time(420), fill: 'backwards'})
  closeButton.focus({preventScroll: true})

  let closing = false
  function close() {
    if (closing) return
    closing = true
    document.removeEventListener('keydown', keydown)
    removeEventListener('resize', layout)
    opening.flyer.remove()
    info.animate([{opacity: 1}, {opacity: 0}], {duration: time(180), fill: 'forwards'})
    top.animate([{opacity: 1}, {opacity: 0}], {duration: time(150), fill: 'forwards'})
    if (index) show(0)
    const returning = fly(figure.getBoundingClientRect(), picture.getBoundingClientRect(), time(680))
    figure.style.visibility = 'hidden'
    const back = returning.animation
    // Обратный путь: быстрый старт и мягкая посадка, все карточки одновременно с картинкой.
    const returns = animations.map(animation => {
      const frames = animation.effect.getKeyframes().map(({offset, computedOffset, easing, composite, ...rest}) => rest).reverse()
      const style = getComputedStyle(animation.effect.target)
      const start = {...frames[0], transform: style.transform, opacity: style.opacity}
      animation.cancel()
      return animation.effect.target.animate([start, frames[frames.length - 1]],
        {duration: time(620), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'})
    })
    const done = () => {
      picture.style.visibility = ''
      returning.flyer.remove()
      for (const animation of returns) animation.cancel()
      overlay.remove()
      hidden.forEach(node => { if (node) node.inert = false })
      document.documentElement.classList.remove('ev-open')
      setEventParam(null)
      current = null
      tile.querySelector('.pf-link, a')?.focus({preventScroll: true})
    }
    Promise.all([back.finished, ...returns.map(a => a.finished)]).then(done, done)
  }
  function keydown(event) {
    if (event.key === 'Escape') close()
    if (event.key === 'ArrowRight') show(index + 1)
    if (event.key === 'ArrowLeft') show(index - 1)
  }
  document.addEventListener('keydown', keydown)
  overlay.addEventListener('click', event => {
    if (event.target === overlay || event.target.closest('.ev-close')) return close()
    const status = overlay.querySelector('.ev-status')
    if (event.target.closest('.ev-go')) {
      const button = event.target.closest('.ev-go')
      const set = readGoing()
      if (set.has(item.slug)) set.delete(item.slug); else set.add(item.slug)
      saveGoing(set)
      const on = set.has(item.slug)
      button.setAttribute('aria-pressed', String(on))
      button.textContent = on ? 'Сохранено ✓' : 'Сохранить'
      status.textContent = on ? 'Сохранили. Найдёшь в этом браузере.' : ''
    }
    if (swiped && event.target.closest('.ev-prev, .ev-next')) return
    if (event.target.closest('.ev-prev')) return show(index - 1)
    if (event.target.closest('.ev-next')) return show(index + 1)
    if (event.target.closest('.ev-share')) {
      const url = location.href
      if (navigator.share) navigator.share({title: item.title, url}).catch(() => {})
      else navigator.clipboard?.writeText(url).then(() => { status.textContent = 'Ссылка скопирована.' },
        () => { status.textContent = url })
    }
  })
  current = {close}
}
