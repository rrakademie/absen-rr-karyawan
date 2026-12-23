import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  FiCheck,
  FiFileText,
  FiFilter,
  FiInfo,
  FiX,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import { BRANCH_OPTIONS, ROLE_CONFIG } from '@/data/rolesConfig'
import { sanitizeHtml } from '@/utils/sanitizeHtml'

export default function ManagementPersetujuan() {
  const {
    roleConfig,
    attendances,
    leaveRequests,
    setLeaveRequests,
  } = useOutletContext()

  const [activeTab, setActiveTab] = useState('cuti')
  const [branchFilter, setBranchFilter] = useState('ALL')
  const [roleFilter, setRoleFilter] = useState('ALL')

  const hasMultiRoleScope = roleConfig.scopeRoles.length > 1

  const applyFilters = (list) =>
    list.filter(
      (item) =>
        (branchFilter === 'ALL' || item.branchCode === branchFilter) &&
        (roleFilter === 'ALL' || item.role === roleFilter)
    )

  const handleReviewCuti = async (req, status) => {
    const { value: note, isConfirmed } = await Swal.fire({
      title: status === 'approved' ? 'Setujui Pengajuan Cuti?' : 'Tolak Pengajuan Cuti?',
      input: 'text',
      inputLabel: 'Catatan (opsional)',
      showCancelButton: true,
      confirmButtonText: status === 'approved' ? 'Approve Cuti' : 'Reject Cuti',
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: status === 'approved' ? '#c9a96e' : '#e11d48',
    })
    if (!isConfirmed) return

    setLeaveRequests((prev) =>
      prev.map((item) =>
        item.id === req.id ? { ...item, status, reviewNote: note || '' } : item
      )
    )
  }

  const tabs = [
    { key: 'cuti', label: 'Persetujuan Cuti' },
    ...(roleConfig.supportsWfh
      ? [{ key: 'wfh', label: 'Pantau Laporan WFH / WFA' }]
      : []),
    { key: 'sakit_izin', label: 'Pantau Sakit & Izin' },
  ]

  const filteredWfhAtt = applyFilters(
    attendances.filter((a) => a.workType === 'WFH' || a.workType === 'WFA')
  )
  const filteredCuti = applyFilters(
    leaveRequests.filter((l) => l.leaveType === 'cuti')
  )
  const filteredSakitIzin = applyFilters(
    leaveRequests.filter((l) => l.leaveType === 'sakit' || l.leaveType === 'izin')
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c]'
                  : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FiFilter className="text-[#c9a96e]" size={14} />
          {hasMultiRoleScope && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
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
            onChange={(e) => setBranchFilter(e.target.value)}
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
      </div>

      {/* TAB PANTAU WFH & WFA (TANPA APPROVAL MASTER) */}
      {activeTab === 'wfh' && roleConfig.supportsWfh && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4 text-xs text-sky-200">
            <FiInfo className="mt-0.5 shrink-0 text-sky-300" size={16} />
            <span>
              Karyawan selain <strong>guru</strong> dapat langsung absen{' '}
              <strong>WFH / Hybrid</strong> tanpa persetujuan master. Halaman ini
              menampilkan laporan kerja &amp; lampiran WFH/WFA yang masuk untuk
              dipantau atasan.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredWfhAtt.map((att) => (
              <div
                key={att.id}
                className="rounded-2xl border border-white/[0.09] bg-[#121216]/90 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {att.fullName}{' '}
                      <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                        {att.role}
                      </span>
                    </p>
                    <p className="text-xs text-zinc-400">
                      {att.branchName} ({att.zoneLabel}) · Mulai{' '}
                      <span className="font-mono">
                        {att.checkIn} - {att.checkOut || '-'} {att.zoneLabel}
                      </span>
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-emerald-300">
                    {att.workType} · Tercatat
                  </span>
                </div>

                {att.noteHtml && (
                  <div
                    className="rounded-xl bg-white/[0.03] p-3 text-xs text-zinc-300"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(att.noteHtml) }}
                  />
                )}

                {att.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {att.attachments.map((f, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300"
                      >
                        <FiFileText size={11} className="text-[#c9a96e]" />
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CUTI */}
      {activeTab === 'cuti' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredCuti.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-white/[0.09] bg-[#121216]/90 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {req.fullName}{' '}
                    <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                      {req.role}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400">
                    {req.branchName} · Mengajukan {req.dates.length} hari cuti
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                    req.status === 'approved'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : req.status === 'rejected'
                        ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  {req.status}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {req.dates.map((d) => (
                  <span
                    key={d}
                    className="rounded-md border border-[#c9a96e]/30 bg-[#c9a96e]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#e3c998]"
                  >
                    {d}
                  </span>
                ))}
              </div>

              {req.reasonHtml && (
                <div
                  className="rounded-xl bg-white/[0.03] p-3 text-xs text-zinc-300"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(req.reasonHtml) }}
                />
              )}

              <p className="text-[11px] text-zinc-400">
                Sisa kuota sebelum pengajuan: Tahunan{' '}
                <span className="text-white font-semibold">
                  {req.annualRemaining} hari
                </span>{' '}
                · Bulanan{' '}
                <span className="text-white font-semibold">
                  {req.monthlyRemaining} hari
                </span>
              </p>

              {req.status === 'pending' && (
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleReviewCuti(req, 'rejected')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <FiX size={14} /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewCuti(req, 'approved')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] py-2 text-xs font-semibold text-[#0a0a0c] hover:brightness-105 cursor-pointer"
                  >
                    <FiCheck size={14} /> Approve
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB PANTAU SAKIT & IZIN */}
      {activeTab === 'sakit_izin' && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
            <FiInfo size={16} className="mt-0.5 shrink-0" />
            <p>
              Pengajuan <strong>Sakit &amp; Izin</strong> tidak memiliki tombol Approve
              atau Reject — status langsung tercatat agar atasan tinggal memantau.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredSakitIzin.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-white/[0.09] bg-[#121216]/90 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {req.fullName}{' '}
                      <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                        {req.role}
                      </span>
                    </p>
                    <p className="text-xs text-zinc-400">
                      {req.branchName} · Jenis:{' '}
                      <span className="uppercase font-semibold text-[#e3c998]">
                        {req.leaveType}
                      </span>
                    </p>
                  </div>
                  <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                    Recorded
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {req.dates.map((d) => (
                    <span
                      key={d}
                      className="rounded-md bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-zinc-200"
                    >
                      {d}
                    </span>
                  ))}
                </div>

                {req.reasonHtml && (
                  <div
                    className="rounded-xl bg-white/[0.03] p-3 text-xs text-zinc-300"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(req.reasonHtml) }}
                  />
                )}

                {req.files.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {req.files.map((f, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-200"
                      >
                        <FiFileText size={11} className="text-[#c9a96e]" />
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

