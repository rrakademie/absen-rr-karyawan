import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FiKey, FiPower, FiSearch, FiWifi } from 'react-icons/fi'
import Swal from 'sweetalert2'
import { BRANCH_OPTIONS } from '@/data/masterGuruDemo'
import { getZoneLabel } from '@/utils/timezone'

export default function MasterGuruKaryawan() {
  const { employees, setEmployees } = useOutletContext()
  const [branchFilter, setBranchFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const filtered = employees.filter((emp) => {
    const matchBranch = branchFilter === 'ALL' || emp.branchCode === branchFilter
    const matchSearch =
      !search.trim() ||
      emp.fullName.toLowerCase().includes(search.toLowerCase()) ||
      emp.email.toLowerCase().includes(search.toLowerCase())
    return matchBranch && matchSearch
  })

  const handleToggleActive = async (emp) => {
    const actionLabel = emp.isActive ? 'Nonaktifkan' : 'Aktifkan'
    const res = await Swal.fire({
      icon: 'question',
      title: `${actionLabel} Akun Guru?`,
      text: `${emp.fullName} (${emp.email}) akan ${emp.isActive ? 'tidak bisa login' : 'diaktifkan kembali'}.`,
      showCancelButton: true,
      confirmButtonText: `Ya, ${actionLabel}`,
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: emp.isActive ? '#e11d48' : '#c9a96e',
    })

    if (!res.isConfirmed) return

    setEmployees((prev) =>
      prev.map((item) =>
        item.id === emp.id ? { ...item, isActive: !item.isActive } : item
      )
    )
  }

  const handleResetPassword = async (emp) => {
    const { value: newPass, isConfirmed } = await Swal.fire({
      title: 'Reset Kata Sandi Guru',
      html: `<p style="font-size:13px;color:#a1a1aa;margin-bottom:8px;">Atur kata sandi sementara untuk <b style="color:#fff;">${emp.fullName}</b></p>`,
      input: 'text',
      inputValue: 'RraGuru2026!',
      showCancelButton: true,
      confirmButtonText: 'Reset Password',
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
      inputValidator: (val) => {
        if (!val || val.trim().length < 6) {
          return 'Minimal 6 karakter'
        }
        return null
      },
    })

    if (!isConfirmed) return

    Swal.fire({
      icon: 'success',
      title: 'Password Berhasil Direset',
      html: `Kata sandi sementara untuk <b>${emp.email}</b>:<br/><code style="color:#e3c998;">${newPass}</code>`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="relative w-full sm:w-72">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email guru..."
            className="w-full rounded-xl border border-white/10 bg-[#18181d] py-2.5 pl-9 pr-3 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
          />
        </div>

        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="w-full sm:w-auto rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
        >
          {BRANCH_OPTIONS.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Daftar Guru */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((emp) => (
          <div
            key={emp.id}
            className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-white">
                    {emp.fullName}
                  </h3>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      emp.isActive
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    }`}
                  >
                    {emp.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {emp.email} · {emp.position}
                </p>
                <p className="mt-0.5 text-[11px] text-[#c9a96e]">
                  Cabang {emp.branchName} ({getZoneLabel(emp.timezone)})
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96e]/30 bg-[#c9a96e]/10 px-3 py-1.5 text-[11px] font-semibold text-[#e3c998]">
                <FiWifi size={12} />
                WFO Wajib WiFi
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3 text-xs">
              <div>
                <p className="text-[11px] text-zinc-500">Sisa Cuti Tahunan</p>
                <p className="font-mono font-semibold text-white">
                  {Math.max(0, 10 - emp.annualCutiUsed)} / 10 hari
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Terpakai Bulan Ini</p>
                <p className="font-mono font-semibold text-[#e3c998]">
                  {emp.monthlyCutiUsed} / 5 hari
                </p>
              </div>
            </div>

            {/* Tombol Aksi Akun */}
            <div className="flex flex-wrap gap-2.5 border-t border-white/[0.07] pt-3.5">
              <button
                type="button"
                onClick={() => handleResetPassword(emp)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#c9a96e]/50 hover:text-[#e3c998] cursor-pointer"
              >
                <FiKey size={13} />
                Reset Password
              </button>
              <button
                type="button"
                onClick={() => handleToggleActive(emp)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                  emp.isActive
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                }`}
              >
                <FiPower size={13} />
                {emp.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
