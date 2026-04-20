import { useEffect, useRef } from 'react'
import { fmt } from '../../utils/format'
import './ChartPopup.css'

/**
 * popup = { payee, txns, nativeEvent } | null
 * onExclude(keys) — called with array of _key strings to exclude
 * onViewInExplorer(payee) — called to open drawer filtered to payee
 */
export default function ChartPopup({ popup, onClose, onExclude, onViewInExplorer }) {
  const popupRef = useRef(null)

  // Position popup near the click point (desktop only)
  useEffect(() => {
    if (!popup || !popupRef.current || window.innerWidth <= 480) return
    const el = popupRef.current
    const margin = 12
    const pw = 300, ph = 160
    let x = popup.nativeEvent.clientX + margin
    let y = popup.nativeEvent.clientY + margin
    if (x + pw > window.innerWidth)  x = popup.nativeEvent.clientX - pw - margin
    if (y + ph > window.innerHeight) y = popup.nativeEvent.clientY - ph - margin
    el.style.left   = x + 'px'
    el.style.top    = y + 'px'
    el.style.bottom = ''
  }, [popup])

  // Close on outside click
  useEffect(() => {
    if (!popup) return
    const handler = e => {
      if (popupRef.current && !popupRef.current.contains(e.target) && !e.target.closest('canvas')) {
        onClose()
      }
    }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [popup, onClose])

  if (!popup) return null

  const { payee, txns } = popup
  const total    = txns.reduce((s, r) => s + Math.abs(r.amount), 0)
  const excluded = txns.filter(r => r.excluded).length
  const included = txns.length - excluded

  return (
    <div ref={popupRef} className="chart-popup">
      <button className="chart-popup-close" onClick={onClose}>✕</button>
      <div className="chart-popup-title">{payee}</div>
      <div className="chart-popup-meta">
        <strong>{txns.length}</strong> transactions · {fmt(total, popup.sym)} this period<br />
        <strong style={{ color: 'var(--green)' }}>{included}</strong> included ·{' '}
        <strong style={{ color: 'var(--red)' }}>{excluded}</strong> already excluded
      </div>
      <div className="chart-popup-actions">
        <button
          className="btn btn-danger"
          onClick={() => { onExclude(txns.map(r => r._key)); onClose() }}
        >
          ✕ Exclude All
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => { onViewInExplorer(payee); onClose() }}
        >
          🔍 View in Explorer
        </button>
      </div>
    </div>
  )
}
