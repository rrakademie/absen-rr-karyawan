import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FiFilter } from 'react-icons/fi'
import PaginationControls from '@/components/ui/PaginationControls'
import { INITIAL_ATTENDANCES } from '@/data/demoData'
import { usePagination } from '@/hooks/usePagination'
import { getZoneLabel } from '@/utils/timezone'

function getBadgeClass(status) {
  if (
    status === 'Absen Pulang' ||
    status === 'Absen Datang' ||
    status === 'WFH' ||
    status === 'WFA'
  ) {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
  }
  if (
    status === 'Belum Absen Pulang' ||
    status === 'WFH (Menunggu Approval)' ||
    status === 'WFA (Menunggu Approval)'
  ) {
    return 'border-amber-500/30 bg-amber-500/10 text-amber-300'
  }
  if (
    status === 'Sakit' ||
    status === 'Izin' ||
    status === 'Cuti' ||
    status === 'WFH (Sedang Bekerja)' ||
    status === 'WFA (Sedang Bekerja)'
  ) {
    return 'border-sky-500/30 bg-sky-500/10 text-sky-300'
  }
  return 'border-zinc-500/30 bg-zinc-500/10 text-zinc-300'
}

export default function AttendanceRiwayat() {
  const { branch, roleConfig } = useOutletContext()
  const zoneLabel = getZoneLabel(branch.timezone)
  const [selectedMonth, setSelectedMonth] = useState('2026-12')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const roleRows = INITIAL_ATTENDANCES.filter((row) => row.role === roleConfig.key)

  const filtered = roleRows.filter((row) => {
    const matchMonth = !selectedMonth || row.date.startsWith(selectedMonth)
    const matchStatus = statusFilter === 'ALL' || row.status === statusFilter
    return matchMonth && matchStatus
  })

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    startIndex,
    paginatedItems,
    setPage,
    resetPage,
  } = usePagination(filtered, 10)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
          <FiFilter className="text-[#c9a96e]" />
          <span>
            Filter Periode &amp; Status ({branch.name} · {zoneLabel})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value)
              resetPage()
            }}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              resetPage()
            }}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
            <option value="ALL">Semua Status</option>
            <option value="Absen Datang">Absen Datang</option>
            <option value="Absen Pulang">Absen Pulang</option>
            <option value="Belum Absen Pulang">Belum Absen Pulang</option>
            {roleConfig.allowWfh && !roleConfig.isFullWfa && (
              <>
                <option value="WFH (Sedang Bekerja)">WFH (Sedang Bekerja)</option>
                <option value="WFH">WFH</option>
                <option value="WFH (Menunggu Approval)">WFH (Menunggu Approval)</option>
              </>
            )}
            {roleConfig.isFullWfa && (
              <>
                <option value="WFA (Sedang Bekerja)">WFA (Sedang Bekerja)</option>
                <option value="WFA">WFA</option>
                <option value="WFA (Menunggu Approval)">WFA (Menunggu Approval)</option>
              </>
            )}
            <option value="Sakit">Sakit</option>
            <option value="Izin">Izin</option>
            <option value="Cuti">Cuti</option>
          </select>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-3xl border border-white/[0.09] bg-[#121216]/90 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs uppercase tracking-wider text-zinc-400">
                <th className="w-14 px-4 py-4 font-semibold text-center">No</th>
                <th className="px-5 py-4 font-semibold">Tanggal</th>
                <th className="px-5 py-4 font-semibold">Mode</th>
                <th className="px-5 py-4 font-semibold">
                  {roleConfig.allowWfh ? 'Datang / Mulai Kerja' : 'Absen Datang'}
                </th>
                <th className="px-5 py-4 font-semibold">
                  {roleConfig.allowWfh ? 'Pulang / Submit Laporan' : 'Absen Pulang'}
                </th>
                <th className="px-5 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-xs text-zinc-400"
                  >
                    Tidak ada riwayat absensi yang sesuai filter.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((row, idx) => (
                  <tr key={row.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-4 py-4 text-center font-mono text-xs text-zinc-400">
                      {startIndex + idx + 1}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-zinc-200">
                      {row.date}
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-300">{row.workType}</td>
                    <td className="px-5 py-4 font-mono text-xs text-zinc-200">
                      {row.checkIn ? `${row.checkIn} ${zoneLabel}` : '-'}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-zinc-400">
                      {row.checkOut ? `${row.checkOut} ${zoneLabel}` : '-'}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getBadgeClass(
                          row.status
                        )}`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {paginatedItems.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-6 text-center text-xs text-zinc-400">
            Tidak ada riwayat absensi yang sesuai filter.
          </div>
        ) : (
          paginatedItems.map((row, idx) => (
            <div
              key={row.id}
              className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                    #{startIndex + idx + 1}
                  </span>
                  <span className="font-mono text-xs font-semibold text-white">
                    {row.date}
                  </span>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getBadgeClass(
                    row.status
                  )}`}
                >
                  {row.status}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/[0.03] p-2.5 text-[11px]">
                <div>
                  <p className="text-zinc-500">Mode</p>
                  <p className="font-medium text-zinc-200">{row.workType}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Masuk</p>
                  <p className="font-mono text-zinc-200">
                    {row.checkIn ? `${row.checkIn} ${zoneLabel}` : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">Pulang/Submit</p>
                  <p className="font-mono text-zinc-400">
                    {row.checkOut ? `${row.checkOut} ${zoneLabel}` : '-'}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <PaginationControls
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        startIndex={startIndex}
        onPageChange={setPage}
        itemLabel="riwayat"
      />
    </div>
  )
}
