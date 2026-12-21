import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FiKey, FiPower, FiSearch, FiSliders, FiWifi } from 'react-icons/fi'
import Swal from 'sweetalert2'
import { BRANCH_OPTIONS, DAY_OPTIONS, ROLE_CONFIG } from '@/data/rolesConfig'
import { getZoneLabel } from '@/utils/timezone'

export default function ManagementEmployees() {
  const { roleConfig, employees, setEmployees } = useOutletContext()
  const [branchFilter, setBranchFilter] = useState('ALL')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const hasMultiRoleScope = roleConfig.scopeRoles.length > 1

  const filtered = employees.filter((emp) => {
    const matchBranch = branchFilter === 'ALL' || emp.branchCode === branchFilter
    const matchRole = roleFilter === 'ALL' || emp.role === roleFilter
    const matchSearch =
      !search.trim() ||
      emp.fullName.toLowerCase().includes(search.toLowerCase()) ||
      emp.email.toLowerCase().includes(search.toLowerCase())
    return matchBranch && matchRole && matchSearch
  })

  const handleChangeWorkMode = (empId, nextMode) => {
    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === empId
          ? {
              ...emp,
              workMode: nextMode,
              wfhDays: nextMode === 'HYBRID' ? emp.wfhDays : [],
            }
          : emp
      )
    )
  }

  const handleToggleHybridDay = (emp, dayValue) => {
    const exists = emp.wfhDays.includes(dayValue)
    if (!exists && emp.wfhDays.length >= 3) {
      Swal.fire({
        icon: 'warning',
        title: 'Maksimal 3 Hari Hybrid',
        text: 'Jadwal WFH untuk mode Hybrid maksimal 3 hari dalam seminggu.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    const updatedDays = exists
      ? emp.wfhDays.filter((d) => d !== dayValue)
      : [...emp.wfhDays, dayValue].sort((a, b) => a - b)

    setEmployees((prev) =>
      prev.map((item) =>
        item.id === emp.id ? { ...item, wfhDays: updatedDays } : item
      )
    )
  }

  const handleToggleActive = async (emp) => {
    const actionLabel = emp.isActive ? 'Nonaktifkan' : 'Aktifkan'
    const res = await Swal.fire({
      icon: 'question',
      title: `${actionLabel} Akun Karyawan?`,
      text: `${emp.fullName} (${emp.role}) akan ${emp.isActive ? 'tidak bisa login' : 'diaktifkan kembali'}.`,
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
      title: 'Reset Kata Sandi',
      html: `<p style="font-size:13px;color:#a1a1aa;margin-bottom:8px;">Atur kata sandi sementara untuk <b style="color:#fff;">${emp.fullName}</b></p>`,
      input: 'text',
      inputValue: 'RraUser2026!',
      showCancelButton: true,
      confirmButtonText: 'Reset Password',
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
      inputValidator: (val) => {
        if (!val || val.trim().length < 6) return 'Minimal 6 karakter'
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="relative w-full sm:w-64">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email..."
            className="w-full rounded-xl border border-white/10 bg-[#18181d] py-2.5 pl-9 pr-3 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
          />
        </div>

        <div className="flex w-full sm:w-auto flex-wrap gap-2">
          {hasMultiRoleScope && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="flex-1 sm:flex-initial rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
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
            onChange={(e) => setBranchFilter(e.target.value)}
            className="flex-1 sm:flex-initial rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
            <option value="ALL">Semua Cabang</option>
            {BRANCH_OPTIONS.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((emp) => {
          const allowWfhForEmp = ROLE_CONFIG[emp.role]?.allowWfh ?? true

          return (
            <div
              key={emp.id}
              className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-white">
                      {emp.fullName}
                    </h3>
                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                      {emp.role}
                    </span>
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

                {!allowWfhForEmp ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96e]/30 bg-[#c9a96e]/10 px-3 py-1.5 text-[11px] font-semibold text-[#e3c998]">
                    <FiWifi size={12} />
                    WFO Wajib WiFi
                  </span>
                ) : (
                  <div className="flex overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
                    {['WFO', 'HYBRID', 'WFH'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => handleChangeWorkMode(emp.id, mode)}
                        className={`px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                          emp.workMode === mode
                            ? 'bg-[#c9a96e] text-[#0a0a0c]'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {allowWfhForEmp && emp.workMode === 'HYBRID' && (
                <div className="rounded-2xl border border-[#c9a96e]/25 bg-[#c9a96e]/[0.06] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#e3c998]">
                      <FiSliders size={13} />
                      Jadwal Hari WFH di Rumah (Maks 3 Hari)
                    </span>
                    <span className="font-mono text-[11px] text-zinc-300">
                      {emp.wfhDays.length}/3 dipilih
                    </span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                    {DAY_OPTIONS.map((d) => {
                      const active = emp.wfhDays.includes(d.value)
                      return (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => handleToggleHybridDay(emp, d.value)}
                          className={`rounded-lg border py-1.5 text-[11px] font-medium transition cursor-pointer ${
                            active
                              ? 'border-[#c9a96e] bg-[#c9a96e] text-[#0a0a0c] font-semibold'
                              : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                          }`}
                        >
                          {d.short}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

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
          )
        })}
      </div>
    </div>
  )
}

