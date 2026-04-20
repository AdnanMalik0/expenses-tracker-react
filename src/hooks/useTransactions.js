import { useState, useMemo, useCallback } from 'react'

function getBaseKey(row) {
  const d = row.date
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}|${row.amount}|${row.payer}|${row.payee}`
}

// existingRows = already-loaded allData (empty on first upload)
export function dedupAnalysis(newRows, existingRows = []) {
  // Tag so we can distinguish new vs already-loaded rows
  const tagged = [
    ...existingRows.map(r => ({ ...r, _isExisting: true })),
    ...newRows.map(r => ({ ...r, _isExisting: false })),
  ]

  // Pass 1: group by exact _key
  const byKey = new Map()
  for (const r of tagged) {
    const list = byKey.get(r._key)
    if (list) list.push(r)
    else byKey.set(r._key, [r])
  }
  const autoDropped = []
  const primaries = []
  for (const [, group] of byKey) {
    if (group.length === 1) {
      primaries.push(group[0])
    } else if (group.every(r => r._hasTime)) {
      // All rows have timestamps and identical datetime → definitely the same transaction, safe to auto-drop
      primaries.push(group[0])
      for (let i = 1; i < group.length; i++) {
        if (!group[i]._isExisting) autoDropped.push(group[i])
      }
    } else {
      // No timestamp — two identical charges on the same day are possible, flag for user review
      primaries.push(...group)
    }
  }

  // Pass 2: near-dupe detection (same base key, different _key, any lacks time)
  const byBase = new Map()
  for (const r of primaries) {
    const bk = getBaseKey(r)
    const list = byBase.get(bk)
    if (list) list.push(r)
    else byBase.set(bk, [r])
  }
  const flagged = []
  for (const [, group] of byBase) {
    if (group.length > 1 && group.some(r => !r._hasTime) && group.some(r => !r._isExisting)) {
      flagged.push(group)
    }
  }

  // kept = new rows that are primaries (not auto-dropped, not existing)
  const kept = primaries.filter(r => !r._isExisting)
  kept.sort((a, b) => a.date - b.date)
  return { kept, autoDropped, flagged }
}

function mergeAndDedup(files) {
  const seen = new Set()
  const merged = []
  for (const f of files)
    for (const r of f.rows)
      if (!seen.has(r._key)) { seen.add(r._key); merged.push(r) }
  merged.sort((a, b) => a.date - b.date)
  return merged
}

export function useTransactions() {
  const [loadedFiles, setLoadedFiles] = useState([])

  const allData = useMemo(() => mergeAndDedup(loadedFiles), [loadedFiles])

  const addFile = useCallback((name, rows) => {
    setLoadedFiles(prev => [...prev, { name, rows }])
  }, [])

  const removeFile = useCallback((idx) => {
    setLoadedFiles(prev => prev.filter((_, i) => i !== idx))
  }, [])

  const reset = useCallback(() => {
    setLoadedFiles([])
  }, [])

  return { allData, loadedFiles, addFile, removeFile, reset }
}
