import { mountIntro } from './intro.js'
import { mountGrid } from './grid.js'
import { mountFooter } from './footer.js'
import { get, longDate } from './config.js'

const statement = 'Что случилось в Нью-Йорке и почему это важно. Открытия и закрытия, новые места, люди и правила, которые меняют жизнь в городе, — коротко и по делу.'

async function load() {
  let rows = []
  try { rows = await get('news?select=id,title,lead,body,image,link,published_at&published=eq.true&order=published_at.desc.nullslast&limit=200') }
  catch (error) { console.warn('Новости не загрузились', error) }
  const projects = rows.map(n => ({
    slug: n.id,
    title: n.title,
    image: /^(https:\/\/|\/assets\/)/.test(n.image) ? n.image : '',
    color: '#000',
    tag: n.published_at ? longDate(n.published_at) : 'Новость',
    services: [],
    caption: n.lead,
    about: n.body,
    link: /^https?:\/\//.test(n.link) ? n.link : '',
    action: 'Источник',
    noSave: true,
    long: true,
  }))
  return {statement, all: 'Все новости', filters: [], projects, empty: 'Новостей пока нет. Первые появятся совсем скоро.'}
}

mountIntro(document.getElementById('intro'), 'news')
mountFooter(document.getElementById('footer'))
load().then(data => mountGrid(document.getElementById('projects'), data))
