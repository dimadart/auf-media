const sections = [['Афиша', '/'], ['Новости', '/news/'], ['Подслушано', '/podslushano/']]

export function mountFooter(root) {
  const parent = root.tagName === 'FOOTER' ? root : document.createElement('footer')
  if (parent !== root) root.replaceChildren(parent)
  parent.classList.add('woz-foot')
  parent.innerHTML = `
    <div class="woz-foot__columns">
      <p><strong>AUF NYC</strong><br>Куда пойти, что случилось<br>и что подслушали в Нью-Йорке.</p>
      <p><strong>Разделы</strong><br>${sections.map(([name, href]) => `<a href="${href}">${name}</a>`).join('<br>')}</p>
      <p><strong>Районы</strong><br>Манхэттен<br>Бруклин<br>Квинс</p>
    </div>
    <p class="woz-foot__mark" aria-hidden="true">AUF</p>
    <div class="woz-foot__legal">
      <span>© AUF MEDIA · 18+</span>
    </div>`
}
