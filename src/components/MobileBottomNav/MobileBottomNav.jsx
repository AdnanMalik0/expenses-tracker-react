import { useDashboard } from '../dashboard/DashboardContext'
import './MobileBottomNav.css'

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function MobileBottomNav() {
  const { drawerOpen, onOpenDrawer, onCloseDrawer, onReset } = useDashboard()

  return (
    <div id="mobile-bottom-nav">
      <button className="mob-nav-btn" onClick={() => scrollTo('spotlight-section')} title="Spotlight">
        <span className="mob-nav-icon">🔦</span>
        <span className="mob-nav-label">Spotlight</span>
      </button>
      <button className="mob-nav-btn" onClick={() => scrollTo('kpi-section')} title="Summary">
        <span className="mob-nav-icon">📊</span>
        <span className="mob-nav-label">Summary</span>
      </button>
      <button className="mob-nav-btn" onClick={() => scrollTo('charts-section')} title="Charts">
        <span className="mob-nav-icon">📈</span>
        <span className="mob-nav-label">Charts</span>
      </button>
      <button className="mob-nav-btn" onClick={drawerOpen ? onCloseDrawer : onOpenDrawer} title="Transactions">
        <span className="mob-nav-icon">🔍</span>
        <span className="mob-nav-label">Txns</span>
      </button>
      <button className="mob-nav-btn mob-nav-danger" onClick={onReset} title="Reset">
        <span className="mob-nav-icon">✕</span>
        <span className="mob-nav-label">Reset</span>
      </button>
    </div>
  )
}
