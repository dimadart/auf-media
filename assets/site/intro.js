// На сайте один раздел — афиша, поэтому меню нет и лого стоит по центру.
// Появится новый раздел — добавь его сюда: ['key', 'Название', '/путь/'].
const LINKS = []
export function mountIntro(root, page = 'afisha') {
  const home = '/'
  const links = LINKS.map(([key, title, url]) =>
    `<li><a href="${url}"${key === page ? ' aria-current="page"' : ''}>${title}</a></li>`).join('')
  const openName = 'Открыть меню'
  const closeName = 'Закрыть меню'
  const menuName = 'Главное меню'
  const languages = ''

  if (!LINKS.length) return mountLogo(root, home)
  root.innerHTML = `<header class="wz-header"><div class="wz-head-row">
    <a class="wz-brand" href="${home}" aria-label="AUF NYC — на главную"><img class="wz-wolf" src="/assets/site/wolf.svg" alt="" width="851" height="715"><span class="wz-word">AUF <i>NYC</i></span></a>
    <nav class="wz-wide-nav" aria-label="${menuName}"><ul>${links}</ul></nav>
    <button class="wz-menu-toggle" type="button" aria-label="${openName}" aria-controls="wz-mobile-nav" aria-expanded="false"><span aria-hidden="true"></span></button>
  </div></header>
  <nav id="wz-mobile-nav" aria-label="${menuName}" inert><ul>${links}${languages}</ul></nav>
  <div class="wz-loading-line" aria-hidden="true"></div>`
  const header = root.querySelector('.wz-header')
  const nav = root.querySelector('#wz-mobile-nav')
  const button = root.querySelector('.wz-menu-toggle')
  const progress = root.querySelector('.wz-loading-line')
  const desktop = window.matchMedia('(min-width: 1024px)')
  let open = false
  let previousY = Math.max(0, window.scrollY)
  let tid = 0

  function toggle(next) {
    open = next
    nav.inert = !next
    nav.classList.toggle('is-open', next)
    header.classList.remove('is-hidden')
    button.setAttribute('aria-expanded', String(next))
    button.setAttribute('aria-label', next ? closeName : openName)
    document.documentElement.classList.toggle('wz-menu-open', next)
  }

  const toggleClick = () => toggle(!open)
  const navClick = event => { if (event.target.closest('a')) toggle(false) }
  function keyboard(event) {
    if (!open) return
    if (event.key === 'Escape') { toggle(false); button.focus(); return }
    if (event.key !== 'Tab') return
    const last = nav.querySelector('li:last-child a')
    if (event.shiftKey && document.activeElement === button) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); button.focus() }
  }
  const onBreakpoint = () => { if (desktop.matches && open) toggle(false) }
  function scroll() {
    if (tid) return
    tid = requestAnimationFrame(() => {
      tid = 0
      const y = Math.max(0, window.scrollY)
      if (y !== previousY) {
        header.classList.toggle('is-hidden', !open && y > 100 && y > previousY)
        header.classList.toggle('has-rule', y > 100)
        previousY = y
      }
    })
  }
  const revealFocus = () => header.classList.remove('is-hidden')
  button.addEventListener('click', toggleClick)
  header.addEventListener('focusin', revealFocus)
  nav.addEventListener('click', navClick)
  document.addEventListener('keydown', keyboard)
  desktop.addEventListener('change', onBreakpoint)
  window.addEventListener('scroll', scroll, {passive:true})

  const showProgress = window.setTimeout(() => progress.classList.add('is-loading'), 200)
  const finish = () => {
    clearTimeout(showProgress)
    if (progress.classList.contains('is-loading')) progress.classList.add('is-complete')
    else progress.remove()
  }
  progress.addEventListener('transitionend', event => {
    if (event.propertyName === 'opacity' && progress.classList.contains('is-complete')) progress.remove()
  })
  if (document.readyState === 'complete') finish()
  else window.addEventListener('load', finish, {once:true})
  return () => {
    toggle(false)
    cancelAnimationFrame(tid)
    clearTimeout(showProgress)
    window.removeEventListener('load', finish)
    button.removeEventListener('click', toggleClick)
    header.removeEventListener('focusin', revealFocus)
    nav.removeEventListener('click', navClick)
    document.removeEventListener('keydown', keyboard)
    desktop.removeEventListener('change', onBreakpoint)
    window.removeEventListener('scroll', scroll)
  }
}

// Шапка без меню: только лого по центру, прячется при прокрутке вниз.
function mountLogo(root, home) {
  root.innerHTML = `<header class="wz-header wz-header--logo"><div class="wz-head-row">
    <a class="wz-brand" href="${home}" aria-label="AUF NYC — на главную"><img class="wz-wolf" src="/assets/site/wolf.svg" alt="" width="851" height="715"><span class="wz-word">AUF <i>NYC</i></span></a>
  </div></header>`
  const header = root.querySelector('.wz-header')
  let previousY = Math.max(0, window.scrollY)
  let tid = 0
  function scroll() {
    if (tid) return
    tid = requestAnimationFrame(() => {
      tid = 0
      const y = Math.max(0, window.scrollY)
      if (y !== previousY) {
        header.classList.toggle('is-hidden', y > 100 && y > previousY)
        header.classList.toggle('has-rule', y > 100)
        previousY = y
      }
    })
  }
  const reveal = () => header.classList.remove('is-hidden')
  header.addEventListener('focusin', reveal)
  window.addEventListener('scroll', scroll, {passive:true})
  return () => {
    cancelAnimationFrame(tid)
    header.removeEventListener('focusin', reveal)
    window.removeEventListener('scroll', scroll)
  }
}
