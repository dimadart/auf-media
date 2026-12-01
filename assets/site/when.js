// «Когда»: пресеты и конкретный день. Даты — строки YYYY-MM-DD по Нью-Йорку.
const WEEK = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
const WEEK_LONG = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const MON = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const at = iso => new Date(iso + 'T12:00:00Z')
export const addDays = (iso, n) => { const d = at(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
export const today = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date())

export const PRESETS = [['all', 'Все даты'], ['today', 'Сегодня'], ['tomorrow', 'Завтра'], ['week', 'На этой неделе'], ['weekend', 'На выходных'], ['next', 'На следующей неделе']]

export function range(key) {
  const t = today(), dow = at(t).getUTCDay(), toSun = (7 - dow) % 7
  if (key === 'today') return [t, t]
  if (key === 'tomorrow') return [addDays(t, 1), addDays(t, 1)]
  if (key === 'week') return [t, addDays(t, toSun)]
  if (key === 'weekend') return dow === 0 ? [t, t] : [dow === 6 ? t : addDays(t, 6 - dow), addDays(t, toSun)]
  if (key === 'next') return [addDays(t, toSun + 1), addDays(t, toSun + 7)]
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) return [key, key]
  const m = /^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/.exec(key || '')
  if (m) return m[1] <= m[2] ? [m[1], m[2]] : [m[2], m[1]]
  return null
}
export function label(key) {
  const p = PRESETS.find(([k]) => k === key)
  if (p) return p[1]
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) { const d = at(key); return `${WEEK_LONG[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` }
  const r = range(key)
  if (r) return span(r[0], r[1])
  return 'Все даты'
}
export function matches(item, key) {
  const r = range(key)
  if (!r) return true
  const start = item.date || item.end_date, end = item.end_date || item.date
  if (!start) return false
  return start <= r[1] && end >= r[0]
}
export function days(count = 28) {
  const t = today()
  return Array.from({length: count}, (_, i) => {
    const iso = addDays(t, i), d = at(iso)
    return {iso, wd: i === 0 ? 'сег' : WEEK[d.getUTCDay()], day: d.getUTCDate(), mon: MON[d.getUTCMonth()], first: d.getUTCDate() === 1 || i === 0, weekend: d.getUTCDay() === 0 || d.getUTCDay() === 6}
  })
}

// «3 – 6 декабря», «30 ноября – 2 декабря»
export function span(a, b) {
  if (a === b) return label(a)
  const x = at(a), y = at(b)
  return x.getUTCMonth() === y.getUTCMonth()
    ? `${x.getUTCDate()} – ${y.getUTCDate()} ${MONTHS[y.getUTCMonth()]}`
    : `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} – ${y.getUTCDate()} ${MONTHS[y.getUTCMonth()]}`
}
