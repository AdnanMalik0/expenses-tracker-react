import { useState, useMemo, useEffect, useCallback, memo } from 'react'
import { fmt, fmtDate, fmtDatetime } from '../../utils/format'
import './ExclusionReview.css'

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
const PER_PAGE = 50

/* ── Isolated input row — its own state never touches the table ── */
const AddFilterRow = memo(function AddFilterRow({ onAdd, onCancel }) {
  const [field, setField] = useState('any')
  const [value, setValue] = useState('')

  const commit = () => {
    if (!value.trim()) return
    onAdd({ field, value: value.trim() })
    setValue('')
  }

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
      <select
        className="filter-select"
        value={field}
        onChange={e => setField(e.target.value)}
        style={{ flexShrink: 0, minWidth: 100 }}
      >
        <option value="any">Any field</option>
        <option value="payee">Payee</option>
        <option value="payer">Payer</option>
        <option value="amount">Amount</option>
        <option value="date">Date</option>
      </select>
      <input
        className="modal-select"
        placeholder={FIELD_PLACEHOLDERS[field]}
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && commit()}
        style={{ flex: 1, minWidth: 140 }}
        autoFocus
      />
      <button className="btn btn-primary" onClick={commit} style={{ fontSize: '0.78rem', padding: '7px 12px' }}>Add</button>
      <button className="btn btn-ghost" onClick={onCancel} style={{ fontSize: '0.78rem', padding: '7px 10px' }}>✕</button>
    </div>
  )
})

