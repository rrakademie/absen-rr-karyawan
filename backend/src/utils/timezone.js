const getZoneLabel = (timeZone) =>
  timeZone === 'Asia/Makassar' ? 'WITA' : 'WIB'

const getLocalDateString = (date = new Date(), timeZone = 'Asia/Jakarta') => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return `${map.year}-${map.month}-${map.day}`
}

const getLocalDayOfWeek = (date = new Date(), timeZone = 'Asia/Jakarta') => {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(date)

  const map = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }
  return map[weekday] || 1
}

const formatTimeByZone = (utcValue, timeZone = 'Asia/Jakarta') => {
  if (!utcValue) return null
  const dateObj = utcValue instanceof Date ? utcValue : new Date(utcValue)
  if (Number.isNaN(dateObj.getTime())) return null

  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(dateObj)
    .replace(/\./g, ':')
}

const toMysqlUtcDatetime = (date = new Date()) =>
  date.toISOString().slice(0, 19).replace('T', ' ')

module.exports = {
  getZoneLabel,
  getLocalDateString,
  getLocalDayOfWeek,
  formatTimeByZone,
  toMysqlUtcDatetime,
}

