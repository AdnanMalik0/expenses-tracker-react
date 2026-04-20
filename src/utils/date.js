import * as XLSX from 'xlsx'

export function parseDate(val) {
  if (!val && val !== 0) return null
  if (val instanceof Date) return isNaN(val) ? null : val
  if (typeof val === 'number') {
    const parseCode =
      (XLSX.SSF && XLSX.SSF.parse_date_code) ||
      (XLSX.SSF && XLSX.SSF._parse_date_code) ||
      ((v) => {
        const epoch = new Date(1899, 11, 30)
        epoch.setDate(epoch.getDate() + Math.floor(v))
        return { y: epoch.getFullYear(), m: epoch.getMonth() + 1, d: epoch.getDate() }
      })
    const d = parseCode(val)
    return d ? new Date(d.y, d.m - 1, d.d) : null
  }
  const s = String(val).trim()
  // Optional time suffix: " HH:MM" or " HH:MM:SS" or "THH:MM:SS"
  const TIME = /[\sT](\d{1,2}):(\d{2})(?::(\d{2}))?/
  let m = s.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})/)
  if (m) {
    const t = s.match(TIME)
    return new Date(+m[1], +m[2] - 1, +m[3], t ? +t[1] : 0, t ? +t[2] : 0, t ? +(t[3] || 0) : 0)
  }
  m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})/)
  if (m) {
    const t = s.match(TIME)
    return new Date(+m[3], +m[2] - 1, +m[1], t ? +t[1] : 0, t ? +t[2] : 0, t ? +(t[3] || 0) : 0)
  }
  const d = new Date(s)
  return isNaN(d) ? null : d
}

export function smartSplit(line) {
  const r = []
  let cur = ''
  let inQ = false
  for (const c of line) {
    if (c === '"') { inQ = !inQ; continue }
    if (c === ',' && !inQ) { r.push(cur); cur = ''; continue }
    cur += c
  }
  r.push(cur)
  return r
}
