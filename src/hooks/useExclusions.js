import { useState, useCallback } from 'react'

export function useExclusions() {
  const [excludedKeys, setExcludedKeys] = useState(new Set())

  const toggleExclusion = useCallback((key) => {
    setExcludedKeys(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const bulkExclude = useCallback((keys, exclude) => {
    setExcludedKeys(prev => {
      const next = new Set(prev)
      for (const k of keys) {
        if (exclude) next.add(k)
        else next.delete(k)
      }
      return next
    })
  }, [])

  const reset = useCallback(() => {
    setExcludedKeys(new Set())
  }, [])

  return { excludedKeys, toggleExclusion, bulkExclude, reset }
}
