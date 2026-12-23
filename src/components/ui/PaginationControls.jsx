import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) pages.push('ellipsis-left')
  for (let p = start; p <= end; p += 1) pages.push(p)
  if (end < totalPages - 1) pages.push('ellipsis-right')
  pages.push(totalPages)

  return pages
}

export default function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize = 10,
  startIndex,
  onPageChange,
  itemLabel = 'data',
}) {
  const startNum = totalItems === 0 ? 0 : startIndex + 1
  const endNum = Math.min(startIndex + pageSize, totalItems)
  const pageNumbers = buildPageNumbers(currentPage, totalPages)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 px-4 py-3 text-xs text-zinc-400 backdrop-blur-xl">
      <p>
        Menampilkan{' '}
        <span className="font-mono font-semibold text-zinc-200">
          {startNum}–{endNum}
        </span>{' '}
        dari{' '}
        <span className="font-mono font-semibold text-[#e3c998]">
          {totalItems}
        </span>{' '}
        {itemLabel}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Halaman sebelumnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-[#c9a96e]/50 hover:text-[#e3c998] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
        >
          <FiChevronLeft size={15} />
        </button>

        {pageNumbers.map((item) =>
          typeof item === 'string' ? (
            <span key={item} className="px-1.5 font-mono text-zinc-500">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-mono text-xs font-semibold transition cursor-pointer ${
                item === currentPage
                  ? 'border-[#c9a96e] bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c]'
                  : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-[#c9a96e]/50 hover:text-[#e3c998]'
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label="Halaman berikutnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-[#c9a96e]/50 hover:text-[#e3c998] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
        >
          <FiChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}