export default function ExclusionReview({ rows, excludedKeys, onConfirm, onBack, currencySymbol, autoDropped = [], flagged = [] }) {
  const flaggedAllKeys = useMemo(() => {
    const s = new Set()
    flagged.forEach(g => g.forEach(r => s.add(r._key)))
    return s
  }, [flagged])

  const [localExcluded, setLocalExcluded] = useState(() => new Set(excludedKeys))
  // Auto-dropped rows start excluded; user can restore individually or in bulk
  const [autoDroppedExcluded, setAutoDroppedExcluded] = useState(() => new Set(autoDropped.map(r => r._key)))
  const toggleAutoDropped = useCallback((key) => {
    setAutoDroppedExcluded(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }, [])
  const [showAutoDropped,   setShowAutoDropped]   = useState(false)
  const [showFlagged,       setShowFlagged]       = useState(false)
  const [showSkippedInfo,   setShowSkippedInfo]   = useState(false)
  const [autoDroppedLimit,  setAutoDroppedLimit]  = useState(20)
  const [flaggedLimit,      setFlaggedLimit]      = useState(10)
  const [filters,     setFilters]     = useState([])
  const [filterMode,  setFilterMode]  = useState('and')
  const [showAddRow,  setShowAddRow]  = useState(false)
  const [page,        setPage]        = useState(1)

  const visible = useMemo(() => {
    if (!filters.length) return rows
    const test = filterMode === 'or'
      ? r => filters.some(f => matchFilter(r, f, currencySymbol))
      : r => filters.every(f => matchFilter(r, f, currencySymbol))
    return rows.filter(test)
  }, [rows, filters, filterMode, currencySymbol])

  useEffect(() => { setPage(1) }, [filters])

  const totalPages = Math.ceil(visible.length / PER_PAGE) || 1
  const safePage   = Math.min(page, totalPages)
  const pageRows   = visible.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)

  const addFilter = useCallback(({ field, value }) => {
    setFilters(prev => [...prev, { id: Date.now(), field, value }])
    setShowAddRow(false)
  }, [])

  const removeFilter = useCallback((id) => setFilters(prev => prev.filter(f => f.id !== id)), [])

  const toggle = useCallback((key) => {
    setLocalExcluded(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const bulkVisible = (exclude) => {
    setLocalExcluded(prev => {
      const next = new Set(prev)
      visible.forEach(r => exclude ? next.add(r._key) : next.delete(r._key))
      return next
    })
  }

  const exclCount = rows.filter(r => localExcluded.has(r._key)).length

  return (
    <div className="modal-backdrop">
      <div className="modal-box wide">
        <div className="modal-title">🚫 Review Transactions</div>
        <div className="modal-subtitle">
          Toggle off any transactions you want to exclude from the dashboard — e.g. internal transfers between your own accounts. You can change this later in the Transaction Explorer.
        </div>

        {/* Unified dedup banner */}
        <div className={`dedup-banner ${autoDropped.length || flagged.length ? 'dedup-banner-warn' : 'dedup-banner-ok'}`}>
          {autoDropped.length === 0 && flagged.length === 0 ? (
            '✓ Duplicate check complete — no duplicates found.'
          ) : (
            <>
              <div className="dedup-summary-line">
                ⚠️ Duplicate check:{' '}
                {autoDropped.length > 0 && (
                  <>
                    <strong>{autoDropped.length} record{autoDropped.length !== 1 ? 's' : ''} skipped</strong>
                    {' '}
                    <button
                      className="dedup-info-btn"
                      onClick={() => setShowSkippedInfo(v => !v)}
                      title="Why were these skipped?"
                    >ⓘ</button>
                    {showSkippedInfo && (
                      <div className="dedup-info-box">
                        <strong>Why were these skipped?</strong>
                        <ul>
                          <li>The same file was uploaded more than once — all records from the second upload match those already in your data.</li>
                          <li>Two files overlap — some transactions appear in both (e.g. a monthly and a yearly export covering the same dates).</li>
                          <li>A single file contains exact duplicate rows (same date, amount, payer, payee, and timestamp).</li>
                        </ul>
                        Skipped records are safe to leave out. Use the <em>Skipped records</em> tray below to review and restore any you want to keep.
                      </div>
                    )}
                  </>
                )}
                {autoDropped.length > 0 && flagged.length > 0 && ' · '}
                {flagged.length > 0 && <strong>{flagged.length} possible duplicate{flagged.length !== 1 ? 's' : ''} flagged</strong>}
              </div>

              {flagged.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  <button className="dedup-banner-toggle" onClick={() => setShowFlagged(v => !v)}>
                    {showFlagged ? '▼' : '▶'} Possible duplicates — same date, amount &amp; payee, different sources · all included · exclude if duplicate
                  </button>
                  {showFlagged && (
                    <div className="dedup-flagged-list">
                      {flagged.slice(0, flaggedLimit).map((group, gi) => (
                        <div key={gi} className="dedup-flagged-group">
                          <div className="dedup-flagged-group-label">Group {gi + 1} of {flagged.length}</div>
                          {group.map((r, ri) => {
                            const rowClass = r._isExisting ? 'dedup-row-existing'
                              : localExcluded.has(r._key) ? 'dedup-row-excl' : 'dedup-row-kept'
                            const badge = r._isExisting ? 'existing' : 'kept'
                            return (
                              <div key={r._key} className={`dedup-auto-row dedup-flagged-row ${rowClass}`}>
                                <span className="dedup-row-serial">{ri + 1}</span>
                                <span className="dedup-row-badge">{badge}</span>
                                <span>{fmtDatetime(r.date)}</span>
                                <span className={r.amount >= 0 ? 'amt-pos' : 'amt-neg'}>{r.amount >= 0 ? '+' : ''}{fmt(r.amount, currencySymbol)}</span>
                                <span>{r.payer}</span>
                                <span>{r.payee}</span>
                                {r._isExisting
                                  ? <span style={{ fontSize: '0.65rem', color: 'var(--muted)' }}>already loaded</span>
                                  : <button
                                      className={`excl-toggle-btn${localExcluded.has(r._key) ? ' is-excluded' : ''}`}
                                      onClick={() => toggle(r._key)}
                                      style={{ fontSize: '0.65rem', padding: '2px 7px', minHeight: 'unset' }}
                                    >
                                      {localExcluded.has(r._key) ? '↩ Include' : '✕ Exclude'}
                                    </button>
                                }
                              </div>
                            )
                          })}
                        </div>
                      ))}
                      {flagged.length > flaggedLimit && (
                        <button className="dedup-show-more-btn" onClick={() => setFlaggedLimit(v => v + 10)}>
                          Show {Math.min(10, flagged.length - flaggedLimit)} more of {flagged.length - flaggedLimit} remaining groups
                        </button>
                      )}
                      {flaggedLimit > 10 && (
                        <button className="dedup-show-more-btn dedup-show-less-btn" onClick={() => setFlaggedLimit(10)}>
                          Show less
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {autoDropped.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  <button className="dedup-banner-toggle" onClick={() => setShowAutoDropped(v => !v)}>
                    {showAutoDropped ? '▼' : '▶'} Skipped records — click to review and restore if needed
                  </button>
                  {showAutoDropped && (
                    <div className="dedup-auto-list">
                      <div className="dedup-bulk-row">
                        <button className="dedup-show-more-btn" style={{ flex: 1, marginTop: 0 }}
                          onClick={() => setAutoDroppedExcluded(new Set())}>
                          ↩ Include All
                        </button>
                        <button className="dedup-show-more-btn dedup-show-less-btn" style={{ flex: 1, marginTop: 0 }}
                          onClick={() => setAutoDroppedExcluded(new Set(autoDropped.map(r => r._key)))}>
                          ✕ Exclude All
                        </button>
                      </div>
                      {autoDropped.slice(0, autoDroppedLimit).map((r, i) => {
                        const isExcl = autoDroppedExcluded.has(r._key)
                        return (
                          <div key={r._key} className={`dedup-auto-row ${isExcl ? 'dedup-row-excl' : 'dedup-row-kept'}`}>
                            <span className="dedup-row-serial">{i + 1}</span>
                            <span>{fmtDatetime(r.date)}</span>
                            <span className={r.amount >= 0 ? 'amt-pos' : 'amt-neg'}>{r.amount >= 0 ? '+' : ''}{fmt(r.amount, currencySymbol)}</span>
                            <span>{r.payer}</span>
                            <span>{r.payee}</span>
                            <button
                              className={`excl-toggle-btn${isExcl ? ' is-excluded' : ''}`}
                              onClick={() => toggleAutoDropped(r._key)}
                              style={{ fontSize: '0.65rem', padding: '2px 7px', minHeight: 'unset' }}
                            >
                              {isExcl ? '↩ Include' : '✕ Exclude'}
                            </button>
                          </div>
                        )
                      })}
                      {autoDropped.length > autoDroppedLimit && (
                        <button className="dedup-show-more-btn" onClick={() => setAutoDroppedLimit(v => v + 20)}>
                          Show {Math.min(20, autoDropped.length - autoDroppedLimit)} more of {autoDropped.length - autoDroppedLimit} remaining
                        </button>
                      )}
                      {autoDroppedLimit > 20 && (
                        <button className="dedup-show-more-btn dedup-show-less-btn" onClick={() => setAutoDroppedLimit(20)}>
                          Show less
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="review-summary">
          <strong>{rows.length}</strong> transactions ·{' '}
          <strong style={{ color: 'var(--green)' }}>{rows.length - exclCount}</strong> included ·{' '}
          <strong style={{ color: 'var(--red)' }}>{exclCount}</strong> excluded
          {filters.length > 0 && <span style={{ color: 'var(--accent)' }}> · {visible.length} visible after filters</span>}
        </div>

        {/* Active filter pills */}
        {filters.length > 0 && (
          <div className="filter-pills-row" style={{ marginBottom: 8 }}>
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

        {/* Add filter + bulk actions */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {showAddRow
            ? <AddFilterRow onAdd={addFilter} onCancel={() => setShowAddRow(false)} />
            : <button className="btn btn-ghost filter-add-btn" onClick={() => setShowAddRow(true)}>＋ Add Filter</button>
          }
          <button className="btn btn-ghost" onClick={() => bulkVisible(true)}  style={{ fontSize: '0.78rem', padding: '7px 12px', marginLeft: 'auto' }}>Exclude Visible</button>
          <button className="btn btn-ghost" onClick={() => bulkVisible(false)} style={{ fontSize: '0.78rem', padding: '7px 12px' }}>Include Visible</button>
        </div>

        {rows.length === 0 && (
          <div className="dedup-banner dedup-banner-warn" style={{ marginBottom: 12 }}>
            ⚠️ No new transactions to show — every record in this file already exists in your loaded data or is a duplicate within the file itself. This usually means the same file was uploaded twice. Use <strong>← Back to Mapping</strong> if this was a mistake, or <strong>Skip — Include All</strong> to continue without adding anything new.
          </div>
        )}

        <div className="review-table-wrap" style={{ maxHeight: 300 }}>
          <table className="review-table">
            <thead>
              <tr><th>Date</th><th>Amount</th><th>Payer</th><th>Payee</th><th></th></tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--muted)' }}>No transactions match these filters</td></tr>
              ) : pageRows.map(r => {
                const excluded = localExcluded.has(r._key)
                return (
                  <tr key={r._key} className={[excluded ? 'excluded-row' : '', flaggedAllKeys.has(r._key) ? 'near-dupe-row' : ''].filter(Boolean).join(' ')}>
                    <td>{fmtDatetime(r.date)}</td>
                    <td className={r.amount >= 0 ? 'amt-pos' : 'amt-neg'}>
                      {r.amount >= 0 ? '+' : ''}{fmt(r.amount, currencySymbol)}
                    </td>
                    <td>{r.payer}</td>
                    <td>{r.payee}</td>
                    <td>
                      <button
                        className={`excl-toggle-btn${excluded ? ' is-excluded' : ''}`}
                        onClick={() => toggle(r._key)}
                      >
                        {excluded ? '↩ Include' : '✕ Exclude'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="review-pagination">
            <span>Page {safePage} of {totalPages} · {visible.length} total</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="page-btn" disabled={safePage === 1} onClick={() => setPage(p => p - 1)}>‹</button>
              <button className="page-btn" disabled={safePage === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
            </div>
          </div>
        )}

        <div className="modal-footer" style={{ marginTop: 14 }}>
          <button className="btn btn-ghost" onClick={onBack}>← Back to Mapping</button>
          <button className="btn btn-ghost" onClick={() => onConfirm(new Set())}>Skip — Include All</button>
          <button className="btn btn-primary" onClick={() => onConfirm(localExcluded)}>✓ Done — Load Dashboard</button>
        </div>
      </div>
    </div>
  )
}
