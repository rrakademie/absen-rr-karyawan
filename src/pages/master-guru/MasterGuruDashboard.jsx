import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiFileText,
  FiFilter,
  FiSearch,
  FiUsers,
  FiX,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import { BRANCH_OPTIONS } from '@/data/masterGuruDemo'
import { sanitizeHtml } from '@/utils/sanitizeHtml'

function getStatusBadge(status) {
  if (status === 'Absen Pulang' || status === 'Absen Datang') {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
  }
  if (status === 'Belum Absen Pulang') {
    return 'border-amber-500/30 bg-amber-500/10 text-amber-300'
  }
  if (status === 'Sakit' || status === 'Izin' || status === 'Cuti') {
    return 'border-sky-500/30 bg-sky-500/10 text-sky-300'
  }
  return 'border-zinc-500/30 bg-zinc-500/10 text-zinc-300'
}

export default function MasterGuruDashboard() {
  const { employees, attendances, setAttendances } = useOutletContext()

  const [branchFilter, setBranchFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selectedDetail, setSelectedDetail] = useState(null)

  const filteredRows = attendances.filter((row) => {
    const matchBranch = branchFilter === 'ALL' || row.branchCode === branchFilter
    const matchDate = dateFilter === 'ALL' || row.date === dateFilter
    const matchStatus = statusFilter === 'ALL' || row.status === statusFilter
    const matchSearch =
      !search.trim() ||
      row.fullName.toLowerCase().includes(search.toLowerCase()) ||
      row.branchName.toLowerCase().includes(search.toLowerCase())
    return matchBranch && matchDate && matchStatus && matchSearch
  })

  const totalGuruAktif = employees.filter(
    (e) => e.isActive && (branchFilter === 'ALL' || e.branchCode === branchFilter)
  ).length
  const countWfo = filteredRows.filter((r) => r.workType === 'WFO').length
  const countIncomplete = filteredRows.filter(
    (r) => r.status === 'Belum Absen Pulang'
  ).length
  const countLeave = filteredRows.filter((r) =>
    ['Sakit', 'Izin', 'Cuti'].includes(r.status)
  ).length

  const handleManualCheckout = async (row) => {
    const { value: timeInput } = await Swal.fire({
      title: 'Lengkapi Jam Pulang Manual',
      html: `<p style="font-size:13px;color:#a1a1aa;margin-bottom:10px;">Guru: <b style="color:#fff;">${row.fullName}</b> (${row.branchName} · ${row.zoneLabel})</p>`,
      input: 'time',
      inputValue: '17:00',
      showCancelButton: true,
      confirmButtonText: 'Simpan Jam Pulang',
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })

    if (!timeInput) return

    setAttendances((prev) =>
      prev.map((item) =>
        item.id === row.id
          ? { ...item, checkOut: timeInput, status: 'Absen Pulang' }
          : item
      )
    )
    Swal.fire({
      icon: 'success',
      title: 'Jam Pulang Dilengkapi',
      text: `Status ${row.fullName} diubah menjadi Absen Pulang (${timeInput} ${row.zoneLabel}).`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  return (
    <div className="space-y-6">
      {/* KPI Ringkas */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 sm:p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Guru Aktif</span>
            <FiUsers className="text-[#c9a96e]" size={15} />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-white">
            {totalGuruAktif}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {branchFilter === 'ALL' ? 'Di 5 cabang (WFO)' : `Cabang ${branchFilter}`}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 sm:p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Hadir WFO</span>
            <FiCheckCircle className="text-emerald-400" size={15} />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-emerald-300">
            {countWfo}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Via WiFi cabang</p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 sm:p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Belum Pulang</span>
            <FiClock className="text-amber-400" size={15} />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-amber-300">
            {countIncomplete}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Lupa checkout WFO</p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 sm:p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Sakit / Izin / Cuti</span>
            <FiCalendar className="text-sky-400" size={15} />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-sky-300">
            {countLeave}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Sesuai filter aktif</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300">
            <FiFilter className="text-[#c9a96e]" />
            <span>Filter Monitoring Guru (Lintas Cabang · Full WFO)</span>
          </div>
          <Link
            to="/master-guru/persetujuan"
            className="text-xs font-medium text-[#c9a96e] hover:text-[#e3c998]"
          >
            Buka Antrean Cuti &amp; Sakit/Izin →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama guru..."
              className="w-full rounded-xl border border-white/10 bg-[#18181d] py-2.5 pl-9 pr-3 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
            />
          </div>

          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
            {BRANCH_OPTIONS.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
            <option value="ALL">Semua Tanggal Log</option>
            <option value="2026-12-21">2026-12-21 (Hari Ini)</option>
            <option value="2026-12-19">2026-12-19</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
            <option value="ALL">Semua Status</option>
            <option value="Absen Datang">Absen Datang</option>
            <option value="Absen Pulang">Absen Pulang</option>
            <option value="Belum Absen Pulang">Belum Absen Pulang</option>
            <option value="Sakit">Sakit</option>
            <option value="Izin">Izin</option>
            <option value="Cuti">Cuti</option>
          </select>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block overflow-hidden rounded-3xl border border-white/[0.09] bg-[#121216]/90 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="px-5 py-4 font-semibold">Guru</th>
                <th className="px-5 py-4 font-semibold">Cabang</th>
                <th className="px-5 py-4 font-semibold">Tanggal</th>
                <th className="px-5 py-4 font-semibold">Datang</th>
                <th className="px-5 py-4 font-semibold">Pulang</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredRows.map((row) => (
                <tr key={row.id} className="transition hover:bg-white/[0.02]">
                  <td className="px-5 py-4">
                    <p className="font-medium text-white">{row.fullName}</p>
                    <p className="text-[11px] text-zinc-500">Mode: {row.workType}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-zinc-300">
                    {row.branchName}{' '}
                    <span className="text-[#c9a96e]">({row.zoneLabel})</span>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-300">
                    {row.date}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-200">
                    {row.checkIn ? `${row.checkIn} ${row.zoneLabel}` : '-'}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-200">
                    {row.checkOut ? `${row.checkOut} ${row.zoneLabel}` : '-'}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStatusBadge(
                        row.status
                      )}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      {row.status === 'Belum Absen Pulang' && (
                        <button
                          type="button"
                          onClick={() => handleManualCheckout(row)}
                          className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          Lengkapi Pulang
                        </button>
                      )}
                      {row.attachments.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedDetail(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#c9a96e]/35 bg-[#c9a96e]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#e3c998] hover:bg-[#c9a96e]/20 cursor-pointer"
                        >
                          <FiEye size={12} />
                          Lihat Bukti
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-xs text-zinc-500"
                  >
                    Tidak ada data absensi guru yang sesuai filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile & Tablet Cards */}
      <div className="space-y-3 lg:hidden">
        {filteredRows.map((row) => (
          <div
            key={row.id}
            className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-white">{row.fullName}</p>
                <p className="text-[11px] text-zinc-400">
                  {row.branchName} ({row.zoneLabel}) ·{' '}
                  <span className="font-mono">{row.date}</span>
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${getStatusBadge(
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
                <p className="text-zinc-500">Datang</p>
                <p className="font-mono text-zinc-200">
                  {row.checkIn ? `${row.checkIn} ${row.zoneLabel}` : '-'}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Pulang</p>
                <p className="font-mono text-zinc-200">
                  {row.checkOut ? `${row.checkOut} ${row.zoneLabel}` : '-'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {row.status === 'Belum Absen Pulang' && (
                <button
                  type="button"
                  onClick={() => handleManualCheckout(row)}
                  className="flex-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 cursor-pointer"
                >
                  Lengkapi Jam Pulang
                </button>
              )}
              {row.attachments.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDetail(row)}
                  className="flex-1 rounded-xl border border-[#c9a96e]/35 bg-[#c9a96e]/10 px-3 py-2 text-xs font-medium text-[#e3c998] cursor-pointer"
                >
                  Lihat Bukti
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal Detail Surat Dokter / Lampiran */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-white/[0.1] bg-[#141418] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                  Detail Keterangan &amp; Lampiran
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
                  {selectedDetail.fullName}
                </h3>
                <p className="text-xs text-zinc-400">
                  {selectedDetail.branchName} ({selectedDetail.zoneLabel}) ·{' '}
                  {selectedDetail.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <FiX size={20} />
              </button>
            </div>

            {selectedDetail.noteHtml && (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Keterangan
                </p>
                <div
                  className="text-xs leading-relaxed text-zinc-200"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(selectedDetail.noteHtml),
                  }}
                />
              </div>
            )}

            {selectedDetail.attachments.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Lampiran File ({selectedDetail.attachments.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedDetail.attachments.map((file, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-200"
                    >
                      <FiFileText size={13} className="text-[#c9a96e]" />
                      {file}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
