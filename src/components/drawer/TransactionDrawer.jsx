import { useState, useMemo, useEffect, useCallback } from 'react'
import { fmt, fmtDate } from '../../utils/format'
import { COLORS } from '../../utils/chartSetup'
import { useDashboard } from '../dashboard/DashboardContext'
import { useSwipeClose } from '../../hooks/useSwipeClose'
import './TransactionDrawer.css'

/* ── Pagination helper ──────────────────────────────────────── */
function getPageRange(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = [1]
  if (current > 3) pages.push('...')
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i)
  if (current < total - 2) pages.push('...')
  pages.push(total)
  return pages
}

/* ── CSV export ─────────────────────────────────────────────── */
function exportCSV(data) {
  const rows = [['Date', 'Amount', 'Payer', 'Payee']]
  data.forEach(r => rows.push([fmtDate(r.date), r.amount, r.payer, r.payee]))
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `transactions-export.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/* ── Filter match helper ────────────────────────────────────── */
function matchFilter(r, filter, sym) {
  const q = filter.value.toLowerCase()
  switch (filter.field) {
    case 'payee':  return r.payee.toLowerCase().includes(q)
    case 'payer':  return r.payer.toLowerCase().includes(q)
    case 'amount': return String(Math.abs(r.amount)).includes(q) || fmt(r.amount, sym).toLowerCase().includes(q)
    case 'date':   return fmtDate(r.date).includes(q)
    default:
      return r.payee.toLowerCase().includes(q) || r.payer.toLowerCase().includes(q) ||
             String(r.amount).includes(q) || fmtDate(r.date).includes(q)
  }
}

const FIELD_LABELS = { any: 'Any', payee: 'Payee', payer: 'Payer', amount: 'Amount', date: 'Date' }
const FIELD_PLACEHOLDERS = {
  any:    'Search across all fields…',
  payee:  'Filter by payee name…',
  payer:  'Filter by payer name…',
  amount: 'Filter by amount…',
  date:   'Filter by date (YYYY-MM-DD)…',
}

/* ── Main component ─────────────────────────────────────────── */
export default function TransactionDrawer({ isOpen, onClose, prefilter }) {
  const {
    allData, filteredData, excludedKeys, toggleExclusion, bulkExclude,
    activePayees, togglePayee, selectAllPayees,
    dateRange, currency,
  } = useDashboard()
  const sym = currency.symbol
  const swipe = useSwipeClose(onClose, 'right')

  // Multi-filter state
  const [filters,      setFilters]      = useState([])
  const [filterMode,   setFilterMode]   = useState('and')
  const [pendingField, setPendingField] = useState('any')
  const [pendingValue, setPendingValue] = useState('')
  const [showAddRow,   setShowAddRow]   = useState(false)

  // Sort / type / pagination
  const [type,        setType]        = useState('all')
  const [sortKey,     setSortKey]     = useState('date-desc')
  const [rowsPerPage, setRowsPerPage] = useState(25)
  const [page,        setPage]        = useState(1)

  // Apply prefilter as pill(s) when drawer opens; reset filters on close
  useEffect(() => {
    if (isOpen && prefilter) {
      if (prefilter.values && prefilter.values.length > 1) {
        // Multiple payees from PayeeLookup — create one pill per payee, OR mode
        setFilters(prefilter.values.map((v, i) => ({ id: Date.now() + i, field: prefilter.field || 'any', value: v })))
        setFilterMode('or')
      } else {
        const val = prefilter.value || (prefilter.values?.[0] ?? '')
        setFilters([{ id: Date.now(), field: prefilter.field || 'any', value: val }])
        setFilterMode('and')
      }
      setPage(1)
    }
    if (!isOpen) {
      setFilters([])
      setFilterMode('and')
      setShowAddRow(false)
      setPendingValue('')
      setPendingField('any')
    }
  }, [isOpen, prefilter])

  // Reset page when filters change
  useEffect(() => { setPage(1) }, [filters, type, sortKey, rowsPerPage])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    const handler = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  // Block body scroll on mobile when open
  useEffect(() => {
    if (isOpen && window.innerWidth <= 480) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const allPayees = useMemo(
    () => [...new Set(filteredData.filter(r => r.amount < 0).map(r => r.payee))].sort(),
    [filteredData]
  )

  const addFilter = useCallback(() => {
    if (!pendingValue.trim()) return
    setFilters(prev => [...prev, { id: Date.now(), field: pendingField, value: pendingValue.trim() }])
    setPendingValue('')
    setShowAddRow(false)
  }, [pendingField, pendingValue])

  const removeFilter = useCallback((id) => setFilters(prev => prev.filter(f => f.id !== id)), [])

  // ── Table data pipeline ──────────────────────────────────────
  const tableData = useMemo(() => {
    const [from, to] = dateRange
      ? [new Date(dateRange[0]), (() => { const d = new Date(dateRange[1]); d.setHours(23,59,59,999); return d })()]
      : [new Date(0), new Date(8640000000000000)]

    let data = allData.filter(r => r.date >= from && r.date <= to)

    if (type === 'income')  data = data.filter(r => r.amount > 0)
    if (type === 'expense') data = data.filter(r => r.amount < 0)

    if (activePayees.size < allPayees.length) {
      data = data.filter(r => r.amount > 0 || activePayees.has(r.payee))
    }

    if (filters.length) {
      const test = filterMode === 'or'
        ? r => filters.some(f => matchFilter(r, f, sym))
        : r => filters.every(f => matchFilter(r, f, sym))
      data = data.filter(test)
    }

    data = [...data].sort((a, b) => {
      let va, vb
      switch (sortKey) {
        case 'date-asc':   va = a.date;   vb = b.date;   break
        case 'date-desc':  va = b.date;   vb = a.date;   break
        case 'amt-asc':    va = a.amount; vb = b.amount; break
        case 'amt-desc':   va = b.amount; vb = a.amount; break
        default:           va = b.date;   vb = a.date
      }
      return va < vb ? -1 : va > vb ? 1 : 0
    })

    return data
  }, [allData, dateRange, type, activePayees, allPayees, filters, filterMode, sym, sortKey])

  // Pagination
  const totalRows  = tableData.length
  const perPage    = rowsPerPage === 'all' ? totalRows : rowsPerPage
  const totalPages = perPage > 0 ? Math.ceil(totalRows / perPage) || 1 : 1
  const safePage   = Math.min(page, totalPages)
  const pageData   = rowsPerPage === 'all' ? tableData : tableData.slice((safePage - 1) * perPage, safePage * perPage)

  const visExcluded = tableData.filter(r => excludedKeys.has(r._key)).length

  const handleBulkExclude = useCallback((excl) => {
    bulkExclude(tableData.map(r => r._key), excl)
  }, [tableData, bulkExclude])

  const SORT_OPTIONS = [
    { value: 'date-desc', label: 'Date ↓' },
    { value: 'date-asc',  label: 'Date ↑' },
    { value: 'amt-desc',  label: 'Amount ↓' },
    { value: 'amt-asc',   label: 'Amount ↑' },
  ]

  return (
    <>
      {isOpen && <div className="drawer-backdrop" onClick={onClose} />}
      <div className={`drawer ${isOpen ? 'open' : ''}`} {...swipe}>
        {/* Header */}
        <div className="drawer-header">
          <div className="drawer-title">🔍 Transaction Explorer</div>
          <div className="drawer-header-right">
            <span className="drawer-count-label">{totalRows} transaction{totalRows !== 1 ? 's' : ''}</span>
            <button className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '6px 12px' }} onClick={() => exportCSV(tableData)}>
              ⬇️ Export CSV
            </button>
            <button className="drawer-close" onClick={onClose} title="Close">✕</button>
          </div>
        </div>

        <div className="drawer-body">
          {/* Payee chips */}
          <div className="drawer-section">
            <div className="payee-filter-wrap">
              <div
                className="payee-filter-chip active"
                style={{ background: '#2e3250', color: '#e2e8f0', border: '2px solid #4f8ef7' }}
                onClick={() => selectAllPayees()}
              >
                ✓ All Payees
              </div>
              {allPayees.map((p, i) => {
                const color = COLORS[i % COLORS.length]
                const active = activePayees.has(p)
                return (
                  <div
                    key={p}
                    className={`payee-filter-chip ${active ? 'active' : 'inactive'}`}
                    style={{
                      background: active ? color + '33' : 'transparent',
                      border: `2px solid ${color}`,
                      color,
                    }}
                    onClick={() => togglePayee(p)}
                  >
                    {p}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Filters */}
          <div className="drawer-section">
            <div className="drawer-controls">

              {/* Active filter pills */}
              {filters.length > 0 && (
                <div className="filter-pills-row">
                  {filters.length > 1 && (
                    <button
                      className={`filter-mode-btn ${filterMode}`}
                      onClick={() => setFilterMode(m => m === 'and' ? 'or' : 'and')}
                      title="Toggle AND / OR logic"
                    >
                      {filterMode.toUpperCase()}
                    </button>
                  )}
                  {filters.map(f => (
                    <span key={f.id} className="filter-pill">
                      <span className="filter-pill-label">{FIELD_LABELS[f.field]}: {f.value}</span>
                      <button className="filter-pill-remove" onClick={() => removeFilter(f.id)} title="Remove filter">✕</button>
                    </span>
                  ))}
                  <button className="btn btn-ghost filter-clear-btn" onClick={() => setFilters([])}>Clear All</button>
                </div>
              )}

              {/* Add filter row */}
              {showAddRow ? (
                <div className="drawer-search-row">
                  <select
                    className="filter-select"
                    value={pendingField}
                    onChange={e => setPendingField(e.target.value)}
                  >
                    <option value="any">Any field</option>
                    <option value="payee">Payee</option>
                    <option value="payer">Payer</option>
                    <option value="amount">Amount</option>
                    <option value="date">Date</option>
                  </select>
                  <input
                    className="search-box"
                    placeholder={FIELD_PLACEHOLDERS[pendingField]}
                    value={pendingValue}
                    onChange={e => setPendingValue(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addFilter()}
                    autoFocus
                  />
                  <button
                    className="btn btn-primary"
                    style={{ padding: '7px 12px', flexShrink: 0, fontSize: '0.8rem' }}
                    onClick={addFilter}
                  >
                    Add
                  </button>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '7px 10px', flexShrink: 0 }}
                    onClick={() => { setShowAddRow(false); setPendingValue('') }}
                    title="Cancel"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <button className="btn btn-ghost filter-add-btn" onClick={() => setShowAddRow(true)}>
                  ＋ Add Filter
                </button>
              )}

              {/* Type + sort + rows */}
              <div className="drawer-select-row">
                <select className="filter-select" value={type} onChange={e => setType(e.target.value)}>
                  <option value="all">All Types</option>
                  <option value="income">Income (+)</option>
                  <option value="expense">Expenses (−)</option>
                </select>
                <select className="filter-select" value={sortKey} onChange={e => setSortKey(e.target.value)}>
                  {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <select className="filter-select" value={rowsPerPage} onChange={e => setRowsPerPage(e.target.value === 'all' ? 'all' : +e.target.value)}>
                  <option value={25}>25 rows</option>
                  <option value={50}>50 rows</option>
                  <option value={100}>100 rows</option>
                  <option value="all">All rows</option>
                </select>
              </div>
            </div>

            {/* Bulk row */}
            <div className="drawer-bulk-row">
              <span className="drawer-bulk-summary">
                <strong>{totalRows}</strong> visible ·{' '}
                <strong style={{ color: 'var(--green)' }}>{totalRows - visExcluded}</strong> included ·{' '}
                <strong style={{ color: 'var(--red)' }}>{visExcluded}</strong> excluded
              </span>
              <div className="drawer-bulk-actions" style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-ghost" style={{ fontSize: '0.73rem', padding: '5px 10px' }} onClick={() => handleBulkExclude(true)}>
                  ✕ Exclude Visible
                </button>
                <button className="btn btn-ghost" style={{ fontSize: '0.73rem', padding: '5px 10px' }} onClick={() => handleBulkExclude(false)}>
                  ↩ Include Visible
                </button>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="drawer-section">
            <div className="expense-table-wrap">
              <table className="txn-table">
                <thead>
                  <tr>
                    {[
                      { key: 'date',   label: 'Date' },
                      { key: 'amount', label: 'Amount' },
                      { key: 'payer',  label: 'Payer' },
                      { key: 'payee',  label: 'Payee' },
                    ].map(col => {
                      const isActive = sortKey.startsWith(col.key)
                      const dir = isActive && sortKey.endsWith('asc') ? '↑' : '↓'
                      return (
                        <th
                          key={col.key}
                          className={isActive ? 'sort-active' : ''}
                          onClick={() => {
                            if (sortKey === `${col.key}-desc`) setSortKey(`${col.key}-asc`)
                            else setSortKey(`${col.key}-desc`)
                          }}
                        >
                          {col.label} {isActive ? dir : '⇅'}
                        </th>
                      )
                    })}
                    <th style={{ width: 90 }}>Exclude</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '28px', color: 'var(--muted)' }}>
                        No transactions match your filters
                      </td>
                    </tr>
                  ) : pageData.map(r => {
                    const isExcl = excludedKeys.has(r._key)
                    return (
                      <tr key={r._key} className={isExcl ? 'excluded-txn' : ''}>
                        <td>{fmtDate(r.date)}</td>
                        <td className={r.amount >= 0 ? 'amt-pos' : 'amt-neg'}>
                          {r.amount >= 0 ? '+' : ''}{fmt(r.amount, sym)}
                          {isExcl && <span className="excl-badge">excluded</span>}
                        </td>
                        <td><span className="payee-chip">{r.payer}</span></td>
                        <td><span className="payee-chip">{r.payee}</span></td>
                        <td>
                          <button
                            className={`excl-toggle-btn ${isExcl ? 'is-excluded' : ''}`}
                            onClick={() => toggleExclusion(r._key)}
                          >
                            {isExcl ? '↩ Include' : '✕ Exclude'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <span>
              {rowsPerPage === 'all'
                ? `Showing all ${totalRows}`
                : `Page ${safePage} of ${totalPages} · ${totalRows} total`}
            </span>
            {rowsPerPage !== 'all' && totalPages > 1 && (
              <div className="page-btns">
                <button className="page-btn" disabled={safePage === 1} onClick={() => setPage(p => p - 1)}>‹</button>
                {getPageRange(safePage, totalPages).map((p, i) =>
                  p === '...'
                    ? <span key={`ellipsis-${i}`} style={{ color: 'var(--muted)', padding: '0 4px' }}>…</span>
                    : <button key={p} className={`page-btn ${p === safePage ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                )}
                <button className="page-btn" disabled={safePage === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
