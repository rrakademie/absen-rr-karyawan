import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  FiAward,
  FiCheck,
  FiDollarSign,
  FiDownload,
  FiEdit2,
  FiEye,
  FiFileText,
  FiPlus,
  FiSend,
  FiShieldOff,
  FiTrash2,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import FileUploadBox from '@/components/ui/FileUploadBox'
import PayslipPreviewModal from '@/components/ui/PayslipPreviewModal'
import { BRANCH_OPTIONS, ROLE_CONFIG } from '@/data/rolesConfig'
import { buildProtectedFileUrl } from '@/utils/auth'
import api from '@/utils/axios'
import {
  BONUS_STATUS_META,
  calculateBonusClaimTotal,
  calculatePayslipTotals,
  downloadPayslipPdf,
  formatPeriodToUpperDate,
  formatRupiah,
} from '@/utils/currency'

export default function FinancePayroll() {
  const { roleConfig } = useOutletContext()

  const [activeTab, setActiveTab] = useState('payslips') // 'payslips' | 'bonuses'
  const [branchFilter, setBranchFilter] = useState('ALL')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [bonusStatusFilter, setBonusStatusFilter] = useState('ALL')
  const [previewSlip, setPreviewSlip] = useState(null)

  const [payslips, setPayslips] = useState([])
  const [allRecipients, setAllRecipients] = useState([])
  const [bonuses, setBonuses] = useState([])

  const [slipForm, setSlipForm] = useState({
    recipientId: '',
    period: '2026-12',
    slipDate: formatPeriodToUpperDate('2026-12'),
    jobTitle: 'GURU',
    employmentStatus: 'PEGAWAI KONTRAK',
    branchAddress: 'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
    baseSalary: '4500000',
    housingTransportAllowance: '650000',
    bpjsAllowance: '350000',
    isBonusNull: true,
    manualBonusOverride: '',
    deductionIzin: '0',
    financeSignerName: 'Irene Ardianti',
    note: '',
    files: [],
  })

  const [financeBonusForm, setFinanceBonusForm] = useState({
    recipientId: '',
    period: '2026-12',
    title: '',
    amount: '',
    note: '',
  })

  const reloadPayroll = useCallback(async () => {
    try {
      const { data } = await api.get('/finance/payroll')
      setPayslips(data?.payslips || [])
      const recs = data?.recipients || []
      setAllRecipients(recs)
      setBonuses(data?.bonuses || [])

      if (recs.length > 0) {
        setSlipForm((prev) =>
          prev.recipientId
            ? prev
            : {
                ...prev,
                recipientId: String(recs[0].id),
                jobTitle: recs[0].jobTitle || 'KARYAWAN',
                employmentStatus: recs[0].employmentStatus || 'PEGAWAI KONTRAK',
                branchAddress: recs[0].branchAddress || prev.branchAddress,
              }
        )
        setFinanceBonusForm((prev) =>
          prev.recipientId ? prev : { ...prev, recipientId: String(recs[0].id) }
        )
      }
    } catch {
      // Handled by interceptor
    }
  }, [])

  useEffect(() => {
    if (!roleConfig.canManagePayroll) return
    let active = true
    api
      .get('/finance/payroll')
      .then(({ data }) => {
        if (!active) return
        setPayslips(data?.payslips || [])
        const recs = data?.recipients || []
        setAllRecipients(recs)
        setBonuses(data?.bonuses || [])

        if (recs.length > 0) {
          setSlipForm((prev) => ({
            ...prev,
            recipientId: prev.recipientId || String(recs[0].id),
            jobTitle: prev.recipientId ? prev.jobTitle : recs[0].jobTitle || 'KARYAWAN',
            employmentStatus: prev.recipientId
              ? prev.employmentStatus
              : recs[0].employmentStatus || 'PEGAWAI KONTRAK',
            branchAddress: prev.recipientId
              ? prev.branchAddress
              : recs[0].branchAddress || prev.branchAddress,
          }))
          setFinanceBonusForm((prev) => ({
            ...prev,
            recipientId: prev.recipientId || String(recs[0].id),
          }))
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [roleConfig.canManagePayroll])

  if (!roleConfig.canManagePayroll) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-rose-500/30 bg-[#121216]/90 p-8 text-center backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
          <FiShieldOff size={24} />
        </div>
        <h2 className="mt-4 font-serif text-2xl font-semibold text-white">
          Akses Khusus Finance
        </h2>
        <p className="mt-2 text-xs text-zinc-400">
          Pengelolaan Slip Gaji &amp; Bonus hanya tersedia untuk role{' '}
          <span className="text-[#e3c998] font-semibold">finance</span>.
        </p>
      </div>
    )
  }

  const filteredRecipients = allRecipients.filter(
    (r) =>
      (branchFilter === 'ALL' || r.branchCode === branchFilter) &&
      (roleFilter === 'ALL' || r.role === roleFilter)
  )

  const selectedRecipient = allRecipients.find(
    (r) => r.id === Number(slipForm.recipientId)
  )

  const pendingFinanceCount = bonuses.filter(
    (b) => b.status === 'pending_finance'
  ).length

  const effectiveSlipBonus =
    slipForm.isBonusNull || slipForm.manualBonusOverride === ''
      ? null
      : Number(slipForm.manualBonusOverride) || 0

  const draftSlipPayload = {
    recipientId: selectedRecipient?.id || 0,
    recipientName: selectedRecipient?.fullName || '-',
    recipientRole: selectedRecipient?.role || '-',
    jobTitle: slipForm.jobTitle.trim() || selectedRecipient?.jobTitle || 'KARYAWAN',
    employmentStatus: slipForm.employmentStatus.trim() || 'PEGAWAI KONTRAK',
    branchCode: selectedRecipient?.branchCode || 'BDG',
    branchName: selectedRecipient?.branchName || 'Bandung',
    branchAddress:
      slipForm.branchAddress.trim() ||
      'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
    period: slipForm.period,
    slipDate: slipForm.slipDate.trim() || formatPeriodToUpperDate(slipForm.period),
    baseSalary: Number(slipForm.baseSalary) || 0,
    housingTransportAllowance: Number(slipForm.housingTransportAllowance) || 0,
    bpjsAllowance: Number(slipForm.bpjsAllowance) || 0,
    bonusAmount: effectiveSlipBonus,
    deductionIzin: Number(slipForm.deductionIzin) || 0,
    deductionAmount: Number(slipForm.deductionIzin) || 0,
    financeSignerName: slipForm.financeSignerName.trim() || 'Irene Ardianti',
    note: slipForm.note.trim(),
    attachmentName: slipForm.files[0]?.name || '',
  }

  const { totalIncome, takeHomePay: previewNet, terbilang: previewTerbilang } =
    calculatePayslipTotals(draftSlipPayload)

  const handleSendPayslip = async (e) => {
    e.preventDefault()
    if (!selectedRecipient) return

    try {
      const formData = new FormData()
      formData.append('recipientId', String(selectedRecipient.id))
      formData.append('period', slipForm.period)
      formData.append('slipDate', draftSlipPayload.slipDate)
      formData.append('jobTitle', draftSlipPayload.jobTitle)
      formData.append('employmentStatus', draftSlipPayload.employmentStatus)
      formData.append('branchAddress', draftSlipPayload.branchAddress)
      formData.append('baseSalary', String(draftSlipPayload.baseSalary))
      formData.append(
        'housingTransportAllowance',
        String(draftSlipPayload.housingTransportAllowance)
      )
      formData.append('bpjsAllowance', String(draftSlipPayload.bpjsAllowance))
      formData.append(
        'bonusAmount',
        draftSlipPayload.bonusAmount === null
          ? 'null'
          : String(draftSlipPayload.bonusAmount)
      )
      formData.append('deductionIzin', String(draftSlipPayload.deductionIzin))
      formData.append('financeSignerName', draftSlipPayload.financeSignerName)
      formData.append('note', draftSlipPayload.note)
      if (slipForm.files[0]) {
        formData.append('files', slipForm.files[0])
      }

      await api.post('/finance/payslips', formData)
      await reloadPayroll()

      setSlipForm((prev) => ({
        ...prev,
        manualBonusOverride: '',
        isBonusNull: true,
        note: '',
        files: [],
      }))

      Swal.fire({
        icon: 'success',
        title: 'Slip Gaji Dikirim',
        text: `Slip gaji ${selectedRecipient.fullName} tanggal ${draftSlipPayload.slipDate} sebesar ${formatRupiah(previewNet)} berhasil disimpan & dikirim.`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Mengirim Slip Gaji',
        text: err.response?.data?.message || 'Terjadi kesalahan saat menyimpan slip.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  const handleAddBonusFromFinance = async (e) => {
    e.preventDefault()
    const amount = Number(financeBonusForm.amount)
    const target = allRecipients.find(
      (r) => r.id === Number(financeBonusForm.recipientId)
    )
    if (!target || !financeBonusForm.title.trim() || !amount || amount <= 0) {
      Swal.fire({
        icon: 'error',
        title: 'Lengkapi Data Bonus',
        text: 'Pilih penerima, isi keterangan bonus, dan masukkan nominal > 0.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    try {
      await api.post('/finance/bonuses', {
        recipientId: target.id,
        period: financeBonusForm.period,
        items: [{ title: financeBonusForm.title.trim(), amount }],
        note: financeBonusForm.note.trim(),
      })
      await reloadPayroll()
      setFinanceBonusForm((prev) => ({ ...prev, title: '', amount: '', note: '' }))
      Swal.fire({
        icon: 'success',
        title: 'Bonus Dikirim ke Penerima',
        text: `Bonus ${formatRupiah(amount)} untuk ${target.fullName} berhasil ditambahkan.`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Tambah Bonus',
        text: err.response?.data?.message || 'Terjadi kesalahan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  const handleEditBonusItems = async (bonus) => {
    const items = Array.isArray(bonus.items) ? bonus.items : []
    const itemInputsHtml = items
      .map(
        (item, idx) => `
          <div style="text-align:left;margin-top:10px;">
            <label style="display:block;font-size:11px;color:#e3c998;margin-bottom:4px;">
              Item #${idx + 1}: ${item.title}
            </label>
            <input
              id="swal-item-amt-${idx}"
              type="number"
              min="0"
              class="swal2-input"
              placeholder="Nominal Rp"
              value="${item.amount ?? ''}"
              style="width:100%;margin:0;font-size:14px;"
            />
          </div>
        `
      )
      .join('')

    const { value: formValues, isConfirmed } = await Swal.fire({
      title: 'Edit Nominal Bonus (Finance)',
      html: `
        <div style="text-align:left;font-size:12px;color:#a1a1aa;margin-bottom:6px;">
          Penerima: <b style="color:#fff;">${bonus.recipientName}</b> (${bonus.recipientRole}) · ${bonus.period}
        </div>
        ${itemInputsHtml}
        <div style="text-align:left;margin-top:12px;">
          <label style="display:block;font-size:11px;color:#a1a1aa;margin-bottom:4px;">Catatan Finance</label>
          <input id="swal-finance-note" class="swal2-input" placeholder="Catatan untuk penerima" value="${bonus.financeNote || ''}" style="width:100%;margin:0;font-size:14px;" />
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Simpan Nominal',
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
      preConfirm: () => {
        const updatedItems = items.map((item, idx) => {
          const val = Number(
            document.getElementById(`swal-item-amt-${idx}`).value
          )
          return { id: item.id, title: item.title, amount: val }
        })
        if (updatedItems.some((i) => Number.isNaN(i.amount) || i.amount <= 0)) {
          Swal.showValidationMessage('Semua nominal item harus > 0')
          return false
        }
        const financeNote = document
          .getElementById('swal-finance-note')
          .value.trim()
        return { updatedItems, financeNote }
      },
    })

    if (!isConfirmed || !formValues) return

    try {
      await api.put(`/finance/bonuses/${bonus.id}`, {
        items: formValues.updatedItems,
        financeNote: formValues.financeNote,
      })
      await reloadPayroll()
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Edit Bonus',
        text: err.response?.data?.message || 'Terjadi kesalahan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  const handleReturnApprovedBonus = async (bonus) => {
    const { hasNominal, total } = calculateBonusClaimTotal(bonus)
    if (!hasNominal || total <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Nominal Belum Terisi',
        text: 'Pastikan Kepala Divisi atau Finance telah mengisi nominal bonus sebelum dikembalikan ke karyawan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    try {
      await api.patch(`/finance/bonuses/${bonus.id}/approve`)
      await reloadPayroll()
      Swal.fire({
        icon: 'success',
        title: 'Bonus Dikirim Balik ke Penerima',
        text: `Bonus ${bonus.recipientName} sebesar ${formatRupiah(total)} kini tampil di akun ${bonus.recipientRole}.`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Menyetujui Bonus',
        text: err.response?.data?.message || 'Terjadi kesalahan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  const handleRejectBonus = async (bonusId) => {
    try {
      await api.patch(`/finance/bonuses/${bonusId}/reject`)
      await reloadPayroll()
    } catch {
      // Handled by interceptor
    }
  }

  const handleDeleteBonus = async (bonusId) => {
    try {
      await api.delete(`/finance/bonuses/${bonusId}`)
      await reloadPayroll()
    } catch {
      // Handled by interceptor
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('payslips')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'payslips'
                ? 'bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c]'
                : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Slip Gaji Resmi ({payslips.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bonuses')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'bonuses'
                ? 'bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c]'
                : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <span>Kelola Bonus Divisi ({bonuses.length})</span>
            {pendingFinanceCount > 0 && (
              <span className="rounded-full bg-sky-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0a0a0c]">
                {pendingFinanceCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
          >
            <option value="ALL">Semua Role Penerima</option>
            {Object.values(ROLE_CONFIG)
              .filter((cfg) => cfg.kind === 'employee' || cfg.receivesPayslip)
              .map((cfg) => (
                <option key={cfg.key} value={cfg.key}>
                  {cfg.key}
                </option>
              ))}
          </select>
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

      {/* TAB 1: SLIP GAJI */}
      {activeTab === 'payslips' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSendPayslip}
            className="lg:col-span-5 rounded-3xl border border-[#c9a96e]/25 bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4 h-fit"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                Format Resmi RRA · Terpisah dari Bonus
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-white">
                Set &amp; Kirim Slip Gaji
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Pengiriman Slip Gaji terpisah dari klaim Bonus divisi. Field{' '}
                <code className="text-[#e3c998]">Bonus</code> pada slip default-nya{' '}
                <code className="text-[#e3c998]">null</code>.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Penerima Slip Gaji
              </label>
              <select
                value={slipForm.recipientId}
                onChange={(e) => {
                  const nextTarget = allRecipients.find(
                    (r) => r.id === Number(e.target.value)
                  )
                  setSlipForm((prev) => ({
                    ...prev,
                    recipientId: e.target.value,
                    jobTitle: nextTarget?.jobTitle || prev.jobTitle,
                    employmentStatus:
                      nextTarget?.employmentStatus || prev.employmentStatus,
                    branchAddress: nextTarget?.branchAddress || prev.branchAddress,
                  }))
                }}
                className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
              >
                {filteredRecipients.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.fullName} — {r.role} ({r.branchName})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Periode Bulan
                </label>
                <input
                  type="month"
                  value={slipForm.period}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      period: e.target.value,
                      slipDate: formatPeriodToUpperDate(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Label Tanggal Slip
                </label>
                <input
                  type="text"
                  value={slipForm.slipDate}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      slipDate: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="25 JULI 2026"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Jabatan (di Slip)
                </label>
                <input
                  type="text"
                  value={slipForm.jobTitle}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      jobTitle: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Status Karyawan
                </label>
                <select
                  value={slipForm.employmentStatus}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      employmentStatus: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                >
                  <option value="PEGAWAI KONTRAK">PEGAWAI KONTRAK</option>
                  <option value="PEGAWAI TETAP">PEGAWAI TETAP</option>
                  <option value="PROBATION">PROBATION</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Alamat Kantor / Cabang
                </label>
                <input
                  type="text"
                  value={slipForm.branchAddress}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      branchAddress: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Penandatangan Finance
                </label>
                <input
                  type="text"
                  value={slipForm.financeSignerName}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      financeSignerName: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Gaji Pokok (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="50000"
                  value={slipForm.baseSalary}
                  onChange={(e) =>
                    setSlipForm((prev) => ({ ...prev, baseSalary: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 font-mono text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Tunj. Tempat Tinggal &amp; Transport (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="25000"
                  value={slipForm.housingTransportAllowance}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      housingTransportAllowance: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 font-mono text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Tunjangan BPJS (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={slipForm.bpjsAllowance}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      bpjsAllowance: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 font-mono text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Potongan Izin (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={slipForm.deductionIzin}
                  onChange={(e) =>
                    setSlipForm((prev) => ({
                      ...prev,
                      deductionIzin: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 font-mono text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-zinc-200">
                  Bonus di Slip (Opsional · bisa{' '}
                  <code className="text-[#e3c998]">null</code>)
                </label>
                <label className="inline-flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slipForm.isBonusNull}
                    onChange={(e) =>
                      setSlipForm((prev) => ({
                        ...prev,
                        isBonusNull: e.target.checked,
                        manualBonusOverride: e.target.checked
                          ? ''
                          : prev.manualBonusOverride,
                      }))
                    }
                    className="h-3.5 w-3.5 rounded accent-[#c9a96e]"
                  />
                  Null-kan Bonus
                </label>
              </div>
              <input
                type="number"
                min="0"
                step="10000"
                disabled={slipForm.isBonusNull}
                value={slipForm.manualBonusOverride}
                onChange={(e) =>
                  setSlipForm((prev) => ({
                    ...prev,
                    manualBonusOverride: e.target.value,
                  }))
                }
                placeholder={
                  slipForm.isBonusNull
                    ? 'null (klaim bonus dikelola di tab Kelola Bonus Divisi)'
                    : 'Masukkan nominal bonus tambahan di slip (opsional)'
                }
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70 disabled:opacity-50"
              />
            </div>

            <div className="rounded-2xl border border-[#c9a96e]/30 bg-[#c9a96e]/10 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300">Jumlah Pendapatan</span>
                <span className="font-mono font-semibold text-white">
                  {formatRupiah(totalIncome)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#e3c998]">
                  Take Home Pay
                </span>
                <span className="font-mono text-sm font-bold text-white">
                  {formatRupiah(previewNet)}
                </span>
              </div>
              <p className="border-t border-[#c9a96e]/20 pt-1.5 text-[11px] italic text-zinc-300">
                Terbilang: {previewTerbilang}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Catatan Internal <span className="text-zinc-500">(Opsional)</span>
              </label>
              <input
                type="text"
                value={slipForm.note}
                onChange={(e) =>
                  setSlipForm((prev) => ({ ...prev, note: e.target.value }))
                }
                placeholder="Keterangan transfer / rincian..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
              />
            </div>

            <FileUploadBox
              label="Upload Lampiran Tambahan"
              required={false}
              maxMb={3}
              files={slipForm.files}
              onChange={(files) => setSlipForm((prev) => ({ ...prev, files }))}
            />

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPreviewSlip(draftSlipPayload)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#c9a96e]/40 bg-[#c9a96e]/10 px-4 py-3 text-xs sm:text-sm font-semibold text-[#e3c998] transition hover:bg-[#c9a96e]/20 cursor-pointer"
              >
                <FiEye size={16} />
                <span>Preview Slip</span>
              </button>
              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-3 text-xs sm:text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer"
              >
                <FiSend size={16} />
                <span>Kirim Slip Gaji</span>
              </button>
            </div>
          </form>

          {/* Daftar Slip Gaji Terkirim */}
          <section className="lg:col-span-7 space-y-3">
            <h3 className="font-serif text-2xl font-semibold text-white">
              Daftar Slip Gaji Terkirim
            </h3>
            {payslips
              .filter(
                (s) =>
                  (branchFilter === 'ALL' || s.branchCode === branchFilter) &&
                  (roleFilter === 'ALL' || s.recipientRole === roleFilter)
              )
              .map((slip) => {
                const { normalized, takeHomePay } = calculatePayslipTotals(slip)
                return (
                  <div
                    key={slip.id}
                    className="rounded-2xl border border-white/[0.09] bg-[#121216]/90 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {normalized.recipientName}{' '}
                          <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                            {normalized.jobTitle}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-400">
                          {normalized.branchName} · {normalized.employmentStatus} ·{' '}
                          <span className="font-mono text-zinc-200">
                            {normalized.slipDate}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewSlip(normalized)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
                        >
                          <FiEye size={13} />
                          Format Slip
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadPayslipPdf(normalized)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96e]/35 bg-[#c9a96e]/10 px-3 py-1.5 text-xs font-medium text-[#e3c998] hover:bg-[#c9a96e]/20 cursor-pointer"
                        >
                          <FiDownload size={13} />
                          PDF
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-6 rounded-xl bg-white/[0.03] p-3 text-xs">
                      <div>
                        <p className="text-[10px] text-zinc-500">Gaji Pokok</p>
                        <p className="font-mono text-zinc-200">
                          {formatRupiah(normalized.baseSalary)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500">Tunj. Transp</p>
                        <p className="font-mono text-zinc-200">
                          {formatRupiah(normalized.housingTransportAllowance)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500">BPJS</p>
                        <p className="font-mono text-zinc-200">
                          {formatRupiah(normalized.bpjsAllowance)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500">Bonus Slip</p>
                        <p
                          className={`font-mono ${
                            normalized.bonusAmount === null
                              ? 'italic text-zinc-500'
                              : 'text-emerald-300'
                          }`}
                        >
                          {normalized.bonusAmount === null
                            ? 'null'
                            : `+${formatRupiah(normalized.bonusAmount)}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500">Pot. Izin</p>
                        <p className="font-mono text-rose-300">
                          -{formatRupiah(normalized.deductionIzin)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#c9a96e]">Take Home Pay</p>
                        <p className="font-mono font-bold text-[#e3c998]">
                          {formatRupiah(takeHomePay)}
                        </p>
                      </div>
                    </div>

                    {slip.attachmentName && (
                      <a
                        href={buildProtectedFileUrl('payslip', slip.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 hover:text-[#e3c998]"
                      >
                        <FiFileText size={12} className="text-[#c9a96e]" />
                        Lampiran: {slip.attachmentName}
                      </a>
                    )}
                  </div>
                )
              })}
          </section>
        </div>
      )}

      {/* TAB 2: KELOLA BONUS DIVISI */}
      {activeTab === 'bonuses' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddBonusFromFinance}
            className="lg:col-span-5 rounded-3xl border border-[#c9a96e]/25 bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4 h-fit"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                Bonus Terpisah dari Slip Gaji
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-white">
                Tambah Bonus Langsung (Finance)
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Untuk klaim bawahan divisi, review &amp; edit kiriman Kepala Divisi di
                daftar kanan lalu kirim balik ke karyawan.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Penerima Bonus
              </label>
              <select
                value={financeBonusForm.recipientId}
                onChange={(e) =>
                  setFinanceBonusForm((prev) => ({
                    ...prev,
                    recipientId: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
              >
                {filteredRecipients.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.fullName} — {r.role} ({r.branchName})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Periode Bulan
                </label>
                <input
                  type="month"
                  value={financeBonusForm.period}
                  onChange={(e) =>
                    setFinanceBonusForm((prev) => ({
                      ...prev,
                      period: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Nominal (Rp)
                </label>
                <div className="relative">
                  <FiDollarSign className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    value={financeBonusForm.amount}
                    onChange={(e) =>
                      setFinanceBonusForm((prev) => ({
                        ...prev,
                        amount: e.target.value,
                      }))
                    }
                    placeholder="500000"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-8 pr-3 font-mono text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Judul / Keterangan Bonus
              </label>
              <input
                type="text"
                value={financeBonusForm.title}
                onChange={(e) =>
                  setFinanceBonusForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Misal: Bonus kinerja cabang akhir tahun"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Catatan <span className="text-zinc-500">(Opsional)</span>
              </label>
              <textarea
                rows={2}
                value={financeBonusForm.note}
                onChange={(e) =>
                  setFinanceBonusForm((prev) => ({ ...prev, note: e.target.value }))
                }
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-3 text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer"
            >
              <FiPlus size={16} />
              <span>Tambahkan &amp; Kirim Bonus</span>
            </button>
          </form>

          <section className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white">
                <FiAward className="text-[#c9a96e]" />
                Klaim Bonus Divisi &amp; Pimpinan
              </h3>
              <select
                value={bonusStatusFilter}
                onChange={(e) => setBonusStatusFilter(e.target.value)}
                className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-1.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
              >
                <option value="ALL">Semua Tahap</option>
                <option value="pending_finance">Siap Review Finance</option>
                <option value="pending_head">Menunggu Kepala Divisi</option>
                <option value="approved">Dikembalikan ke Penerima</option>
                <option value="rejected">Ditolak</option>
              </select>
            </div>

            {bonuses
              .filter(
                (b) =>
                  (branchFilter === 'ALL' || b.branchCode === branchFilter) &&
                  (roleFilter === 'ALL' || b.recipientRole === roleFilter) &&
                  (bonusStatusFilter === 'ALL' || b.status === bonusStatusFilter)
              )
              .map((b) => {
                const statusMeta =
                  BONUS_STATUS_META[b.status] || BONUS_STATUS_META.pending_head
                const items = Array.isArray(b.items) ? b.items : []
                const { hasNominal, total } = calculateBonusClaimTotal(b)

                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-white/[0.09] bg-[#121216]/90 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {b.recipientName}{' '}
                          <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                            {b.recipientRole}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-400">
                          {b.branchName} · Periode{' '}
                          <span className="font-mono text-zinc-200">
                            {b.period}
                          </span>{' '}
                          · Diajukan oleh{' '}
                          <strong className="text-zinc-200">
                            {b.submittedByRole}
                          </strong>
                        </p>
                      </div>

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="space-y-1.5 rounded-xl bg-white/[0.03] p-3 text-xs">
                      {items.map((item, idx) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 border-b border-white/[0.05] pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <span className="text-zinc-200">
                            {idx + 1}. {item.title}
                          </span>
                          <span
                            className={`shrink-0 font-mono ${
                              item.amount !== null
                                ? 'font-semibold text-[#e3c998]'
                                : 'italic text-zinc-500'
                            }`}
                          >
                            {item.amount !== null
                              ? formatRupiah(item.amount)
                              : 'Menunggu Kadiv'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-zinc-400">
                        {b.financeNote || b.headNote || b.note || '-'}
                      </span>
                      <span className="font-mono text-sm font-bold text-white">
                        Total:{' '}
                        <span className="text-[#e3c998]">
                          {hasNominal ? formatRupiah(total) : '-'}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {b.status === 'pending_head' && (
                        <span className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                          Menunggu Kepala Divisi input nominal item
                        </span>
                      )}

                      {b.status === 'pending_finance' && (
                        <button
                          type="button"
                          onClick={() => handleReturnApprovedBonus(b)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                        >
                          <FiCheck size={13} />
                          Setujui &amp; Kirim Balik ke Penerima
                        </button>
                      )}

                      {(b.status === 'pending_finance' || b.status === 'approved') && (
                        <button
                          type="button"
                          onClick={() => handleEditBonusItems(b)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96e]/35 bg-[#c9a96e]/10 px-3 py-1.5 text-xs font-semibold text-[#e3c998] hover:bg-[#c9a96e]/20 cursor-pointer"
                        >
                          <FiEdit2 size={13} />
                          Edit Nominal
                        </button>
                      )}

                      {b.status === 'pending_finance' && (
                        <button
                          type="button"
                          onClick={() => handleRejectBonus(b.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          Tolak
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteBonus(b.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
                      >
                        <FiTrash2 size={13} />
                        Hapus
                      </button>
                    </div>
                  </div>
                )
              })}
          </section>
        </div>
      )}

      <PayslipPreviewModal slip={previewSlip} onClose={() => setPreviewSlip(null)} />
    </div>
  )
}
