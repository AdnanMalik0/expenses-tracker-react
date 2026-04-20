import { pad, fmtShort } from './format'

export function getSalaryPeriodKey(date) {
  const y = date.getFullYear(), m = date.getMonth(), d = date.getDate()
  if (d >= 25) {
    const em = m === 11 ? 0 : m + 1
    const ey = m === 11 ? y + 1 : y
    return `${y}-${pad(m + 1)}-25|${ey}-${pad(em + 1)}-24`
  } else {
    const sm = m === 0 ? 11 : m - 1
    const sy = m === 0 ? y - 1 : y
    return `${sy}-${pad(sm + 1)}-25|${y}-${pad(m + 1)}-24`
  }
}

export function getBinKey(date, bin) {
  const y = date.getFullYear(), m = date.getMonth()
  if (bin === 'salary')  return getSalaryPeriodKey(date)
  if (bin === 'month')   return `${y}-${pad(m + 1)}`
  if (bin === 'quarter') return `${y}-Q${Math.floor(m / 3) + 1}`
  return `${y}`
}

export function getBinLabel(key, bin) {
  if (bin === 'salary') {
    const [s, e] = key.split('|')
    return fmtShort(s) + ' → ' + fmtShort(e)
  }
  if (bin === 'month') {
    const [y, mo] = key.split('-')
    return new Date(y, mo - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
  }
  if (bin === 'quarter') {
    const [y, q] = key.split('-')
    return `${q} ${y}`
  }
  return key
}

export function getBinnedData(data, bin) {
  const bins = {}
  for (const r of data) {
    const k = getBinKey(r.date, bin)
    if (!bins[k]) bins[k] = { income: 0, spent: 0, txns: [], label: getBinLabel(k, bin) }
    if (r.amount > 0) bins[k].income += r.amount
    else bins[k].spent += r.amount
    bins[k].txns.push(r)
  }
  return bins
}
