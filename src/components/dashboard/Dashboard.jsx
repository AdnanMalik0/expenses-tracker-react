import { useEffect, useState, useCallback, lazy, Suspense } from 'react'
import { DashboardContext } from './DashboardContext'
import KPIRow from './KPIRow'
import ControlBar from './ControlBar'
import TransactionDrawer from '../drawer/TransactionDrawer'
import ChartPopup from '../ChartPopup/ChartPopup'
import MobileBottomNav from '../MobileBottomNav/MobileBottomNav'
import './Dashboard.css'

const Charts          = lazy(() => import('./Charts'))
const SpotlightSection = lazy(() => import('./SpotlightSection'))

export default function Dashboard({ state }) {
  const { drawerOpen, onCloseDrawer, onOpenDrawer, excludedKeys, bulkExclude } = state

  const [popup,           setPopup]           = useState(null)
  const [drawerFilter,    setDrawerFilter]    = useState(null)
  const [spotlightOpen,   setSpotlightOpen]   = useState(false)

  useEffect(() => {
    if (drawerOpen) document.body.classList.add('drawer-open')
    else document.body.classList.remove('drawer-open')
    return () => document.body.classList.remove('drawer-open')
  }, [drawerOpen])

  const handleBarClick = useCallback((payee, txns, nativeEvent) => {
    const txnsWithExcl = txns.map(r => ({ ...r, excluded: excludedKeys.has(r._key) }))
    setPopup({ payee, txns: txnsWithExcl, nativeEvent, sym: state.currency.symbol })
  }, [excludedKeys, state.currency.symbol])

  const handlePopupExclude = useCallback((keys) => {
    bulkExclude(keys, true)
    setPopup(null)
  }, [bulkExclude])

  const handleViewInExplorer = useCallback((payeeOrSet) => {
    if (payeeOrSet instanceof Set) {
      setDrawerFilter({ field: 'payee', values: [...payeeOrSet] })
    } else {
      setDrawerFilter({ field: 'payee', value: payeeOrSet })
    }
    onOpenDrawer()
    setPopup(null)
  }, [onOpenDrawer])

  const enrichedState = { ...state, onViewInExplorer: handleViewInExplorer }

  return (
    <DashboardContext.Provider value={enrichedState}>
      <TransactionDrawer isOpen={drawerOpen} onClose={onCloseDrawer} prefilter={drawerFilter} />
      <ChartPopup
        popup={popup}
        onClose={() => setPopup(null)}
        onExclude={handlePopupExclude}
        onViewInExplorer={handleViewInExplorer}
      />
      <div id="dashboard">

        {/* Section divider — Overall Figures */}
        <div id="kpi-section" className="section-divider" style={{ marginTop: 4 }}>
          <div className="section-divider-line" />
          <div className="section-divider-label">
            <span className="divider-dot" />
            <span>Overall Figures</span>
            <span>📊</span>
            <span>All Periods Combined</span>
            <span className="divider-dot" />
          </div>
          <div className="section-divider-line" />
        </div>

        <KPIRow />
        <ControlBar />
        <div id="charts-section">
          <Suspense fallback={<div className="charts-loading">Loading charts…</div>}>
            <Charts onBarClick={handleBarClick} />
          </Suspense>
        </div>

        {/* Monthly Spotlight — accordion card */}
        <div id="spotlight-section" className="spotlight-accordion">
          <button
            className="spotlight-accordion-header"
            onClick={() => setSpotlightOpen(o => !o)}
            aria-expanded={spotlightOpen}
          >
            <span className="spotlight-accordion-title">
              <span>🗓️</span>
              <span>Monthly Spotlight</span>
              <span className="spotlight-accordion-sub">Salary Cycle · Isolated View</span>
            </span>
            <span className="spotlight-accordion-chevron">{spotlightOpen ? '▲ Hide' : '▼ Show'}</span>
          </button>
          {spotlightOpen && (
            <Suspense fallback={null}>
              <SpotlightSection onBarClick={handleBarClick} />
            </Suspense>
          )}
        </div>

      </div>
      <MobileBottomNav />
    </DashboardContext.Provider>
  )
}
