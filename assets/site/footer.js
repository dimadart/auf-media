// Подвал: только чёрный волк.
export function mountFooter(root) {
  const parent = root.tagName === 'FOOTER' ? root : document.createElement('footer')
  if (parent !== root) root.replaceChildren(parent)
  parent.className = 'auf-foot'
  parent.innerHTML = '<a href="/" aria-label="AUF NYC — на главную"><img src="/assets/site/wolf.svg" alt="AUF NYC" width="96" height="81"></a>'
}
