export function fmt(n, symbol = '£') {
  if (n === undefined || n === null || isNaN(n)) return '—'
  const abs = Math.abs(n)
  const f = abs.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return (n < 0 ? '-' : '') + symbol + f
}

export function fmtDate(d) {
  if (!d) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fmtDatetime(d) {
  if (!d) return ''
  const base = fmtDate(d)
  const h = d.getHours(), m = d.getMinutes(), s = d.getSeconds()
  if (!h && !m && !s) return base
  return `${base} ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}${s ? ':' + String(s).padStart(2,'0') : ''}`
}

export function fmtShort(str) {
  const d = typeof str === 'string' ? new Date(str + 'T00:00:00') : str
  if (!d || isNaN(d)) return str
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
}

export function pad(n) {
  return String(n).padStart(2, '0')
}

export function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
