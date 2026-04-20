import { useState, useEffect, useCallback, useRef } from 'react'

export function useFilters(allData, excludedKeys) {
  const [dateRange, setDateRange] = useState([null, null])
  const [currentBin, setCurrentBin] = useState('salary')
  const [filteredData, setFilteredData] = useState([])
  const [activePayees, setActivePayees] = useState(new Set())

  // Tracks payees the user has explicitly deselected — these won't be auto-added back
  const manuallyDeselected = useRef(new Set())

  // Recompute filteredData whenever allData, dateRange, or excludedKeys change
  useEffect(() => {
    if (!allData.length) { setFilteredData([]); return }

    const [from, to] = dateRange
    const fromDate = from ? new Date(from) : new Date(allData[0].date)
    const toDate = to ? new Date(to) : new Date(allData[allData.length - 1].date)
    toDate.setHours(23, 59, 59, 999)

    const filtered = allData.filter(
      r => r.date >= fromDate && r.date <= toDate && !excludedKeys.has(r._key)
    )
    setFilteredData(filtered)
  }, [allData, dateRange, excludedKeys])

  // Sync activePayees as filteredData changes
  useEffect(() => {
    const payees = [...new Set(filteredData.filter(r => r.amount < 0).map(r => r.payee))]
    const payeeSet = new Set(payees)

    setActivePayees(prev => {
      const next = new Set(prev)

      // Remove payees no longer in filteredData
      for (const p of next) {
        if (!payeeSet.has(p)) next.delete(p)
      }

      // Add new payees not previously seen, unless manually deselected
      for (const p of payees) {
        if (!next.has(p) && !manuallyDeselected.current.has(p)) next.add(p)
      }

      return next
    })
  }, [filteredData])

  const togglePayee = useCallback((payee) => {
    setActivePayees(prev => {
      const next = new Set(prev)
      if (next.has(payee)) {
        next.delete(payee)
        manuallyDeselected.current.add(payee)
      } else {
        next.add(payee)
        manuallyDeselected.current.delete(payee)
      }
      return next
    })
  }, [])

  const selectAllPayees = useCallback((payees) => {
    manuallyDeselected.current.clear()
    setActivePayees(new Set(payees))
  }, [])

  const resetFilters = useCallback(() => {
    setDateRange([null, null])
    setCurrentBin('salary')
    setActivePayees(new Set())
    manuallyDeselected.current = new Set()
  }, [])

  // Initialize dateRange when allData first loads
  useEffect(() => {
    if (allData.length && dateRange[0] === null) {
      setDateRange([allData[0].date.getTime(), allData[allData.length - 1].date.getTime()])
    }
  }, [allData]) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    filteredData,
    dateRange,
    setDateRange,
    currentBin,
    setCurrentBin,
    activePayees,
    togglePayee,
    selectAllPayees,
    resetFilters,
  }
}
