import { parseDate } from './date'
import { fmtDate } from './format'

export const FIELD_ALIASES = {
  date:     ['date', 'datum', 'fecha', 'дата', 'transaction date', 'trans date', 'value date', 'booking date', 'posted date'],
  datetime: ['datetime', 'date time', 'timestamp', 'date/time', 'transaction datetime', 'trans datetime'],
  time:     ['time', 'transaction time', 'trans time'],
  amount:   ['amount', 'amt', 'transaction amount'],
  payer:    ['payer', 'sender', 'paid by', 'paid from'],
  payee:    ['payee', 'receiver', 'recipient', 'merchant', 'vendor', 'beneficiary', 'paid to'],
}

function normalizeHeader(h) {
  return String(h).toLowerCase().replace(/[^a-z0-9]/g, ' ').trim()
}

function looksLikeDatetime(values) {
  const TIME_RE = /\d{1,2}:\d{2}/
  return values.slice(0, 5).some(v => v && TIME_RE.test(String(v)))
}

function looksLikeTimeOnly(values) {
  const TIME_ONLY_RE = /^\d{1,2}:\d{2}(:\d{2})?(\s*(AM|PM))?$/i
  return values.slice(0, 5).filter(Boolean).every(v => TIME_ONLY_RE.test(String(v).trim()))
}

// Returns { date, datetime, time, amount, payer, payee } — null means not found
export function detectMapping(headers, rawRows = []) {
  const norm = headers.map(h => ({ original: h, normalized: normalizeHeader(h) }))
  const result = { date: null, datetime: null, time: null, amount: null, payer: null, payee: null }

  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    const found = norm.find(h => aliases.includes(h.normalized))
    if (found) result[field] = found.original
  }

  // Inspect actual values to catch unlabelled datetime/time columns
  if (rawRows.length) {
    for (const { original } of norm) {
      const vals = rawRows.map(r => r[original])
      if (!result.datetime && looksLikeDatetime(vals) && original !== result.time) {
        // Prefer datetime alias match; promote date column if it contains time
        if (original === result.date) result.datetime = original
      }
      if (!result.time && looksLikeTimeOnly(vals)) result.time = original
    }
  }

  // If a datetime column was found, clear date to avoid double-mapping
  if (result.datetime && result.datetime === result.date) result.date = null

  return result
}

function hasTimeComponent(date) {
  return date.getHours() !== 0 || date.getMinutes() !== 0 || date.getSeconds() !== 0
}

export function normalizeRowMapped(obj, mapping) {
  const get = (key) => {
    if (!key) return ''
    if (obj[key] !== undefined) return String(obj[key]).trim()
    const lk = Object.keys(obj).find(k => k.toLowerCase() === key.toLowerCase())
    return lk ? String(obj[lk]).trim() : ''
  }

  const coalesce = (primary, fallback) => get(primary) || get(fallback) || ''

  // Priority: datetime column > date + time columns > date only
  let dateVal = get(mapping.datetime || '') || get(mapping.date || 'date')
  const timeVal = !mapping.datetime ? get(mapping.time || '') : ''

  const amtVal   = get(mapping.amount || 'amount')
  const payerVal = coalesce(mapping.payer, mapping.payer_fallback) || coalesce('payer', null)
  const payeeVal = coalesce(mapping.payee, mapping.payee_fallback) || coalesce('payee', null)

  // Merge separate time column into date string if date is time-only
  if (timeVal && dateVal && !/\d{1,2}:\d{2}/.test(dateVal)) {
    dateVal = `${dateVal} ${timeVal}`
  }

  const date = parseDate(dateVal)
  if (!date) return null
  const amount = parseFloat(String(amtVal).replace(/[^0-9.-]/g, ''))
  if (isNaN(amount)) return null

  const payer    = payerVal || 'Unknown'
  const payee    = payeeVal || 'Unknown'
  const _hasTime = hasTimeComponent(date)
  const dateKey  = _hasTime
    ? `${fmtDate(date)} ${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}:${String(date.getSeconds()).padStart(2,'0')}`
    : fmtDate(date)

  return {
    date,
    amount,
    payer,
    payee,
    _hasTime,
    _key: `${dateKey}|${amount}|${payer}|${payee}`,
  }
}

export function normalizeRow(obj) {
  return normalizeRowMapped(obj, { date: 'date', amount: 'amount', payer: 'payer', payee: 'payee' })
}
