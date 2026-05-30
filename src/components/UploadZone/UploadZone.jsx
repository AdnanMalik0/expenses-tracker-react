import { useRef, useState } from 'react'
import MasarifLogo from '../MasarifLogo/MasarifLogo'
import UserGuide from '../UserGuide/UserGuide'
import './UploadZone.css'

export default function UploadZone({ onFiles, onCancel }) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)

  const trigger = () => setTimeout(() => inputRef.current?.click(), 10)

  const handleFiles = (files) => {
    if (files?.length) onFiles(Array.from(files))
  }

  return (
    <div className="upload-zone-page">
      <div
        className={`upload-card${dragOver ? ' drag-over' : ''}`}
        onClick={trigger}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files) }}
      >
        <button
          className="upload-guide-btn"
          onClick={e => { e.stopPropagation(); setGuideOpen(v => !v) }}
          title="User Guide"
        >?</button>

        <div className="upload-logo-wrap">
          <MasarifLogo size="lg" />
        </div>
        <h2>Drop your files here</h2>
        <p>
          Upload one or multiple CSV or Excel files.<br />
          Duplicates are automatically removed.<br />
          Expected columns: <strong>Date, Amount, Payer, Payee</strong>
        </p>
        <button className="btn btn-primary" onClick={e => { e.stopPropagation(); trigger() }}>
          📁 Choose Files
        </button>
        {onCancel && (
          <button className="btn btn-ghost upload-cancel-btn" onClick={e => { e.stopPropagation(); onCancel() }}>
            ← Back to Dashboard
          </button>
        )}
        <div className="upload-info-row" onClick={e => e.stopPropagation()}>
          <div className="format-tags">
            <span className="tag">.csv</span>
            <span className="tag">.xlsx</span>
            <span className="tag">.xls</span>
            <span className="tag">Multi-file</span>
            <span className="tag">Auto dedup</span>
          </div>
        </div>
        <p className="upload-credit">Designed by Adnan Tawheed</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".csv,.xlsx,.xls"
        style={{ display: 'none' }}
        onChange={e => handleFiles(e.target.files)}
      />

      <UserGuide isOpen={guideOpen} onClose={() => setGuideOpen(false)} fullscreen />
    </div>
  )
}
