// Публичный ключ Supabase (publishable): им можно читать только то, что открыто правилами базы.
export const API = 'https://osglfybsbugwmhadlpvm.supabase.co'
export const KEY = 'sb_publishable_L_cFIJO80f2XDw8Vr70Xeg_JokEtun8'

export async function rpc(name, args = {}) {
  const r = await fetch(`${API}/rest/v1/rpc/${name}`, {method: 'POST', headers: {apikey: KEY, 'Content-Type': 'application/json'}, body: JSON.stringify(args)})
  if (!r.ok) throw new Error(`${name}: ${r.status}`)
  return r.json()
}
export async function get(path) {
  const r = await fetch(`${API}/rest/v1/${path}`, {headers: {apikey: KEY}})
  if (!r.ok) throw new Error(`${path}: ${r.status}`)
  return r.json()
}

const WEEK = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const MONTHS_LONG = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const day = iso => new Date(iso + 'T12:00:00')
export const shortDate = iso => { const d = day(iso); return `${WEEK[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const dayMonth = iso => { const d = day(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
export function longDate(stamp) {
  const d = new Date(stamp)
  const ny = new Date(d.toLocaleString('en-US', {timeZone: 'America/New_York'}))
  return `${ny.getDate()} ${MONTHS_LONG[ny.getMonth()]}`
}
export function todayNY() {
  const p = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date())
  return p
}
