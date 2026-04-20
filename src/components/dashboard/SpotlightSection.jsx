import { useState, useMemo } from 'react'
import { Bar, Line } from 'react-chartjs-2'
import '../../utils/chartSetup'
import { COLORS, CHART_DEFAULTS } from '../../utils/chartSetup'
import { fmt, fmtDate } from '../../utils/format'
import { useDashboard } from './DashboardContext'
import './SpotlightSection.css'

const DAY = 86400000

/* ── Daily flow line chart ──────────────────────────────────────── */
function DailyFlowChart({ dailyLabels, dailyNet, dailyIncome, dailySpent, dayMap, sym }) {
  const data = useMemo(() => ({
    labels: dailyLabels,
    datasets: [
      {
        label: 'Net (day)',
        data: dailyNet,
        borderColor: '#8892a4',
        backgroundColor: 'transparent',
        segment: {
          borderColor: ctx => {
            const p0 = ctx.p0.parsed.y, p1 = ctx.p1.parsed.y
            if (p0 >= 0 && p1 >= 0) return '#34d399'
            if (p0 < 0  && p1 < 0)  return '#f87171'
            return '#fbbf24'
          },
        },
        pointBackgroundColor: dailyNet.map(v => v > 0 ? '#34d399' : v < 0 ? '#f87171' : '#8892a4'),
        pointBorderColor: '#1a1d27',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 8,
        borderWidth: 2.5,
        tension: 0.3,
        fill: false,
        order: 1,
      },
      {
        label: 'Income',
        data: dailyIncome,
        borderColor: 'rgba(52,211,153,0.45)',
        backgroundColor: 'transparent',
        pointBackgroundColor: 'rgba(52,211,153,0.7)',
        pointBorderColor: '#1a1d27',
        pointBorderWidth: 1,
        pointRadius: 3,
        pointHoverRadius: 6,
        borderWidth: 1.5,
        borderDash: [4, 3],
        tension: 0.3,
        fill: false,
      },
      {
        label: 'Spent',
        data: dailySpent,
        borderColor: 'rgba(248,113,113,0.45)',
        backgroundColor: 'transparent',
        pointBackgroundColor: 'rgba(248,113,113,0.7)',
        pointBorderColor: '#1a1d27',
        pointBorderWidth: 1,
        pointRadius: 3,
        pointHoverRadius: 6,
        borderWidth: 1.5,
        borderDash: [4, 3],
        tension: 0.3,
        fill: false,
      },
    ],
  }), [dailyLabels, dailyNet, dailyIncome, dailySpent])

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { labels: { color: '#8892a4', boxRadius: 4, padding: 12, font: { size: 10 } } },
      tooltip: {
        ...CHART_DEFAULTS.plugins.tooltip,
        callbacks: {
          title: items => {
            const d = new Date(items[0].label + 'T00:00:00')
            return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
          },
          label: item => {
            const ds = item.dataset.label, v = item.parsed.y
            if (ds === 'Net (day)') return ` Net: ${v >= 0 ? '+' : ''}${fmt(v, sym)} ${v > 0 ? '💚' : v < 0 ? '🔴' : '–'}`
            if (ds === 'Income')   return ` Income: +${fmt(v, sym)}`
            if (ds === 'Spent')    return ` Spent: ${fmt(v, sym)}`
            return ''
          },
          afterBody: items => {
            const dk = items[0].label, d = dayMap[dk]
            if (!d || !d.txns.length) return []
            const lines = ['', ' Transactions:']
            d.txns.slice(0, 5).forEach(r => {
              const sign = r.amount >= 0 ? '+' : ''
              lines.push(` ${sign}${fmt(r.amount, sym)} ${r.amount < 0 ? r.payee : r.payer}`)
            })
            if (d.txns.length > 5) lines.push(` … and ${d.txns.length - 5} more`)
            return lines
          },
        },
      },
    },
    scales: {
      x: {
        ticks: {
          color: '#8892a4',
          maxRotation: 45,
          font: { size: 10 },
          maxTicksLimit: 16,
          callback: (val, idx) => {
            const lbl = dailyLabels[idx]
            if (!lbl) return ''
            const d = new Date(lbl + 'T00:00:00')
            return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
          },
        },
        grid: { color: '#2e3250' },
      },
      y: {
        ticks: { color: '#8892a4', callback: v => fmt(v, sym), font: { size: 10 } },
        grid: { color: '#2e3250' },
        grace: '10%',
      },
    },
  }), [dailyLabels, dayMap, sym])

  return <Line data={data} options={options} />
}

