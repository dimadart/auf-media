import { mountIntro } from './intro.js'
import { mountGrid } from './grid.js'
import { mountFooter } from './footer.js'
import { rpc, get, shortDate, dayMonth, todayNY } from './config.js'

const ICONS = ['dance', 'listen', 'laugh', 'look', 'eat', 'learn', 'move', 'kids', 'away']
const statement = 'Следим за всем, что происходит в Нью-Йорке, чтобы ты ничего не пропустил. Вечеринки, концерты, выставки, ужины и поездки за город — только то, куда не стыдно позвать друзей.'

function when(e) {
  if (e.end_date && (!e.date || e.date <= todayNY())) return `До ${dayMonth(e.end_date)}`
  if (e.date && e.end_date) return `${dayMonth(e.date)} – ${dayMonth(e.end_date)}`
  if (e.date) return shortDate(e.date) + (e.time ? ` · ${e.time}` : '')
  return e.time || ''
}

async function load() {
  let rubrics = [], events = []
  try {
    [rubrics, events] = await Promise.all([get('afisha_rubrics?select=id,label,sort&order=sort,label'), rpc('afisha_events')])
  } catch (error) { console.warn('Афиша не загрузилась', error) }
  const label = Object.fromEntries(rubrics.map(r => [r.id, r.label]))
  const projects = events.filter(e => e && e.title).map(e => ({
    slug: e.id,
    title: e.title,
    image: /^(https:\/\/|\/assets\/)/.test(e.image) ? e.image : '',
    color: '#000',
    tags: String(e.rubric || '').split(',').map(id => label[id.trim()]).filter(Boolean),
    tag: String(e.rubric || '').split(',').map(id => label[id.trim()]).filter(Boolean)[0] || '',
    rubrics: String(e.rubric || '').split(',').map(id => id.trim()).filter(Boolean),
    hover: /^(https:\/\/|\/assets\/)/.test(e.image_hover || '') ? e.image_hover
      : /^\/assets\/afisha\/aufnyc-[\w-]+(?<!-2)\.jpg$/.test(e.image || '') ? e.image.replace(/\.jpg$/, '-2.jpg') : '',
    services: [when(e), [e.venue, e.area].filter(Boolean).join(', '), e.price].filter(Boolean),
    caption: e.lead,
    about: e.about,
    link: /^https?:\/\//.test(e.url) ? e.url : '',
    date: e.date,
    end_date: e.end_date,
    action: e.action,
  }))
  return {
    statement,
    all: 'Всё сразу',
    filterLabel: 'Выбери формат',
    dates: true,
    defaultWhen: 'week',
    filters: rubrics.map(r => ({label: r.label, slug: r.id, icon: ICONS.includes(r.id) ? `/assets/site/icons/${r.id}.svg` : '', ids: projects.filter(p => p.rubrics.includes(r.id)).map(p => p.slug)})),
    projects,
    empty: 'Афиша обновляется. Загляни чуть позже — а пока почитай новости.',
  }
}

mountIntro(document.getElementById('intro'), 'afisha')
mountFooter(document.getElementById('footer'))
load().then(data => mountGrid(document.getElementById('projects'), data))
