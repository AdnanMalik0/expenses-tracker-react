import { useState } from 'react'
import MasarifLogo from '../MasarifLogo/MasarifLogo'
import UserGuide from '../UserGuide/UserGuide'
import './Header.css'

export default function Header({ loadedFiles, allDataCount, excludedCount, onAddFiles, onOpenDrawer, onCloseDrawer, drawerOpen, onReset }) {
  const [guideOpen, setGuideOpen] = useState(false)
  const fileLabel = loadedFiles.length
    ? `${loadedFiles.length} file${loadedFiles.length !== 1 ? 's' : ''} · ${allDataCount} txns`
    : 'No files loaded'

  return (
    <>
      <header className="app-header">
        <MasarifLogo size="md" />

        <div className="header-right">
          <span className="file-count-badge">{fileLabel}</span>

          {loadedFiles.length > 0 && (
            <div className="header-actions">
              <button className="btn btn-ghost header-btn" onClick={onAddFiles}>＋ Add Files</button>
              <button className="btn btn-ghost header-btn hide-on-tablet" onClick={drawerOpen ? onCloseDrawer : onOpenDrawer}>
                🔍 Transactions
                {excludedCount > 0 && <span className="txn-btn-badge">{excludedCount} excl.</span>}
              </button>
              <button className="btn btn-danger header-btn" onClick={onReset}>
                <span className="reset-label-full">✕ Reset</span>
                <span className="reset-label-short">✕</span>
              </button>
            </div>
          )}

          <button className="btn btn-ghost header-btn header-guide-btn" onClick={() => setGuideOpen(v => !v)} title="User Guide">?</button>
        </div>
      </header>

      <UserGuide isOpen={guideOpen} onClose={() => setGuideOpen(false)} />
    </>
  )
}
