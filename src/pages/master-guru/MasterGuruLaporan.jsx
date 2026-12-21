import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { FiDownload, FiFileText, FiFilter } from 'react-icons/fi'
import Swal from 'sweetalert2'
import { BRANCH_OPTIONS } from '@/data/masterGuruDemo'
import { getZoneLabel } from '@/utils/timezone'

export default function MasterGuruLaporan() {
  const { employees, attendances } = useOutletContext()
  const [branchFilter, setBranchFilter] = useState('ALL')
  const [month, setMonth] = useState('2026-12')

  const filteredEmployees = employees.filter(
    (e) => branchFilter === 'ALL' || e.branchCode === branchFilter
  )

  const summaryRows = filteredEmployees.map((emp) => {
    const logs = attendances.filter(
      (a) => a.employeeId === emp.id && a.date.startsWith(month)
    )
    const countStatus = (target) =>
      logs.filter((l) => l.status === target).length

    return {
      id: emp.id,
      fullName: emp.fullName,
      branch: `${emp.branchName} (${getZoneLabel(emp.timezone)})`,
      wfoComplete: countStatus('Absen Pulang') + countStatus('Absen Datang'),
      incomplete: countStatus('Belum Absen Pulang'),
      sakit: countStatus('Sakit'),
      izin: countStatus('Izin'),
      cuti: countStatus('Cuti'),
    }
  })

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' })
    doc.setFontSize(15)
    doc.text('Laporan Kehadiran Guru (WFO) — Rudi Russel Akademie', 14, 16)
    doc.setFontSize(10)
    doc.text(
      `Periode: ${month} | Filter Cabang: ${branchFilter} | Role Pemantau: mstr-guru`,
      14,
      23
    )

    autoTable(doc, {
      startY: 29,
      head: [
        [
          'Nama Guru',
          'Cabang & Zona',
          'Hadir WFO',
          'Belum Pulang',
          'Sakit',
          'Izin',
          'Cuti',
        ],
      ],
      body: summaryRows.map((r) => [
        r.fullName,
        r.branch,
        r.wfoComplete,
        r.incomplete,
        r.sakit,
        r.izin,
        r.cuti,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [20, 20, 24], textColor: [227, 201, 152] },
    })

    doc.save(`laporan-absensi-guru-${month}.pdf`)
  }

  const handleExportExcel = () => {
    Swal.fire({
      icon: 'info',
      title: 'Export Excel (.xlsx)',
      html: `Saat backend aktif, tombol ini mengunduh file <b>.xlsx</b> rapi dari <code>GET /api/management/reports/export/excel?month=${month}&amp;branch=${branchFilter}</code> (menggunakan <b>exceljs</b>).<br/><br/><span style="font-size:12px;color:#a1a1aa;">Untuk saat ini, tombol Export PDF di sebelahnya sudah bisa langsung diuji download file PDF.</span>`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  return (
    <div className="space-y-6">
      {/* Filter & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <FiFilter className="text-[#c9a96e]" size={15} />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          />
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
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

      {/* Rekap Table Desktop */}
      <div className="hidden md:block overflow-hidden rounded-3xl border border-white/[0.09] bg-[#121216]/90 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="px-5 py-4 font-semibold">Nama Guru</th>
                <th className="px-5 py-4 font-semibold">Cabang &amp; Zona</th>
                <th className="px-4 py-4 font-semibold text-center">Hadir WFO</th>
                <th className="px-4 py-4 font-semibold text-center">
                  Belum Pulang
                </th>
                <th className="px-4 py-4 font-semibold text-center">Sakit</th>
                <th className="px-4 py-4 font-semibold text-center">Izin</th>
                <th className="px-4 py-4 font-semibold text-center">Cuti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {summaryRows.map((row) => (
                <tr key={row.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-4 font-medium text-white">
                    {row.fullName}
                  </td>
                  <td className="px-5 py-4 text-xs text-zinc-300">{row.branch}</td>
                  <td className="px-4 py-4 text-center font-mono text-xs text-emerald-300">
                    {row.wfoComplete}
                  </td>
                  <td className="px-4 py-4 text-center font-mono text-xs text-amber-300">
                    {row.incomplete}
                  </td>
                  <td className="px-4 py-4 text-center font-mono text-xs text-zinc-200">
                    {row.sakit}
                  </td>
                  <td className="px-4 py-4 text-center font-mono text-xs text-zinc-200">
                    {row.izin}
                  </td>
                  <td className="px-4 py-4 text-center font-mono text-xs text-[#e3c998]">
                    {row.cuti}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {summaryRows.map((row) => (
          <div
            key={row.id}
            className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 space-y-3"
          >
            <div>
              <p className="text-sm font-semibold text-white">{row.fullName}</p>
              <p className="text-[11px] text-[#c9a96e]">{row.branch}</p>
            </div>
            <div className="grid grid-cols-5 gap-2 rounded-xl bg-white/[0.03] p-2.5 text-center text-[11px]">
              <div>
                <p className="text-zinc-500">WFO</p>
                <p className="font-mono font-semibold text-emerald-300">
                  {row.wfoComplete}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Blm Plg</p>
                <p className="font-mono font-semibold text-amber-300">
                  {row.incomplete}
                </p>
              </div>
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
        ))}
      </div>
    </div>
  )
}