/* ── Top expenses horizontal bar chart ─────────────────────────── */
function TopExpensesChart({ bLabels, bValues, sym, onBarClick }) {
  const data = useMemo(() => ({
    labels: bLabels,
    datasets: [{
      label: 'Spent',
      data: bValues,
      backgroundColor: COLORS.slice(0, bLabels.length),
      borderRadius: 5,
      borderWidth: 0,
    }],
  }), [bLabels, bValues])

  const options = useMemo(() => ({
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    onClick: (e, elements) => {
      if (!elements.length || !onBarClick) return
      onBarClick(bLabels[elements[0].index], e.native)
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...CHART_DEFAULTS.plugins.tooltip,
        callbacks: { label: c => ` ${fmt(c.parsed.x, sym)}` },
      },
    },
    scales: {
      x: { ticks: { color: '#8892a4', callback: v => fmt(v, sym) }, grid: { color: '#2e3250' } },
      y: { ticks: { color: '#8892a4' }, grid: { color: '#2e3250' } },
    },
  }), [bLabels, sym, onBarClick])

  return <Bar data={data} options={options} />
}

/* ── Main SpotlightSection component ───────────────────────────── */
export default function SpotlightSection({ onBarClick }) {
  const { allData, excludedKeys, toggleExclusion, currency } = useDashboard()
  const sym = currency.symbol

  // Sorted calendar months from allData (newest first)
  const months = useMemo(() => {
    const seen = new Set()
    for (const r of allData) {
      const y = r.date.getFullYear()
      const m = String(r.date.getMonth() + 1).padStart(2, '0')
      seen.add(`${y}-${m}`)
    }
    return [...seen].sort().reverse()
  }, [allData])

  const [monthIndex,  setMonthIndex]  = useState(null)
  const [windowStart, setWindowStart] = useState(null)
  const [windowEnd,   setWindowEnd]   = useState(null)
  const [dateFilter,  setDateFilter]  = useState('')

  // Derive which month index best matches current window (for nav arrows in custom mode)
  const effectiveMonthIndex = useMemo(() => {
    if (monthIndex !== null) return monthIndex
    if (!windowStart) return null
    const key = `${windowStart.getFullYear()}-${String(windowStart.getMonth() + 1).padStart(2, '0')}`
    const idx = months.indexOf(key)
    return idx >= 0 ? idx : null
  }, [monthIndex, windowStart, months])

  const goToMonth = (idx) => {
    if (!months.length) return
    const clamped = Math.max(0, Math.min(months.length - 1, idx))
    const [y, m] = months[clamped].split('-').map(Number)
    const start = new Date(y, m - 1, 1); start.setHours(0, 0, 0, 0)
    const end   = new Date(y, m, 0);     end.setHours(23, 59, 59, 999)
    setWindowStart(start)
    setWindowEnd(end)
    setMonthIndex(clamped)
    setDateFilter('')
  }

  const CUSTOM_WINDOW_DAYS = 31

  // Pan both handles together, preserving exactly 31 days in custom mode
  const pan = (days) => {
    if (!windowStart || !windowEnd) return
    let start = windowStart
    let end   = windowEnd
    // First custom touch from a month: snap to 31 days before panning
    if (monthIndex !== null) {
      end = new Date(start.getTime() + (CUSTOM_WINDOW_DAYS - 1) * DAY)
      end.setHours(23, 59, 59, 999)
    }
    const newStart = new Date(start.getTime() + days * DAY); newStart.setHours(0, 0, 0, 0)
    const newEnd   = new Date(end.getTime()   + days * DAY); newEnd.setHours(23, 59, 59, 999)
    setWindowStart(newStart)
    setWindowEnd(newEnd)
    setMonthIndex(null)
    setDateFilter('')
  }

  // Period data (exclusion-filtered) for KPIs + charts
  const periodData = useMemo(() => {
    if (!windowStart || !windowEnd) return []
    return allData.filter(r => r.date >= windowStart && r.date <= windowEnd && !excludedKeys.has(r._key))
  }, [allData, excludedKeys, windowStart, windowEnd])

  // All period txns including excluded (for list + badge)
  const allPeriodTxns = useMemo(() => {
    if (!windowStart || !windowEnd) return []
    return allData.filter(r => r.date >= windowStart && r.date <= windowEnd)
  }, [allData, windowStart, windowEnd])

  // KPIs
  const income = useMemo(() => periodData.filter(r => r.amount > 0).reduce((s, r) => s + r.amount, 0), [periodData])
  const spent  = useMemo(() => periodData.filter(r => r.amount < 0).reduce((s, r) => s + r.amount, 0), [periodData])
  const net    = income + spent

  // Daily flow data
  const dailyData = useMemo(() => {
    if (!windowStart || !windowEnd) return { dailyLabels: [], dailyNet: [], dailyIncome: [], dailySpent: [], dayMap: {} }

    const dayMap = {}
    periodData.forEach(r => {
      const dk = fmtDate(r.date)
      if (!dayMap[dk]) dayMap[dk] = { income: 0, spent: 0, net: 0, txns: [] }
      if (r.amount > 0) dayMap[dk].income += r.amount
      else dayMap[dk].spent += r.amount
      dayMap[dk].net += r.amount
      dayMap[dk].txns.push(r)
    })

    const dailyLabels = [], dailyNet = [], dailyIncome = [], dailySpent = []
    const cur = new Date(windowStart); cur.setHours(0, 0, 0, 0)
    const end = new Date(windowEnd);   end.setHours(0, 0, 0, 0)
    while (cur <= end) {
      const dk = fmtDate(cur)
      const d = dayMap[dk] || { income: 0, spent: 0, net: 0, txns: [] }
      dailyLabels.push(dk)
      dailyNet.push(+d.net.toFixed(2))
      dailyIncome.push(+d.income.toFixed(2))
      dailySpent.push(+Math.abs(d.spent).toFixed(2))
      cur.setDate(cur.getDate() + 1)
    }

    return { dailyLabels, dailyNet, dailyIncome, dailySpent, dayMap }
  }, [periodData, windowStart, windowEnd])

  // Top 10 expenses
  const { bLabels, bValues } = useMemo(() => {
    const pm = {}
    periodData.filter(r => r.amount < 0).forEach(r => {
      pm[r.payee] = (pm[r.payee] || 0) + Math.abs(r.amount)
    })
    const sorted = Object.entries(pm).sort((a, b) => b[1] - a[1]).slice(0, 10)
    return { bLabels: sorted.map(x => x[0]), bValues: sorted.map(x => +x[1].toFixed(2)) }
  }, [periodData])

  // Transaction list
  const sortedTxns = useMemo(() => [...allPeriodTxns].sort((a, b) => b.date - a.date), [allPeriodTxns])
  const uniqueDates = useMemo(() => [...new Set(sortedTxns.map(r => fmtDate(r.date)))], [sortedTxns])
  const visibleTxns = useMemo(
    () => dateFilter ? sortedTxns.filter(r => fmtDate(r.date) === dateFilter) : sortedTxns,
    [sortedTxns, dateFilter]
  )
  const txnTotal = useMemo(
    () => visibleTxns.filter(r => !excludedKeys.has(r._key)).reduce((s, r) => s + r.amount, 0),
    [visibleTxns, excludedKeys]
  )
  const excludedInPeriod = useMemo(
    () => allPeriodTxns.filter(r => excludedKeys.has(r._key)).length,
    [allPeriodTxns, excludedKeys]
  )

  const handleBarClick = (payee, nativeEvent) => {
    if (!onBarClick) return
    const txns = periodData.filter(r => r.amount < 0 && r.payee === payee)
    onBarClick(payee, txns, nativeEvent)
  }

  const windowDays = windowStart && windowEnd
    ? Math.floor((windowEnd.getTime() - windowStart.getTime()) / DAY) + 1
    : 0

  const hasWindow = !!(windowStart && windowEnd)

  return (
    <div className="spotlight-card">

      {/* ── Period Picker ─────────────────────────────────────── */}
      <div className="spotlight-period-picker">

        {/* Month navigation */}
        <div className="spotlight-month-nav">
          <button
            className="spotlight-nav-btn"
            onClick={() => goToMonth((effectiveMonthIndex ?? -1) + 1)}
            disabled={effectiveMonthIndex !== null && effectiveMonthIndex >= months.length - 1}
            title="Older month"
          >◀</button>

          <select
            className="spotlight-month-select"
            value={monthIndex ?? ''}
            onChange={e => e.target.value !== '' && goToMonth(Number(e.target.value))}
          >
            <option value="">— Select a Month —</option>
            {months.map((mk, i) => {
              const [y, mo] = mk.split('-').map(Number)
              const label = new Date(y, mo - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
              return <option key={mk} value={i}>{label}</option>
            })}
          </select>

          <button
            className="spotlight-nav-btn"
            onClick={() => goToMonth((effectiveMonthIndex ?? months.length) - 1)}
            disabled={effectiveMonthIndex !== null && effectiveMonthIndex <= 0}
            title="Newer month"
          >▶</button>
        </div>

        {/* Pan control — moves start & end together, 31 days in custom mode */}
        {hasWindow && (
          <div className="spotlight-nudger">
            <button className="spotlight-nudge-btn" onClick={() => pan(-1)} title="Pan back 1 day">◀</button>
            <div className="spotlight-nudger-dates">
              <span>{fmtDate(windowStart)}</span>
              <span className="spotlight-nudger-arrow">→</span>
              <span>{fmtDate(windowEnd)}</span>
              <span className="spotlight-nudger-days">· {windowDays} days</span>
            </div>
            <button className="spotlight-nudge-btn" onClick={() => pan(+1)} title="Pan forward 1 day">▶</button>
          </div>
        )}
      </div>

      {!hasWindow ? (
        <div className="spotlight-empty">
          <span>🗓️</span>
          <p>Select a month above to view its details</p>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="spotlight-kpi-row">
            <div className="spotlight-kpi">
              <div className="spotlight-kpi-label">💚 Income</div>
              <div className="spotlight-kpi-value pos">{fmt(income, sym)}</div>
            </div>
            <div className="spotlight-kpi">
              <div className="spotlight-kpi-label">🔴 Spent</div>
              <div className="spotlight-kpi-value neg">{fmt(Math.abs(spent), sym)}</div>
            </div>
            <div className="spotlight-kpi">
              <div className="spotlight-kpi-label">💰 Net</div>
              <div className={`spotlight-kpi-value ${net >= 0 ? 'pos' : 'neg'}`}>{fmt(net, sym)}</div>
            </div>
            <div className="spotlight-kpi">
              <div className="spotlight-kpi-label">📋 Transactions</div>
              <div className="spotlight-kpi-value neu">{periodData.length}</div>
            </div>
          </div>

          {/* Daily Flow chart */}
          <div className="chart-wrap" style={{ height: 240, marginBottom: 12 }}>
            <DailyFlowChart
              dailyLabels={dailyData.dailyLabels}
              dailyNet={dailyData.dailyNet}
              dailyIncome={dailyData.dailyIncome}
              dailySpent={dailyData.dailySpent}
              dayMap={dailyData.dayMap}
              sym={sym}
            />
          </div>

          {/* Bottom grid: top expenses + txn list */}
          <div className="spotlight-chart-grid">
            {/* Top expenses bar */}
            <div>
              <div className="chart-subtitle" style={{ marginBottom: 8 }}>Top Expenses</div>
              <div className="chart-wrap h-300">
                {bLabels.length ? (
                  <TopExpensesChart
                    bLabels={bLabels}
                    bValues={bValues}
                    sym={sym}
                    onBarClick={handleBarClick}
                  />
                ) : (
                  <div className="spotlight-empty" style={{ height: '100%' }}>
                    <span>💤</span><p>No expenses this period</p>
                  </div>
                )}
              </div>
            </div>

            {/* Transaction list */}
            <div>
              <div className="spotlight-txn-header">
                <div className="chart-subtitle">
                  Transactions
                  {excludedInPeriod > 0 && (
                    <span className="spotlight-excl-badge">{excludedInPeriod} excluded</span>
                  )}
                </div>
                <select
                  className="spotlight-select"
                  style={{ minWidth: 0, fontSize: '0.75rem', padding: '5px 10px' }}
                  value={dateFilter}
                  onChange={e => setDateFilter(e.target.value)}
                >
                  <option value="">— All dates —</option>
                  {uniqueDates.map(d => {
                    const count = sortedTxns.filter(r => fmtDate(r.date) === d).length
                    const display = new Date(d + 'T00:00:00').toLocaleDateString('en-GB', {
                      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
                    })
                    return (
                      <option key={d} value={d}>
                        {display} ({count} txn{count !== 1 ? 's' : ''})
                      </option>
                    )
                  })}
                </select>
              </div>

              {visibleTxns.length > 0 && (
                <div className="spotlight-txn-count" style={{ marginBottom: 6 }}>
                  {visibleTxns.length} transaction{visibleTxns.length !== 1 ? 's' : ''} · Net: {fmt(txnTotal, sym)}
                </div>
              )}

              <div className="spotlight-txn-list">
                {visibleTxns.length ? visibleTxns.map(r => {
                  const isExcluded = excludedKeys.has(r._key)
                  return (
                    <div key={r._key} className={`spotlight-txn-row${isExcluded ? ' txn-excluded' : ''}`}>
                      <span className="spotlight-txn-payee">{r.amount < 0 ? r.payee : r.payer}</span>
                      <span className="spotlight-txn-date">{fmtDate(r.date)}</span>
                      <span className={`spotlight-txn-amt ${r.amount >= 0 ? 'amt-pos' : 'amt-neg'}`}>
                        {r.amount >= 0 ? '+' : ''}{fmt(r.amount, sym)}
                      </span>
                      <button
                        className={`excl-toggle-btn${isExcluded ? ' is-excluded' : ''}`}
                        onClick={() => toggleExclusion(r._key)}
                        title={isExcluded ? 'Re-include' : 'Exclude'}
                      >
                        {isExcluded ? '↩' : '✕'}
                      </button>
                    </div>
                  )
                }) : (
                  <div className="spotlight-empty" style={{ padding: '24px' }}>
                    <span>💤</span><p>No transactions for this date</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
