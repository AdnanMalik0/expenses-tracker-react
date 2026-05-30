import { useEffect } from 'react'
import './UserGuide.css'

const SECTIONS = [
  {
    title: '🚀 Getting Started',
    items: [
      'Upload one or more CSV or Excel files — any bank format works.',
      'Map your columns (Date, Amount, Payer, Payee) — most files are auto-detected.',
      'Review and exclude internal transfers or flagged duplicates before loading.',
    ],
  },
  {
    title: '📊 Dashboard',
    items: [
      'The date slider narrows all charts and KPIs to a specific range.',
      'Bin buttons (Salary / Month / Quarter / Year) change how bars are grouped.',
      'Click any bar or doughnut slice to see transactions and exclude a payee.',
    ],
  },
  {
    title: '🔦 Monthly Spotlight',
    items: [
      'Isolated from the global filter — always shows a complete period.',
      'Pick a calendar month; use ◀ ▶ arrows to step between months.',
      'Drag the pan slider to shift the view within a period.',
      'Exclude individual transactions using the ✕ toggle in the transaction list.',
    ],
  },
  {
    title: '🔍 Transaction Explorer',
    items: [
      'Search by Any field, Payee, Payer, Amount, or Date.',
      'Add multiple filter pills — toggle AND / OR logic between them.',
      'Toggle any row to exclude it from all charts and KPIs.',
      'Export filtered results as CSV.',
    ],
  },
  {
    title: '📊 Payee Lookup',
    items: [
      'Open via the "📊 Payee Lookup" button inside the Breakdown card.',
      'Select one or more payees to see spend stats and a monthly chart.',
      '"View in Explorer" opens the drawer pre-filtered to your selection.',
    ],
  },
  {
    title: '🔄 Data Integrity',
    items: [
      'Exact duplicates (same key across files) are removed silently — shown in a collapsible tray.',
      'Near-duplicates (same date / amount / payee but different timestamp formats) are flagged in yellow for your review.',
      'Use a DateTime column (with time) in your bank export for the most accurate deduplication.',
    ],
  },
]

export default function UserGuide({ isOpen, onClose, fullscreen = false }) {
  useEffect(() => {
    if (!isOpen) return
    const handler = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  return (
    <>
      {isOpen && <div className="ug-backdrop" onClick={onClose} />}
      <div className={`ug-panel ${isOpen ? 'open' : ''} ${fullscreen ? 'ug-full' : ''}`}>
        <div className="ug-header">
          <span className="ug-title">User Guide</span>
          <button className="ug-close" onClick={onClose} title="Close">✕</button>
        </div>
        <div className="ug-body">
          {SECTIONS.map(s => (
            <div key={s.title} className="ug-section">
              <div className="ug-section-title">{s.title}</div>
              <ul className="ug-list">
                {s.items.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
