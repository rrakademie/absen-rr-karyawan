import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FiFilter } from 'react-icons/fi'
import { getZoneLabel } from '@/utils/timezone'

const SAMPLE_HISTORY = [
  {
    id: 1,
    date: '2026-12-21',
    status: 'Absen Datang',
    mode: 'WFO',
    checkIn: '08:12',
    checkOut: '-',
  },
  {
    id: 2,
    date: '2026-12-19',
    status: 'Absen Pulang',
    mode: 'WFO',
    checkIn: '08:05',
    checkOut: '16:40',
  },
  {
    id: 3,
    date: '2026-12-18',
    status: 'Belum Absen Pulang',
    mode: 'WFO',
    checkIn: '08:04',
    checkOut: '-',
  },
  {
    id: 4,
    date: '2026-12-17',
    status: 'Absen Pulang',
    mode: 'WFO',
    checkIn: '07:58',
    checkOut: '17:05',
  },
  {
    id: 5,
    date: '2026-12-16',
    status: 'Sakit',
    mode: '-',
    checkIn: '-',
    checkOut: '-',
  },
  {
    id: 6,
    date: '2026-12-04',
    status: 'Cuti',
    mode: '-',
    checkIn: '-',
    checkOut: '-',
  },
]

function getBadgeClass(status) {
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

export default function GuruRiwayat() {
  const { branch } = useOutletContext()
  const zoneLabel = getZoneLabel(branch.timezone)
  const [selectedMonth, setSelectedMonth] = useState('2026-12')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const filtered = SAMPLE_HISTORY.filter((row) => {
    const matchMonth = row.date.startsWith(selectedMonth)
    const matchStatus = statusFilter === 'ALL' || row.status === statusFilter
    return matchMonth && matchStatus
  })

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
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
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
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
      <div className="hidden md:block overflow-hidden rounded-3xl border border-white/[0.09] bg-[#121216]/90 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs uppercase tracking-wider text-zinc-400">
                <th className="px-5 py-4 font-semibold">Tanggal</th>
                <th className="px-5 py-4 font-semibold">Mode</th>
                <th className="px-5 py-4 font-semibold">Absen Datang</th>
                <th className="px-5 py-4 font-semibold">Absen Pulang</th>
                <th className="px-5 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.map((row) => (
                <tr key={row.id} className="transition hover:bg-white/[0.02]">
                  <td className="px-5 py-4 font-mono text-xs text-zinc-200">
                    {row.date}
                  </td>
                  <td className="px-5 py-4 text-xs text-zinc-300">{row.mode}</td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-200">
                    {row.checkIn === '-' ? '-' : `${row.checkIn} ${zoneLabel}`}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-200">
                    {row.checkOut === '-' ? '-' : `${row.checkOut} ${zoneLabel}`}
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
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {filtered.map((row) => (
          <div
            key={row.id}
            className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-white">
                {row.date}
              </span>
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
                <p className="font-medium text-zinc-200">{row.mode}</p>
              </div>
              <div>
                <p className="text-zinc-500">Datang</p>
                <p className="font-mono text-zinc-200">
                  {row.checkIn === '-' ? '-' : `${row.checkIn} ${zoneLabel}`}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Pulang</p>
                <p className="font-mono text-zinc-200">
                  {row.checkOut === '-' ? '-' : `${row.checkOut} ${zoneLabel}`}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
