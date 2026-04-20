import { useEffect, useRef } from 'react'
import noUiSlider from 'nouislider'
import 'nouislider/dist/nouislider.css'
import { fmtDate } from '../../utils/format'
import { useDashboard } from './DashboardContext'
import './ControlBar.css'

const BINS = [
  { key: 'salary',  label: 'Salary Cycle' },
  { key: 'month',   label: 'Calendar Month' },
  { key: 'quarter', label: 'Quarter' },
  { key: 'year',    label: 'Year' },
]

const BIN_NOTES = {
  salary:  '📅 25th → 24th salary cycle',
  month:   '📅 Calendar month (1st → last)',
  quarter: '📅 Quarterly view',
  year:    '📅 Annual view',
}

export default function ControlBar() {
  const { allData, loadedFiles, dateRange, setDateRange, currentBin, setCurrentBin, onRemoveFile } = useDashboard()
  const sliderRef = useRef(null)
  const instanceRef = useRef(null)
  const isInternalUpdate = useRef(false)

  // Build / rebuild slider when allData changes
  useEffect(() => {
    if (!allData.length || !sliderRef.current) return

    const dates = allData.map(r => r.date.getTime())
    const min = Math.min(...dates)
    const max = Math.max(...dates)

    if (instanceRef.current) instanceRef.current.destroy()

    instanceRef.current = noUiSlider.create(sliderRef.current, {
      start: [min, max],
      range: { min, max },
      connect: true,
      step: 86400000,
    })

    instanceRef.current.on('change', (vals) => {
      setDateRange([+vals[0], +vals[1]])
    })

    isInternalUpdate.current = true
    setDateRange([min, max])

    return () => { instanceRef.current?.destroy(); instanceRef.current = null }
  }, [allData]) // eslint-disable-line react-hooks/exhaustive-deps

  const fromDate = dateRange[0] ? fmtDate(new Date(dateRange[0])) : '—'
  const toDate   = dateRange[1] ? fmtDate(new Date(dateRange[1])) : '—'
  const days     = dateRange[0] && dateRange[1]
    ? Math.round((dateRange[1] - dateRange[0]) / 86400000)
    : 0

  return (
    <div className="control-bar section-gap">
      <div className="control-bar-header">
        <div className="control-bar-title">🎛️ Global Filters &amp; Period</div>
        <div className="file-pill-list">
          {loadedFiles.map((f, i) => (
            <div key={i} className="file-pill">
              📄 {f.name}
              <span className="remove-file" onClick={() => onRemoveFile(i)}>✕</span>
            </div>
          ))}
        </div>
      </div>

      {/* Date range slider */}
      <div className="slider-section">
        <div className="slider-labels">
          <span>Date Range</span>
          <span>{days} days</span>
        </div>
        <div id="date-slider" ref={sliderRef} />
        <div className="slider-values">
          <span>{fromDate}</span>
          <span>{toDate}</span>
        </div>
      </div>

      {/* Bin selector */}
      <div className="bin-section">
        <span className="bin-label">Period Bin:</span>
        <div className="bin-toggle">
          {BINS.map(b => (
            <button
              key={b.key}
              className={`bin-btn${currentBin === b.key ? ' active' : ''}`}
              onClick={() => setCurrentBin(b.key)}
            >
              {b.label}
            </button>
          ))}
        </div>
        <span className="salary-cycle-note">{BIN_NOTES[currentBin]}</span>
      </div>
    </div>
  )
}
