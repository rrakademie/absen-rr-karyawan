import { useState } from 'react'

/**
 * Reusable client-side pagination hook (default 10 rows per page).
 * Exposes `startIndex` so `No` column stays strictly sequential across pages & filters.
 */
export function usePagination(items = [], pageSize = 10) {
  const [page, setPage] = useState(1)

  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const currentPage = Math.min(Math.max(1, page), totalPages)
  const startIndex = (currentPage - 1) * pageSize
  const paginatedItems = items.slice(startIndex, startIndex + pageSize)

  const resetPage = () => setPage(1)

  return {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    startIndex,
    paginatedItems,
    setPage,
    resetPage,
  }
}

