import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FiAward, FiKey, FiPower, FiSearch, FiSliders, FiWifi } from 'react-icons/fi'
import Swal from 'sweetalert2'
import PaginationControls from '@/components/ui/PaginationControls'
import { BRANCH_OPTIONS, DAY_OPTIONS, ROLE_CONFIG } from '@/data/rolesConfig'
import { usePagination } from '@/hooks/usePagination'
import { formatRupiah } from '@/utils/currency'
import { getZoneLabel } from '@/utils/timezone'

let empBonusSeq = 4000
const nextEmpBonusId = () => {
  empBonusSeq += 1
  return empBonusSeq
}

export default function ManagementEmployees() {
  const { roleConfig, employees, setEmployees, setBonuses } = useOutletContext()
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

  const handleInputBonus = async (emp) => {
    const { value: formValues, isConfirmed } = await Swal.fire({
      title: 'Input Bonus Karyawan',
      html: `
        <div style="text-align:left;font-size:12px;color:#a1a1aa;margin-bottom:8px;">
          Penerima: <b style="color:#fff;">${emp.fullName}</b> (${emp.role} · ${emp.branchName})
        </div>
        <input id="swal-emp-bonus-period" type="month" class="swal2-input" value="2026-12" style="width:100%;margin:6px 0;font-size:14px;" />
        <input id="swal-emp-bonus-title" class="swal2-input" placeholder="Judul / Keterangan Bonus" style="width:100%;margin:6px 0;font-size:14px;" />
        <input id="swal-emp-bonus-amount" type="number" min="0" step="10000" class="swal2-input" placeholder="Nominal Rp (misal 500000)" style="width:100%;margin:6px 0;font-size:14px;" />
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Kirim ke Finance',
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
      preConfirm: () => {
        const period = document.getElementById('swal-emp-bonus-period').value
        const title = document.getElementById('swal-emp-bonus-title').value.trim()
        const amount = Number(document.getElementById('swal-emp-bonus-amount').value)
        if (!period || !title || !amount || amount <= 0) {
          Swal.showValidationMessage('Periode, judul, dan nominal (> 0) wajib diisi')
          return false
        }
        return { period, title, amount }
      },
    })
    if (!isConfirmed || !formValues) return

    const isFinance = roleConfig.canManagePayroll
    setBonuses((prev) => [
      {
        id: nextEmpBonusId(),
        recipientId: emp.id,
        recipientName: emp.fullName,
        recipientRole: emp.role,
        branchCode: emp.branchCode,
        branchName: emp.branchName,
        period: formValues.period,
        items: [
          {
            id: nextEmpBonusId(),
            title: formValues.title,
            amount: formValues.amount,
          },
        ],
        note: '',
        headNote: isFinance ? '' : `Diinput oleh ${roleConfig.key}`,
        financeNote: isFinance ? 'Ditambahkan langsung Finance' : '',
        submittedByRole: roleConfig.key,
        status: isFinance ? 'approved' : 'pending_finance',
        updatedAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ])

    Swal.fire({
      icon: 'success',
      title: isFinance ? 'Bonus Ditambahkan' : 'Bonus Terkirim ke Finance',
      text: `Bonus ${formatRupiah(formValues.amount)} untuk ${emp.fullName} berhasil disimpan.`,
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
            onChange={(e) => {
              setSearch(e.target.value)
              resetPage()
            }}
            placeholder="Cari nama atau email..."
            className="w-full rounded-xl border border-white/10 bg-[#18181d] py-2.5 pl-9 pr-3 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
          />
        </div>

        <div className="flex w-full sm:w-auto flex-wrap gap-2">
          {hasMultiRoleScope && (
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value)
                resetPage()
              }}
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
            onChange={(e) => {
              setBranchFilter(e.target.value)
              resetPage()
            }}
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
        {paginatedItems.map((emp, idx) => {
          const empRoleCfg = ROLE_CONFIG[emp.role]
          const allowWfhForEmp = empRoleCfg?.allowWfh ?? true
          const isFullWfaEmp = empRoleCfg?.isFullWfa ?? false

          return (
            <div
              key={emp.id}
              className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                      #{startIndex + idx + 1}
                    </span>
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
                ) : isFullWfaEmp ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-semibold text-sky-300">
                    WFA · Anywhere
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

              {allowWfhForEmp && !isFullWfaEmp && emp.workMode === 'HYBRID' && (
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
                  onClick={() => handleInputBonus(emp)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#c9a96e]/35 bg-[#c9a96e]/10 px-3 py-2 text-xs font-medium text-[#e3c998] transition hover:bg-[#c9a96e]/20 cursor-pointer"
                >
                  <FiAward size={13} />
                  Input Bonus
                </button>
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

