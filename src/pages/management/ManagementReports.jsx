import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { FiDownload, FiFileText, FiFilter } from 'react-icons/fi'
import Swal from 'sweetalert2'
import PaginationControls from '@/components/ui/PaginationControls'
import { BRANCH_OPTIONS, ROLE_CONFIG } from '@/data/rolesConfig'
import { usePagination } from '@/hooks/usePagination'
import api from '@/utils/axios'

export default function ManagementReports() {
  const { roleConfig } = useOutletContext()
  const [branchFilter, setBranchFilter] = useState('ALL')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [month, setMonth] = useState('2026-12')
  const [summaryRows, setSummaryRows] = useState([])

  const hasMultiRoleScope = roleConfig.scopeRoles.length > 1

  useEffect(() => {
    let active = true
    api
      .get('/management/reports', {
        params: { month, branch: branchFilter, role: roleFilter },
      })
      .then(({ data }) => {
        if (active) setSummaryRows(data?.reports || [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [month, branchFilter, roleFilter])

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    startIndex,
    paginatedItems,
    setPage,
    resetPage,
  } = usePagination(summaryRows, 10)

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' })
    doc.setFontSize(15)
    doc.text(`Laporan Kehadiran (${roleConfig.label}) — Rudi Russel Akademie`, 14, 16)
    doc.setFontSize(10)
    doc.text(
      `Periode: ${month} | Cabang: ${branchFilter} | Role: ${roleFilter} | Pemantau: ${roleConfig.key}`,
      14,
      23
    )

    const headers = [
      'No',
      'Nama',
      ...(hasMultiRoleScope ? ['Role'] : []),
      'Cabang & Zona',
      'WFO',
      'Belum Pulang',
      ...(roleConfig.supportsWfh ? ['WFH / WFA'] : []),
      'Sakit',
      'Izin',
      'Cuti',
    ]

    const body = summaryRows.map((r, idx) => [
      idx + 1,
      r.fullName,
      ...(hasMultiRoleScope ? [r.role] : []),
      r.branch,
      r.wfoComplete,
      r.incomplete,
      ...(roleConfig.supportsWfh ? [r.wfh] : []),
      r.sakit,
      r.izin,
      r.cuti,
    ])

    autoTable(doc, {
      startY: 29,
      head: [headers],
      body,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [20, 20, 24], textColor: [227, 201, 152] },
    })

    doc.save(`laporan-absensi-${roleConfig.key}-${month}.pdf`)
  }

  const handleExportExcel = async () => {
    try {
      const response = await api.get('/management/reports/export/excel', {
        params: { month, branch: branchFilter, role: roleFilter },
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `rekap-absensi-${roleConfig.key}-${month}.xlsx`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Export Excel',
        text: err.response?.data?.message || 'Tidak dapat mengunduh file Excel.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <FiFilter className="text-[#c9a96e]" size={15} />
          <input
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value)
              resetPage()
            }}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          />
          {hasMultiRoleScope && (
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value)
                resetPage()
              }}
              className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
            >
              <option value="ALL">Semua Role</option>
              {roleConfig.scopeRoles.map((rKey) => (
                <option key={rKey} value={rKey}>
                  {ROLE_CONFIG[rKey]?.label || rKey}
                </option>
              ))}
            </select>
          )}
          <select
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value)
              resetPage()
            }}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
            <option value="ALL">Semua Cabang</option>
            {BRANCH_OPTIONS.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex w-full sm:w-auto flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 cursor-pointer"
          >
            <FiDownload size={14} />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-2.5 text-xs font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer"
          >
            <FiFileText size={14} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-3xl border border-white/[0.09] bg-[#121216]/90 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="w-12 px-3 py-4 font-semibold text-center">No</th>
                <th className="px-5 py-4 font-semibold">Nama</th>
                {hasMultiRoleScope && <th className="px-4 py-4 font-semibold">Role</th>}
                <th className="px-4 py-4 font-semibold">Cabang &amp; Zona</th>
                <th className="px-3 py-4 font-semibold text-center">WFO</th>
                <th className="px-3 py-4 font-semibold text-center">
                  Belum Pulang
                </th>
                {roleConfig.supportsWfh && (
                  <th className="px-3 py-4 font-semibold text-center">WFH / WFA</th>
                )}
                <th className="px-3 py-4 font-semibold text-center">Sakit</th>
                <th className="px-3 py-4 font-semibold text-center">Izin</th>
                <th className="px-3 py-4 font-semibold text-center">Cuti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      8 +
                      (hasMultiRoleScope ? 1 : 0) +
                      (roleConfig.supportsWfh ? 1 : 0)
                    }
                    className="px-5 py-8 text-center text-xs text-zinc-400"
                  >
                    Tidak ada data rekap yang sesuai filter.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-4 text-center font-mono text-xs text-zinc-400">
                      {startIndex + idx + 1}
                    </td>
                    <td className="px-5 py-4 font-medium text-white">
                      {row.fullName}
                    </td>
                    {hasMultiRoleScope && (
                      <td className="px-4 py-4">
                        <span className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-[#e3c998]">
                          {row.role}
                        </span>
                      </td>
                    )}
                    <td className="px-4 py-4 text-xs text-zinc-300">{row.branch}</td>
                    <td className="px-3 py-4 text-center font-mono text-xs text-emerald-300">
                      {row.wfoComplete}
                    </td>
                    <td className="px-3 py-4 text-center font-mono text-xs text-amber-300">
                      {row.incomplete}
                    </td>
                    {roleConfig.supportsWfh && (
                      <td className="px-3 py-4 text-center font-mono text-xs text-sky-300">
                        {row.wfh}
                      </td>
                    )}
                    <td className="px-3 py-4 text-center font-mono text-xs text-zinc-200">
                      {row.sakit}
                    </td>
                    <td className="px-3 py-4 text-center font-mono text-xs text-zinc-200">
                      {row.izin}
                    </td>
                    <td className="px-3 py-4 text-center font-mono text-xs text-[#e3c998]">
                      {row.cuti}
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
            Tidak ada data rekap yang sesuai filter.
          </div>
        ) : (
          paginatedItems.map((row, idx) => (
            <div
              key={row.id}
              className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 space-y-3"
            >
              <div>
                <p className="text-sm font-semibold text-white">
                  <span className="mr-1.5 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                    #{startIndex + idx + 1}
                  </span>
                  {row.fullName}{' '}
                  {hasMultiRoleScope && (
                    <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                      {row.role}
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-[#c9a96e]">{row.branch}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/[0.03] p-2.5 text-center text-[11px]">
                <div>
                  <p className="text-zinc-500">WFO</p>
                  <p className="font-mono font-semibold text-emerald-300">
                    {row.wfoComplete}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">Belum Pulang</p>
                  <p className="font-mono font-semibold text-amber-300">
                    {row.incomplete}
                  </p>
                </div>
                {roleConfig.supportsWfh && (
                  <div>
                    <p className="text-zinc-500">WFH/WFA</p>
                    <p className="font-mono font-semibold text-sky-300">{row.wfh}</p>
                  </div>
                )}
                <div>
                  <p className="text-zinc-500">Sakit</p>
                  <p className="font-mono text-zinc-200">{row.sakit}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Izin</p>
                  <p className="font-mono text-zinc-200">{row.izin}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Cuti</p>
                  <p className="font-mono text-[#e3c998]">{row.cuti}</p>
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
        itemLabel="karyawan"
      />
    </div>
  )
}
