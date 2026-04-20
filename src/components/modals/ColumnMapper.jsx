import { useState } from 'react'
import { detectMapping } from '../../utils/normalizeRow'
import { parseDate } from '../../utils/date'
import { fmtDatetime } from '../../utils/format'
import './ColumnMapper.css'

const NONE = '— Not present —'

const FALLBACK_ALIASES = {
  payer: ['description', 'narration', 'reference', 'details', 'memo'],
  payee: ['merchant', 'merchant name', 'payee name', 'beneficiary name', 'counterparty'],
}

function normalizeHeader(h) {
  return String(h).toLowerCase().replace(/[^a-z0-9]/g, ' ').trim()
}

function detectFallback(field, headers, primaryDetected) {
  const aliases = FALLBACK_ALIASES[field] || []
  const found = headers.find(h => aliases.includes(normalizeHeader(h)))
  if (found && found !== primaryDetected) return found
  return null
}

export default function ColumnMapper({ filename, headers, rawRows, onConfirm, onSkip, onBack }) {
  const detected = detectMapping(headers, rawRows)

  const [mapDate,          setMapDate]          = useState(detected.datetime || detected.date || '')
  const [mapTime,          setMapTime]          = useState(detected.time     || NONE)
  const [mapAmount,        setMapAmount]        = useState(detected.amount || '')
  const [mapPayer,         setMapPayer]         = useState(detected.payer  || NONE)
  const [mapPayerFallback, setMapPayerFallback] = useState(detectFallback('payer', headers, detected.payer) || NONE)
  const [mapPayee,         setMapPayee]         = useState(detected.payee  || NONE)
  const [mapPayeeFallback, setMapPayeeFallback] = useState(detectFallback('payee', headers, detected.payee) || NONE)
  const [showCols, setShowCols] = useState(false)

  const dateHasTime = mapDate
    ? rawRows.slice(0, 5).some(r => r[mapDate] && /\d{1,2}:\d{2}/.test(String(r[mapDate])))
    : false

  const allRequiredFound = detected.date && detected.amount

  const previewRows = rawRows.slice(0, 3)

  const getPreviewCols = () => {
    const cols = []
    if (mapDate) cols.push({
      label: dateHasTime ? 'Date Time' : 'Date',
      fn: r => { const raw = r[mapDate]; const d = parseDate(raw); return d ? fmtDatetime(d) : String(raw || '') }
    })
    if (mapAmount) cols.push({ label: 'Amount', fn: r => String(r[mapAmount] || '') })
    const payerCol = mapPayer !== NONE ? mapPayer : null
    const payerFb  = mapPayerFallback !== NONE ? mapPayerFallback : null
    if (payerCol || payerFb) {
      const lbl = payerCol && payerFb ? `Payer (${payerCol} → ${payerFb})` : `Payer (${payerCol || payerFb})`
      cols.push({ label: lbl, fn: r => (payerCol ? String(r[payerCol] || '').trim() : '') || (payerFb ? String(r[payerFb] || '').trim() : '') || 'Unknown' })
    }
    const payeeCol = mapPayee !== NONE ? mapPayee : null
    const payeeFb  = mapPayeeFallback !== NONE ? mapPayeeFallback : null
    if (payeeCol || payeeFb) {
      const lbl = payeeCol && payeeFb ? `Payee (${payeeCol} → ${payeeFb})` : `Payee (${payeeCol || payeeFb})`
      cols.push({ label: lbl, fn: r => (payeeCol ? String(r[payeeCol] || '').trim() : '') || (payeeFb ? String(r[payeeFb] || '').trim() : '') || 'Unknown' })
    }
    return cols
  }

  const handleConfirm = () => {
    if (!mapDate || !mapAmount) return
    onConfirm({
      date:           mapDate,
      time:           mapTime           === NONE ? null : mapTime,
      amount:         mapAmount,
      payer:          mapPayer          === NONE ? null : mapPayer,
      payer_fallback: mapPayerFallback  === NONE ? null : mapPayerFallback,
      payee:          mapPayee          === NONE ? null : mapPayee,
      payee_fallback: mapPayeeFallback  === NONE ? null : mapPayeeFallback,
    })
  }

  const previewCols = getPreviewCols()
  const showPreview = mapDate || mapAmount

  const chipFor = (field, val, isRequired) => {
    if (val) return (
      <span key={field} className="colmap-chip colmap-chip-found">
        <span className="chip-check">✓</span>
        <span className="chip-field">{field[0].toUpperCase() + field.slice(1)}</span>
        <span className="chip-arrow">→</span>
        <span className="chip-col">{val}</span>
      </span>
    )
    return (
      <span key={field} className={`colmap-chip ${isRequired ? 'colmap-chip-missing' : 'colmap-chip-optional'}`}>
        <span className="chip-check">✗</span>
        <span className="chip-field">{field[0].toUpperCase() + field.slice(1)}</span>
        {isRequired ? <span className="chip-required">required</span> : <span className="chip-opt-label">optional</span>}
      </span>
    )
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-box wide">
        <div className="modal-title">
          {allRequiredFound && detected.payer && detected.payee ? '✅ Column Mapping Confirmed' : '🗂️ Map Your Columns'}
        </div>

        <div className="colmap-file-subtitle">
          <div className="colmap-file-info">
            <span className="colmap-filename">📄 {filename}</span>
            <span className="colmap-col-count">{headers.length} columns detected</span>
          </div>
          <div className="colmap-status-chips">
            {chipFor('date',   detected.date,   true)}
            {chipFor('amount', detected.amount, true)}
            {chipFor('payer',  detected.payer,  false)}
            {chipFor('payee',  detected.payee,  false)}
          </div>
        </div>

        {/* Collapsible column list */}
        <div className="colmap-cols-wrap">
          <button className="colmap-cols-toggle" onClick={() => setShowCols(v => !v)}>
            {showCols ? `▼ Hide columns` : `▶ Show all ${headers.length} columns in file`}
          </button>
          {showCols && (
            <div className="colmap-cols-list">
              {headers.map(h => <span key={h} className="colmap-col-pill">{h}</span>)}
            </div>
          )}
        </div>

        {/* Field rows */}
        <div className="colmap-fields-list">
          {/* Date */}
          <div className="colmap-field-row">
            <div className="colmap-field-meta">
              <span className="colmap-field-icon">📅</span>
              <div>
                <div className="colmap-field-name">{dateHasTime ? 'Date Time' : 'Date'} <span className="colmap-req-badge">Required</span></div>
                <div className="colmap-field-desc">Prefer a DateTime column over date-only when available</div>
              </div>
            </div>
            <select
              className="modal-select colmap-select"
              value={mapDate}
              onChange={e => setMapDate(e.target.value)}
              style={{ borderColor: mapDate ? 'var(--green)' : 'var(--red)' }}
            >
              {!mapDate && <option value="">— Select column —</option>}
              {headers.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>

          {/* Time — optional */}
          <div className="colmap-field-row">
            <div className="colmap-field-meta">
              <span className="colmap-field-icon">🕐</span>
              <div>
                <div className="colmap-field-name">Time — separate column only <span style={{ fontSize: '0.65rem', color: 'var(--muted)', marginLeft: 4 }}>optional</span></div>
                <div className="colmap-field-desc">Skip if Date already includes the time</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
              <select
                className="modal-select colmap-select"
                value={mapTime}
                onChange={e => setMapTime(e.target.value)}
                style={{ borderColor: mapTime !== NONE ? 'var(--accent2)' : 'var(--border)' }}
              >
                <option value={NONE}>{NONE}</option>
                {headers.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              {mapTime !== NONE && mapDate && (() => {
                const exRow = rawRows[0]
                if (!exRow) return null
                const dv = String(exRow[mapDate] || '').trim()
                const tv = String(exRow[mapTime] || '').trim()
                if (!dv || !tv) return null
                return (
                  <div style={{ fontSize: '0.7rem', color: 'var(--accent2)', padding: '4px 8px', background: 'rgba(124,92,191,0.1)', borderRadius: 6 }}>
                    e.g. <code>{dv}</code> + <code>{tv}</code> → <code>{dv} {tv}</code>
                  </div>
                )
              })()}
            </div>
          </div>

          {/* Amount */}
          <div className="colmap-field-row">
            <div className="colmap-field-meta">
              <span className="colmap-field-icon">💰</span>
              <div>
                <div className="colmap-field-name">Amount <span className="colmap-req-badge">Required</span></div>
                <div className="colmap-field-desc">+ve = income · −ve = expense</div>
              </div>
            </div>
            <select
              className="modal-select colmap-select"
              value={mapAmount}
              onChange={e => setMapAmount(e.target.value)}
              style={{ borderColor: mapAmount ? 'var(--green)' : 'var(--red)' }}
            >
              {!detected.amount && <option value="">— Select column —</option>}
              {headers.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>

          <div className="colmap-divider">Optional — leave blank to skip</div>

          {/* Payer */}
          <div className="colmap-field-row colmap-field-row-dual">
            <div className="colmap-field-meta">
              <span className="colmap-field-icon">🏦</span>
              <div>
                <div className="colmap-field-name">Payer</div>
                <div className="colmap-field-desc">Who sent the money</div>
              </div>
            </div>
            <div className="colmap-dual-selects">
              <div className="colmap-dual-select-wrap">
                <label className="colmap-dual-label">Primary</label>
                <select className="modal-select" value={mapPayer} onChange={e => setMapPayer(e.target.value)}
                  style={{ borderColor: mapPayer !== NONE ? 'var(--green)' : 'var(--border)' }}>
                  <option value={NONE}>{NONE}</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div className="colmap-dual-divider">or if blank →</div>
              <div className="colmap-dual-select-wrap">
                <label className="colmap-dual-label">Fallback</label>
                <select className="modal-select" value={mapPayerFallback} onChange={e => setMapPayerFallback(e.target.value)}
                  style={{ borderColor: mapPayerFallback !== NONE ? 'var(--accent2)' : 'var(--border)' }}>
                  <option value={NONE}>{NONE}</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Payee */}
          <div className="colmap-field-row colmap-field-row-dual">
            <div className="colmap-field-meta">
              <span className="colmap-field-icon">🏷️</span>
              <div>
                <div className="colmap-field-name">Payee</div>
                <div className="colmap-field-desc">Who received the money</div>
              </div>
            </div>
            <div className="colmap-dual-selects">
              <div className="colmap-dual-select-wrap">
                <label className="colmap-dual-label">Primary</label>
                <select className="modal-select" value={mapPayee} onChange={e => setMapPayee(e.target.value)}
                  style={{ borderColor: mapPayee !== NONE ? 'var(--green)' : 'var(--border)' }}>
                  <option value={NONE}>{NONE}</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div className="colmap-dual-divider">or if blank →</div>
              <div className="colmap-dual-select-wrap">
                <label className="colmap-dual-label">Fallback</label>
                <select className="modal-select" value={mapPayeeFallback} onChange={e => setMapPayeeFallback(e.target.value)}
                  style={{ borderColor: mapPayeeFallback !== NONE ? 'var(--accent2)' : 'var(--border)' }}>
                  <option value={NONE}>{NONE}</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Live preview */}
        {showPreview && previewCols.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <div className="colmap-preview-header">
              <span>👁 Preview</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>First 3 rows with your mapping</span>
            </div>
            <div className="review-table-wrap" style={{ maxHeight: 160 }}>
              <table className="review-table">
                <thead><tr>{previewCols.map(c => <th key={c.label}>{c.label}</th>)}</tr></thead>
                <tbody>
                  {previewRows.map((r, i) => (
                    <tr key={i}>{previewCols.map(c => <td key={c.label}>{c.fn(r)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onBack}>← Back</button>
          <button className="btn btn-ghost" onClick={onSkip}>Skip File</button>
          <button
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={!mapDate || !mapAmount}
          >
            ✓ Continue
          </button>
        </div>
      </div>
    </div>
  )
}
