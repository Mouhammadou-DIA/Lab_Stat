import { useState, useCallback } from 'react'

export function useFilters(initial = {}) {
  const [filters, setFilters] = useState(initial)

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }))
  }, [])

  const resetFilters = useCallback(() => setFilters(initial), [initial])

  const activeCount = Object.values(filters).filter(Boolean).length

  return { filters, setFilter, resetFilters, activeCount }
}
