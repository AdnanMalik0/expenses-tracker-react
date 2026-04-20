import { useState, useCallback } from 'react'
import { useTransactions, dedupAnalysis } from './hooks/useTransactions'
import { useExclusions } from './hooks/useExclusions'
import { useFilters } from './hooks/useFilters'
import { parseCSVRaw, parseExcelRaw } from './utils/parseFile'
import { normalizeRowMapped } from './utils/normalizeRow'
import UploadZone from './components/UploadZone/UploadZone'
import CurrencyPicker from './components/modals/CurrencyPicker'
import ColumnMapper from './components/modals/ColumnMapper'
import ExclusionReview from './components/modals/ExclusionReview'
import Header from './components/Header/Header'
import Dashboard from './components/dashboard/Dashboard'

const STAGE = { UPLOAD: 'upload', CURRENCY: 'currency', COLMAP: 'colmap', REVIEW: 'review', DASHBOARD: 'dashboard' }

export default function App() {
  const [stage,    setStage]    = useState(STAGE.UPLOAD)
  const [currency, setCurrency] = useState({ symbol: '£', code: 'GBP', name: 'British Pound', flag: '🇬🇧' })

  // Files queued for processing
  const [rawFiles,      setRawFiles]      = useState([])  // File[]
  const [fileIdx,       setFileIdx]       = useState(0)   // which file is in the mapper
  const [currentParsed, setCurrentParsed] = useState(null) // { name, headers, rawRows }
  // Accumulates normalized file batches: [{ name, rows }]
  const [batchFiles,    setBatchFiles]    = useState([])
  // Flat normalized rows for exclusion review
  const [batchRows,     setBatchRows]     = useState([])
  const [batchDeduped,  setBatchDeduped]  = useState(null)

  const [drawerOpen, setDrawerOpen] = useState(false)

  const { allData, loadedFiles, addFile, removeFile, reset: resetTxns } = useTransactions()
  const { excludedKeys, toggleExclusion, bulkExclude, reset: resetExcl } = useExclusions()
  const filters = useFilters(allData, excludedKeys)

  // ── Parse a single file and advance to the column mapper ────────
  const parseAndShowMapper = useCallback(async (files, idx) => {
    if (idx >= files.length) return false // signal: no more files
    const file = files[idx]
    const name = file.name.toLowerCase()
    let result

    if (name.endsWith('.csv')) {
      result = await parseCSVRaw(file)
    } else if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
      result = await parseExcelRaw(file)
      if (result.error && !result.rows.length) {
        alert(`⚠️ Could not read "${file.name}".\n\nReason: ${result.error}\n\nTry re-saving as .xlsx.`)
        return null // skip this file
      }
    } else {
      alert(`Unsupported file: ${file.name}`)
      return null
    }
    if (!result.rows.length) return null

    setCurrentParsed({ name: file.name, headers: result.headers, rawRows: result.rows })
    setFileIdx(idx)
    setStage(STAGE.COLMAP)
    return true
  }, [])

  // Advance to the next file, or to REVIEW if done
  const advanceToNextFile = useCallback(async (files, nextIdx, nextBatchFiles, nextBatchRows) => {
    let idx = nextIdx
    while (idx < files.length) {
      const result = await parseAndShowMapper(files, idx)
      if (result === true) return    // mapper is now showing
      if (result === null) idx++     // skip bad file, try next
      else break
    }
    // All files processed — go to review (or skip if nothing parsed)
    if (!nextBatchRows.length) {
      alert('No valid data found in the selected file(s).')
      setStage(STAGE.UPLOAD)
      return
    }
    setBatchFiles(nextBatchFiles)
    setBatchRows(nextBatchRows)
    setBatchDeduped(dedupAnalysis(nextBatchRows, allData))
    setStage(STAGE.REVIEW)
  }, [parseAndShowMapper, allData])

  // ── Step 1: files picked ─────────────────────────────────────────
  const handleFiles = useCallback((files) => {
    setRawFiles(files)
    setBatchFiles([])
    setBatchRows([])
    setStage(STAGE.CURRENCY)
  }, [])

  // ── Step 2: currency confirmed ───────────────────────────────────
  const handleCurrencyConfirm = useCallback((selected) => {
    setCurrency(selected)
    advanceToNextFile(rawFiles, 0, [], [])
  }, [rawFiles, advanceToNextFile])

  const handleCurrencyCancel = useCallback(() => {
    setRawFiles([]); setStage(STAGE.UPLOAD)
  }, [])

  // ── Step 3: column mapper ────────────────────────────────────────
  const handleColMapConfirm = useCallback((mapping) => {
    const { name, rawRows } = currentParsed
    const rows = rawRows.map(obj => normalizeRowMapped(obj, mapping)).filter(Boolean)
    const newBatchFiles = rows.length ? [...batchFiles, { name, rows }] : batchFiles
    const newBatchRows  = [...batchRows, ...rows]
    setBatchFiles(newBatchFiles)
    setBatchRows(newBatchRows)
    advanceToNextFile(rawFiles, fileIdx + 1, newBatchFiles, newBatchRows)
  }, [currentParsed, batchFiles, batchRows, rawFiles, fileIdx, advanceToNextFile])

  const handleColMapSkip = useCallback(() => {
    advanceToNextFile(rawFiles, fileIdx + 1, batchFiles, batchRows)
  }, [rawFiles, fileIdx, batchFiles, batchRows, advanceToNextFile])

  const handleColMapBack = useCallback(() => {
    setStage(STAGE.CURRENCY)
  }, [])

  // ── Step 4: exclusion review ─────────────────────────────────────
  const handleReviewConfirm = useCallback((newExcluded) => {
    if (newExcluded.size) bulkExclude([...newExcluded], true)
    batchFiles.forEach(({ name, rows }) => addFile(name, rows))
    setRawFiles([]); setBatchFiles([]); setBatchRows([]); setBatchDeduped(null); setCurrentParsed(null)
    setStage(STAGE.DASHBOARD)
  }, [batchFiles, addFile, bulkExclude])

  const handleReviewBack = useCallback(() => {
    // Restart the mapper from the first file in this batch
    setBatchFiles([]); setBatchRows([])
    advanceToNextFile(rawFiles, 0, [], [])
  }, [rawFiles, advanceToNextFile])

  // ── Reset ────────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    resetTxns(); resetExcl(); filters.resetFilters()
    setRawFiles([]); setBatchFiles([]); setBatchRows([]); setBatchDeduped(null); setCurrentParsed(null)
    setStage(STAGE.UPLOAD)
  }, [resetTxns, resetExcl, filters])

  const dashboardState = {
    allData,
    filteredData: filters.filteredData,
    loadedFiles,
    excludedKeys,
    toggleExclusion,
    bulkExclude,
    dateRange:    filters.dateRange,
    setDateRange: filters.setDateRange,
    currentBin:   filters.currentBin,
    setCurrentBin:filters.setCurrentBin,
    activePayees: filters.activePayees,
    togglePayee:  filters.togglePayee,
    selectAllPayees: filters.selectAllPayees,
    currency,
    drawerOpen,
    onOpenDrawer:  () => setDrawerOpen(true),
    onCloseDrawer: () => setDrawerOpen(false),
    onRemoveFile: removeFile,
    onAddFiles:   () => setStage(STAGE.UPLOAD),
    onReset:      handleReset,
  }

  const showHeader = stage === STAGE.DASHBOARD

  return (
    <>
      {showHeader && (
        <Header
          loadedFiles={loadedFiles}
          allDataCount={allData.length}
          excludedCount={excludedKeys.size}
          onAddFiles={() => setStage(STAGE.UPLOAD)}
          drawerOpen={drawerOpen}
          onOpenDrawer={() => setDrawerOpen(true)}
          onCloseDrawer={() => setDrawerOpen(false)}
          onReset={handleReset}
        />
      )}

      {stage === STAGE.UPLOAD && (
        <UploadZone
          onFiles={handleFiles}
          onCancel={allData.length > 0 ? () => setStage(STAGE.DASHBOARD) : undefined}
        />
      )}

      {stage === STAGE.CURRENCY && (
        <CurrencyPicker onConfirm={handleCurrencyConfirm} onCancel={handleCurrencyCancel} />
      )}

      {stage === STAGE.COLMAP && currentParsed && (
        <ColumnMapper
          filename={currentParsed.name}
          headers={currentParsed.headers}
          rawRows={currentParsed.rawRows}
          onConfirm={handleColMapConfirm}
          onSkip={handleColMapSkip}
          onBack={handleColMapBack}
        />
      )}

      {stage === STAGE.REVIEW && (
        <ExclusionReview
          rows={batchDeduped?.kept ?? batchRows}
          autoDropped={batchDeduped?.autoDropped ?? []}
          flagged={batchDeduped?.flagged ?? []}
          excludedKeys={excludedKeys}
          currencySymbol={currency.symbol}
          onConfirm={handleReviewConfirm}
          onBack={handleReviewBack}
        />
      )}

      {stage === STAGE.DASHBOARD && <Dashboard state={dashboardState} />}
    </>
  )
}
