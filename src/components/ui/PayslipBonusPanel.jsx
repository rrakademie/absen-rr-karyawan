import { useState } from 'react'
import {
  FiAward,
  FiCheckCircle,
  FiDollarSign,
  FiDownload,
  FiEye,
  FiFileText,
  FiPlus,
  FiSend,
  FiTrash2,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import PayslipPreviewModal from '@/components/ui/PayslipPreviewModal'
import {
  BONUS_STATUS_META,
  calculateBonusClaimTotal,
  calculatePayslipTotals,
  downloadPayslipPdf,
  formatRupiah,
} from '@/utils/currency'

let bonusTempSeq = 3000
const nextBonusId = () => {
  bonusTempSeq += 1
  return bonusTempSeq
}

export default function PayslipBonusPanel({
  currentUser,
  payslips,
  bonuses,
  onAddBonus,
  onUpdateBonus,
  teamRecipients = [],
  canInputForTeam = false,
}) {
  const [activeTab, setActiveTab] = useState('payslips') // 'payslips' | 'bonuses'
  const [periodFilter, setPeriodFilter] = useState('ALL')
  const [bonusStatusFilter, setBonusStatusFilter] = useState('ALL')
  const [previewSlip, setPreviewSlip] = useState(null)

  // State form pengajuan klaim bonus (multi-item tanpa nominal untuk karyawan; kadiv bisa ajukan ke finance)
  const [claimPeriod, setClaimPeriod] = useState('2026-12')
  const [claimNote, setClaimNote] = useState('')
  const [draftItems, setDraftItems] = useState([
    { id: 1, title: '', amount: '' },
  ])

  // Draft input nominal Kepala Divisi per klaim bawahan: { [bonusId]: { items: { [itemId]: '300000' }, headNote: '' } }
  const [headDrafts, setHeadDrafts] = useState({})

  const myPayslips = payslips.filter(
    (p) =>
      p.recipientId === currentUser.id &&
      (periodFilter === 'ALL' || p.period === periodFilter)
  )

  const teamIds = teamRecipients.map((t) => t.id)
  const subordinateClaims = canInputForTeam
    ? bonuses.filter(
        (b) =>
          teamIds.includes(b.recipientId) &&
          (bonusStatusFilter === 'ALL' || b.status === bonusStatusFilter)
      )
    : []

  const pendingHeadCount = canInputForTeam
    ? bonuses.filter(
        (b) => teamIds.includes(b.recipientId) && b.status === 'pending_head'
      ).length
    : 0

  const myClaims = bonuses.filter((b) => b.recipientId === currentUser.id)

  const handleAddDraftRow = () => {
    setDraftItems((prev) => [
      ...prev,
      { id: nextBonusId(), title: '', amount: '' },
    ])
  }

  const handleRemoveDraftRow = (rowId) => {
    if (draftItems.length <= 1) return
    setDraftItems((prev) => prev.filter((row) => row.id !== rowId))
  }

  const handleChangeDraftRow = (rowId, field, value) => {
    setDraftItems((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    )
  }

  const handleSubmitOwnClaim = async (e) => {
    e.preventDefault()
    const cleanedItems = draftItems
      .map((item) => ({
        title: item.title.trim(),
        amount:
          currentUser.kind === 'management' && item.amount !== ''
            ? Number(item.amount) || 0
            : null,
      }))
      .filter((item) => item.title.length > 0)

    if (cleanedItems.length === 0) {
      Swal.fire({
        icon: 'error',
        title: 'Judul Bonus Wajib Diisi',
        text: 'Tambahkan minimal 1 judul/keterangan klaim bonus sebelum mengirim.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    const initialStatus =
      currentUser.kind === 'management' ? 'pending_finance' : 'pending_head'

    try {
      await onAddBonus({
        recipientId: currentUser.id,
        period: claimPeriod,
        items: cleanedItems,
        note: claimNote.trim(),
      })

      setDraftItems([{ id: nextBonusId(), title: '', amount: '' }])
      setClaimNote('')

      Swal.fire({
        icon: 'success',
        title:
          initialStatus === 'pending_head'
            ? 'Klaim Dikirim ke Kepala Divisi'
            : 'Usulan Bonus Dikirim ke Finance',
        text:
          initialStatus === 'pending_head'
            ? `${cleanedItems.length} item klaim bonus berhasil dikirim. Kepala Divisi akan mengisi nominal sebelum meneruskannya ke Finance.`
            : `${cleanedItems.length} item usulan bonus berhasil dikirim ke Finance.`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Mengirim Bonus',
        text: err.response?.data?.message || 'Terjadi kesalahan saat menyimpan klaim.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  const getDraftAmountValue = (bonus, item) => {
    const draft = headDrafts[bonus.id]?.items?.[item.id]
    if (draft !== undefined) return draft
    return item.amount !== null && item.amount !== undefined
      ? String(item.amount)
      : ''
  }

  const handleChangeHeadItemAmount = (bonusId, itemId, value) => {
    setHeadDrafts((prev) => ({
      ...prev,
      [bonusId]: {
        ...prev[bonusId],
        items: {
          ...(prev[bonusId]?.items || {}),
          [itemId]: value,
        },
      },
    }))
  }

  const handleChangeHeadNote = (bonusId, value) => {
    setHeadDrafts((prev) => ({
      ...prev,
      [bonusId]: {
        ...prev[bonusId],
        headNote: value,
      },
    }))
  }

  const handleHeadSendToFinance = async (bonus) => {
    const items = Array.isArray(bonus.items) ? bonus.items : []
    const pricedItems = items.map((item) => {
      const raw = getDraftAmountValue(bonus, item)
      const numeric = raw === '' ? NaN : Number(raw)
      return { ...item, numeric }
    })

    if (pricedItems.some((i) => Number.isNaN(i.numeric) || i.numeric <= 0)) {
      Swal.fire({
        icon: 'warning',
        title: 'Lengkapi Nominal Setiap Item',
        text: 'Sebagai Kepala Divisi, isi nominal (> Rp 0) untuk seluruh item klaim bawahan sebelum mengirim ke Finance.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    const updated = {
      ...bonus,
      items: pricedItems.map(({ id, title, numeric }) => ({
        id,
        title,
        amount: numeric,
      })),
      headNote: (headDrafts[bonus.id]?.headNote ?? bonus.headNote ?? '').trim(),
      status: 'pending_finance',
      updatedAt: new Date().toISOString().slice(0, 10),
    }

    try {
      await onUpdateBonus?.(updated)
      const { total } = calculateBonusClaimTotal(updated)

      Swal.fire({
        icon: 'success',
        title: 'Dikirim ke Finance',
        text: `Klaim bonus ${bonus.recipientName} total ${formatRupiah(total)} diteruskan ke Finance untuk review & pengiriman balik ke karyawan.`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Mengirim ke Finance',
        text: err.response?.data?.message || 'Terjadi kesalahan saat menyimpan nominal.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Switcher Pemisahan Tegas: Slip Gaji vs Bonus */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('payslips')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'payslips'
                ? 'bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c]'
                : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <FiFileText size={14} />
            Slip Gaji Saya ({myPayslips.length})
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
            <FiAward size={14} />
            <span>
              {canInputForTeam
                ? 'Klaim Bonus Divisi & Pribadi'
                : 'Klaim & Bonus Saya'}
            </span>
            {pendingHeadCount > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0a0a0c]">
                {pendingHeadCount}
              </span>
            )}
          </button>
        </div>

        <span className="rounded-full border border-[#c9a96e]/30 bg-[#c9a96e]/10 px-3 py-1 text-[11px] font-medium text-[#e3c998]">
          Modul Bonus terpisah dari Slip Gaji
        </span>
      </div>

      {/* TAB 1: SLIP GAJI RESMI */}
      {activeTab === 'payslips' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-4 backdrop-blur-xl">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                Payroll Bulanan
              </p>
              <h2 className="mt-0.5 font-serif text-2xl font-semibold text-white">
                Slip Gaji Saya
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Dikirim oleh Finance secara terpisah dari pencairan klaim bonus.
              </p>
            </div>

            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
            >
              <option value="ALL">Semua Periode</option>
              <option value="2026-12">2026-12</option>
              <option value="2026-11">2026-11</option>
            </select>
          </div>

          {myPayslips.length === 0 ? (
            <div className="rounded-3xl border border-white/[0.08] bg-[#121216]/90 p-8 text-center text-xs text-zinc-400">
              Belum ada slip gaji yang dikirim Finance untuk periode ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {myPayslips.map((slip) => {
                const { normalized, totalIncome, takeHomePay, terbilang } =
                  calculatePayslipTotals(slip)

                return (
                  <div
                    key={slip.id}
                    className="rounded-3xl border border-[#c9a96e]/25 bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                          Terkirim · {normalized.sentAt}
                        </span>
                        <h3 className="mt-2 font-serif text-2xl font-semibold text-white">
                          {normalized.slipDate}
                        </h3>
                        <p className="text-xs text-zinc-400">
                          {normalized.recipientName} ({normalized.jobTitle}) ·{' '}
                          {normalized.employmentStatus} · {normalized.branchName}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewSlip(normalized)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.08] cursor-pointer"
                        >
                          <FiEye size={14} />
                          Lihat Format Slip
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadPayslipPdf(normalized)}
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-2 text-xs font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer"
                        >
                          <FiDownload size={14} />
                          Download PDF
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl bg-white/[0.03] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Gaji Pokok
                        </p>
                        <p className="mt-1 font-mono text-xs sm:text-sm font-semibold text-zinc-100">
                          {formatRupiah(normalized.baseSalary)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.03] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Tunj. Tinggal &amp; Transport
                        </p>
                        <p className="mt-1 font-mono text-xs sm:text-sm font-semibold text-zinc-100">
                          {formatRupiah(normalized.housingTransportAllowance)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.03] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Tunjangan BPJS
                        </p>
                        <p className="mt-1 font-mono text-xs sm:text-sm font-semibold text-zinc-100">
                          {formatRupiah(normalized.bpjsAllowance)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.03] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Bonus di Slip
                        </p>
                        <p
                          className={`mt-1 font-mono text-xs sm:text-sm font-semibold ${
                            normalized.bonusAmount === null
                              ? 'italic text-zinc-500'
                              : 'text-emerald-300'
                          }`}
                        >
                          {normalized.bonusAmount === null
                            ? '- (null)'
                            : `+ ${formatRupiah(normalized.bonusAmount)}`}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.03] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Potongan (Izin)
                        </p>
                        <p className="mt-1 font-mono text-xs sm:text-sm font-semibold text-rose-300">
                          {normalized.deductionIzin > 0
                            ? `- ${formatRupiah(normalized.deductionIzin)}`
                            : '-'}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#c9a96e]/30 bg-[#c9a96e]/10 p-3">
                        <p className="text-[10px] uppercase tracking-wider text-[#c9a96e]">
                          Take Home Pay
                        </p>
                        <p className="mt-1 font-mono text-xs sm:text-sm font-bold text-[#e3c998]">
                          {formatRupiah(takeHomePay)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/25 px-3.5 py-2 text-[11px] text-zinc-400">
                      <span>
                        Jumlah Pendapatan:{' '}
                        <strong className="font-mono text-zinc-200">
                          {formatRupiah(totalIncome)}
                        </strong>
                      </span>
                      <span className="italic text-zinc-300">
                        Terbilang: {terbilang}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: KLAIM & INPUT BONUS (TERPISAH DARI SLIP GAJI) */}
      {activeTab === 'bonuses' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Jika KEPALA DIVISI (mstr-*): Kolom Kiri Tampilkan Klaim Bawahan Divisi untuk Diisi Nominal */}
          {canInputForTeam ? (
            <section className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c9a96e]/25 bg-[#121216]/90 p-5 backdrop-blur-xl">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                    Alur Tahap 2 · Kepala Divisi
                  </p>
                  <h2 className="mt-0.5 font-serif text-2xl font-semibold text-white">
                    Klaim Bonus Karyawan Bawahan Divisi
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Isi nominal Rp untuk setiap judul klaim yang diajukan bawahan
                    Anda, lalu kirim ke <span className="text-[#e3c998]">Finance</span>.
                  </p>
                </div>

                <select
                  value={bonusStatusFilter}
                  onChange={(e) => setBonusStatusFilter(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="pending_head">Perlu Input Nominal</option>
                  <option value="pending_finance">Menunggu Finance</option>
                  <option value="approved">Disetujui Finance</option>
                </select>
              </div>

              {subordinateClaims.length === 0 ? (
                <div className="rounded-3xl border border-white/[0.08] bg-[#121216]/90 p-8 text-center text-xs text-zinc-400">
                  Belum ada klaim bonus dari karyawan bawahan divisi Anda.
                </div>
              ) : (
                subordinateClaims.map((bonus) => {
                  const statusMeta =
                    BONUS_STATUS_META[bonus.status] || BONUS_STATUS_META.pending_head
                  const isEditableByHead = bonus.status === 'pending_head'
                  const items = Array.isArray(bonus.items) ? bonus.items : []
                  const liveHeadSum = items.reduce(
                    (sum, item) =>
                      sum + (Number(getDraftAmountValue(bonus, item)) || 0),
                    0
                  )
                  const { total } = calculateBonusClaimTotal(bonus)

                  return (
                    <div
                      key={bonus.id}
                      className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 space-y-4 backdrop-blur-xl"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {bonus.recipientName}{' '}
                            <span className="ml-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#e3c998]">
                              {bonus.recipientRole}
                            </span>
                          </p>
                          <p className="text-xs text-zinc-400">
                            {bonus.branchName} · Periode{' '}
                            <span className="font-mono text-zinc-200">
                              {bonus.period}
                            </span>{' '}
                            · {items.length} item klaim
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      {bonus.note && (
                        <p className="rounded-xl bg-white/[0.025] px-3 py-2 text-xs text-zinc-400">
                          Catatan karyawan: {bonus.note}
                        </p>
                      )}

                      <div className="space-y-2.5">
                        {items.map((item, idx) => (
                          <div
                            key={item.id}
                            className="flex flex-col gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                                Item #{idx + 1}
                              </p>
                              <p className="text-xs font-medium text-white">
                                {item.title}
                              </p>
                            </div>

                            {isEditableByHead ? (
                              <div className="relative w-full sm:w-48">
                                <FiDollarSign className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                                <input
                                  type="number"
                                  min="0"
                                  step="10000"
                                  value={getDraftAmountValue(bonus, item)}
                                  onChange={(e) =>
                                    handleChangeHeadItemAmount(
                                      bonus.id,
                                      item.id,
                                      e.target.value
                                    )
                                  }
                                  placeholder="Input nominal Rp"
                                  className="w-full rounded-xl border border-[#c9a96e]/35 bg-[#18181d] py-2 pl-8 pr-3 font-mono text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]"
                                />
                              </div>
                            ) : (
                              <span className="font-mono text-xs font-bold text-[#e3c998]">
                                {item.amount !== null
                                  ? formatRupiah(item.amount)
                                  : '-'}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      {isEditableByHead ? (
                        <div className="space-y-3 border-t border-white/[0.07] pt-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-400">
                              Total Nominal ke Finance
                            </span>
                            <span className="font-mono text-sm font-bold text-[#e3c998]">
                              {formatRupiah(liveHeadSum)}
                            </span>
                          </div>

                          <input
                            type="text"
                            value={
                              headDrafts[bonus.id]?.headNote ?? bonus.headNote ?? ''
                            }
                            onChange={(e) =>
                              handleChangeHeadNote(bonus.id, e.target.value)
                            }
                            placeholder="Catatan evaluasi Kepala Divisi (opsional)..."
                            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
                          />

                          <button
                            type="button"
                            onClick={() => handleHeadSendToFinance(bonus)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-2.5 text-xs font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer"
                          >
                            <FiSend size={14} />
                            <span>Simpan Nominal &amp; Kirim ke Finance</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-xs">
                          <span className="text-zinc-400">
                            {bonus.financeNote
                              ? `Finance: ${bonus.financeNote}`
                              : bonus.headNote
                                ? `Kadiv: ${bonus.headNote}`
                                : 'Menunggu proses berikutnya'}
                          </span>
                          <span className="font-mono font-bold text-emerald-300">
                            Total: {formatRupiah(total)}
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </section>
          ) : (
            /* KARYAWAN BIASA / GEN-MAN: Form Multi-Item Tambah-Hapus TANPA Nominal */
            <form
              onSubmit={handleSubmitOwnClaim}
              className="lg:col-span-5 rounded-3xl border border-[#c9a96e]/25 bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4 h-fit"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                  {currentUser.kind === 'management'
                    ? 'Usulan Bonus Pribadi'
                    : 'Alur Tahap 1 · Pengajuan Karyawan'}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-white">
                  Ajukan Klaim Bonus
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {currentUser.kind === 'management'
                    ? 'Tambahkan satu atau beberapa keterangan bonus untuk diajukan ke Finance.'
                    : 'Cukup isi judul/keterangan pencapaian (bisa tambah lebih dari 1 item). Nominal bonus akan diisi oleh Kepala Divisi lalu diverifikasi Finance.'}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Periode Bulan
                </label>
                <input
                  type="month"
                  value={claimPeriod}
                  onChange={(e) => setClaimPeriod(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3 py-2.5 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                />
              </div>

              {/* Multi-item Tambah & Hapus */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    Daftar Keterangan Bonus <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddDraftRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#c9a96e]/40 bg-[#c9a96e]/10 px-2.5 py-1 text-[11px] font-semibold text-[#e3c998] hover:bg-[#c9a96e]/20 cursor-pointer"
                  >
                    <FiPlus size={12} />
                    Tambah Item
                  </button>
                </div>

                {draftItems.map((row, idx) => (
                  <div
                    key={row.id}
                    className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        Keterangan #{idx + 1}
                      </span>
                      {draftItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftRow(row.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <FiTrash2 size={12} />
                          Hapus
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={row.title}
                      onChange={(e) =>
                        handleChangeDraftRow(row.id, 'title', e.target.value)
                      }
                      placeholder="Contoh: Tambahan kelas persiapan B1 / handle event cabang"
                      className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
                    />

                    {currentUser.kind === 'management' && (
                      <div className="relative">
                        <FiDollarSign className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="number"
                          min="0"
                          step="10000"
                          value={row.amount}
                          onChange={(e) =>
                            handleChangeDraftRow(row.id, 'amount', e.target.value)
                          }
                          placeholder="Usulan nominal Rp (opsional)"
                          className="w-full rounded-xl border border-white/10 bg-[#18181d] py-2 pl-8 pr-3 font-mono text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Catatan Tambahan <span className="text-zinc-500">(Opsional)</span>
                </label>
                <textarea
                  rows={2}
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                  placeholder="Keterangan singkat pendukung klaim..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-3 text-xs sm:text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer"
              >
                <FiSend size={15} />
                <span>
                  {currentUser.kind === 'management'
                    ? 'Kirim Usulan ke Finance'
                    : 'Kirim Klaim ke Kepala Divisi'}
                </span>
              </button>
            </form>
          )}

          {/* Kolom Kanan: Riwayat Klaim Pribadi + (khusus mstr-*) Form Usulan Pribadi ke Finance */}
          <aside
            className={`${
              canInputForTeam ? 'lg:col-span-5' : 'lg:col-span-7'
            } space-y-5`}
          >
            {canInputForTeam && (
              <form
                onSubmit={handleSubmitOwnClaim}
                className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 backdrop-blur-xl space-y-3.5"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                    Usulan Pribadi Kepala Divisi
                  </p>
                  <h3 className="mt-0.5 font-serif text-xl font-semibold text-white">
                    Ajukan Bonus Saya ke Finance
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <input
                    type="month"
                    value={claimPeriod}
                    onChange={(e) => setClaimPeriod(e.target.value)}
                    className="rounded-xl border border-white/10 bg-[#18181d] px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-[#c9a96e]/70"
                  />
                  <button
                    type="button"
                    onClick={handleAddDraftRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#c9a96e]/40 bg-[#c9a96e]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#e3c998] hover:bg-[#c9a96e]/20 cursor-pointer"
                  >
                    <FiPlus size={12} />
                    Tambah Item
                  </button>
                </div>

                {draftItems.map((row, idx) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-zinc-400">
                        Item #{idx + 1}
                      </span>
                      {draftItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftRow(row.id)}
                          className="text-[10px] text-rose-300 cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={row.title}
                      onChange={(e) =>
                        handleChangeDraftRow(row.id, 'title', e.target.value)
                      }
                      placeholder="Judul / keterangan bonus..."
                      className="w-full rounded-lg border border-white/10 bg-[#18181d] px-3 py-1.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
                    />
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      value={row.amount}
                      onChange={(e) =>
                        handleChangeDraftRow(row.id, 'amount', e.target.value)
                      }
                      placeholder="Usulan nominal Rp"
                      className="w-full rounded-lg border border-white/10 bg-[#18181d] px-3 py-1.5 font-mono text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
                    />
                  </div>
                ))}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#c9a96e]/40 bg-[#c9a96e]/15 px-4 py-2.5 text-xs font-semibold text-[#e3c998] hover:bg-[#c9a96e]/25 cursor-pointer"
                >
                  <FiSend size={13} />
                  <span>Kirim Usulan Pribadi ke Finance</span>
                </button>
              </form>
            )}

            {/* Status & Hasil Klaim Bonus Saya */}
            <div className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-3.5">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-2 font-serif text-xl font-semibold text-white">
                  <FiAward className="text-[#c9a96e]" size={18} />
                  {canInputForTeam
                    ? 'Riwayat Usulan Bonus Saya'
                    : 'Status & Hasil Klaim Bonus Saya'}
                </h4>
                <span className="text-[11px] text-zinc-400">
                  {myClaims.length} pengajuan
                </span>
              </div>

              {myClaims.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Belum ada pengajuan klaim bonus pribadi.
                </p>
              ) : (
                <div className="space-y-3">
                  {myClaims.map((b) => {
                    const statusMeta =
                      BONUS_STATUS_META[b.status] || BONUS_STATUS_META.pending_head
                    const items = Array.isArray(b.items) ? b.items : []
                    const { hasNominal, total } = calculateBonusClaimTotal(b)

                    return (
                      <div
                        key={b.id}
                        className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-xs font-semibold text-zinc-200">
                              Periode {b.period}
                            </p>
                            <p className="text-[11px] text-zinc-400">
                              {items.length} item klaim · Update {b.updatedAt || '-'}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="space-y-1.5 border-t border-white/[0.06] pt-2">
                          {items.map((item, idx) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="text-zinc-200">
                                {idx + 1}. {item.title}
                              </span>
                              <span
                                className={`shrink-0 font-mono ${
                                  item.amount !== null
                                    ? 'font-semibold text-emerald-300'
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

                        {(hasNominal || b.financeNote || b.headNote) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-xs">
                            <span className="text-[11px] text-zinc-400">
                              {b.status === 'approved' && (
                                <span className="inline-flex items-center gap-1 text-emerald-300">
                                  <FiCheckCircle size={12} />
                                  {b.financeNote || 'Dikembalikan Finance ke Anda'}
                                </span>
                              )}
                              {b.status !== 'approved' &&
                                (b.headNote || b.note || '')}
                            </span>

                            {hasNominal && (
                              <span className="font-mono font-bold text-[#e3c998]">
                                Total: {formatRupiah(total)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      <PayslipPreviewModal slip={previewSlip} onClose={() => setPreviewSlip(null)} />
    </div>
  )
}
