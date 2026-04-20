import { useState, useMemo, useEffect } from 'react'
import { Bar } from 'react-chartjs-2'
import '../../utils/chartSetup'
import { CHART_DEFAULTS } from '../../utils/chartSetup'
import { fmt, fmtDate } from '../../utils/format'
import { useDashboard } from './DashboardContext'
import { useSwipeClose } from '../../hooks/useSwipeClose'
import './PayeeLookup.css'

function pad(n) { return String(n).padStart(2, '0') }

export default function PayeeLookup() {
  const { allData, filteredData, excludedKeys, currency, onViewInExplorer } = useDashboard()
  const sym = currency.symbol

  const [isOpen,   setIsOpen]   = useState(false)
  const swipe = useSwipeClose(() => setIsOpen(false), 'left')
  const [selected, setSelected] = useState(new Set())
  const [search,   setSearch]   = useState('')
  const [allTime,  setAllTime]  = useState(false)

  // Reset local state when panel closes
  useEffect(() => {
    if (!isOpen) {
      setSelected(new Set())
      setSearch('')
    }
  }, [isOpen])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    const handler = e => { if (e.key === 'Escape') setIsOpen(false) }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen])

  const expData = useMemo(() => {
    const src = allTime ? allData : filteredData
    return src.filter(r => r.amount < 0 && !excludedKeys.has(r._key))
  }, [allData, filteredData, excludedKeys, allTime])

  const payeeTotals = useMemo(() => {
    const map = {}
    for (const r of expData) map[r.payee] = (map[r.payee] || 0) + Math.abs(r.amount)
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [expData])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return q ? payeeTotals.filter(([p]) => p.toLowerCase().includes(q)) : payeeTotals
  }, [payeeTotals, search])

  const toggle = (payee) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(payee)) next.delete(payee)
      else next.add(payee)
      return next
    })
  }

  const selectAll = (val) => {
    if (val) setSelected(new Set(filtered.map(([p]) => p)))
    else setSelected(new Set())
  }

  const stats = useMemo(() => {
    if (!selected.size) return null
    const txns = expData.filter(r => selected.has(r.payee))
    if (!txns.length) return null

    const total  = txns.reduce((s, r) => s + Math.abs(r.amount), 0)
    const count  = txns.length
    const avg    = total / count
    const dates  = txns.map(r => r.date).sort((a, b) => a - b)
    const months = new Set(txns.map(r => `${r.date.getFullYear()}-${r.date.getMonth()}`)).size
    const avgMo  = months > 0 ? total / months : total

    const monthMap = {}
    txns.forEach(r => {
      const key = `${r.date.getFullYear()}-${pad(r.date.getMonth() + 1)}`
      monthMap[key] = (monthMap[key] || 0) + Math.abs(r.amount)
    })
    const mKeys   = Object.keys(monthMap).sort()
    const mLabels = mKeys.map(k => {
      const [y, m] = k.split('-')
      return new Date(+y, +m - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
    })
    const mValues = mKeys.map(k => +monthMap[k].toFixed(2))

    return { total, count, avg, months, avgMo, first: dates[0], last: dates[dates.length - 1], mLabels, mValues }
  }, [selected, expData])

  const chartData = useMemo(() => ({
    labels: stats?.mLabels || [],
    datasets: [{
      label: 'Spent',
      data: stats?.mValues || [],
      backgroundColor: 'rgba(248,113,113,0.7)',
      borderColor: '#f87171',
      borderWidth: 1.5,
      borderRadius: 4,
    }],
  }), [stats])

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        ...CHART_DEFAULTS.plugins.tooltip,
        callbacks: { label: c => ` ${fmt(c.parsed.y, sym)}` },
      },
    },
    scales: {
      x: { ticks: { color: '#8892a4', font: { size: 9 }, maxRotation: 45 }, grid: { color: '#2e3250' } },
      y: { ticks: { color: '#8892a4', callback: v => fmt(v, sym), font: { size: 9 } }, grid: { color: '#2e3250' } },
    },
  }), [sym])

  return (
    <>
      {/* Trigger button — rendered inside the Breakdown chart card actions */}
      <button
        className="btn btn-ghost plu-trigger-btn"
        onClick={() => setIsOpen(true)}
        title="Open Payee Lookup"
      >
        📊 Payee Lookup
      </button>

      {/* Backdrop */}
      {isOpen && <div className="plu-backdrop" onClick={() => setIsOpen(false)} />}

      {/* Slide-in panel */}
      <div className={`plu-panel ${isOpen ? 'open' : ''}`} {...swipe}>
        <div className="plu-panel-header">
          <div className="plu-panel-title">📊 Payee Lookup</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label className="plu-toggle-label">
              <input type="checkbox" checked={allTime} onChange={e => setAllTime(e.target.checked)} />
              <span>All time</span>
            </label>
            <button className="plu-panel-close" onClick={() => setIsOpen(false)} title="Close">✕</button>
          </div>
        </div>

        <div className="plu-panel-body">
          {/* Payee list */}
          <div className="plu-section-label">Select Payees</div>
          <input
            className="plu-search"
            placeholder="🔎 Filter payees…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="plu-list">
            {filtered.length === 0 ? (
              <div className="plu-list-item" style={{ color: 'var(--muted)', justifyContent: 'center' }}>
                No payees found
              </div>
            ) : filtered.map(([payee, total]) => {
              const checked = selected.has(payee)
              return (
                <div
                  key={payee}
                  className={`plu-list-item ${checked ? 'checked' : ''}`}
                  onClick={() => toggle(payee)}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggle(payee)} onClick={e => e.stopPropagation()} />
                  <span className="plu-item-name">{payee}</span>
                  <span className="plu-item-amt">{fmt(total, sym)}</span>
                </div>
              )
            })}
          </div>
          <div className="plu-list-actions">
            <button className="btn btn-ghost" style={{ fontSize: '0.7rem', padding: '4px 10px' }} onClick={() => selectAll(true)}>All</button>
            <button className="btn btn-ghost" style={{ fontSize: '0.7rem', padding: '4px 10px' }} onClick={() => selectAll(false)}>None</button>
            {selected.size > 0 && onViewInExplorer && (
              <button
                className="btn btn-ghost"
                style={{ fontSize: '0.7rem', padding: '4px 10px', color: 'var(--accent)', marginLeft: 'auto' }}
                onClick={() => { onViewInExplorer(selected); setIsOpen(false) }}
                title="View selected payees in Transaction Explorer"
              >
                🔍 View in Explorer
              </button>
            )}
          </div>

          {/* Stats */}
          <div className="plu-divider" />
          <div className="plu-section-label">Summary</div>
          <div className="plu-stats">
            {!stats ? (
              <div className="plu-stat-empty">← Select payees to see their totals</div>
            ) : (
              <>
                <div className="plu-stat-grid">
                  <div className="plu-stat">
                    <div className="plu-stat-val neg">{fmt(stats.total, sym)}</div>
                    <div className="plu-stat-lbl">Total Spent</div>
                  </div>
                  <div className="plu-stat">
                    <div className="plu-stat-val">{stats.count}</div>
                    <div className="plu-stat-lbl">Transactions</div>
                  </div>
                  <div className="plu-stat">
                    <div className="plu-stat-val">{fmt(stats.avg, sym)}</div>
                    <div className="plu-stat-lbl">Avg per Txn</div>
                  </div>
                </div>
                <div className="plu-stat-meta">
                  <strong>{fmt(stats.avgMo, sym)}</strong> avg/month across <strong>{stats.months}</strong> month{stats.months !== 1 ? 's' : ''} &nbsp;·&nbsp;
                  First: <strong>{fmtDate(stats.first)}</strong> &nbsp;·&nbsp; Last: <strong>{fmtDate(stats.last)}</strong>
                  {selected.size > 1 && <><br />Showing <strong>{selected.size}</strong> payees combined</>}
                </div>
              </>
            )}
          </div>

          {/* Monthly chart */}
          {stats && (
            <>
              <div className="plu-chart-label">Monthly Spend</div>
              <div className="plu-chart-wrap">
                <Bar data={chartData} options={chartOptions} />
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
