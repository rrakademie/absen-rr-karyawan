import { FiDownload, FiX } from 'react-icons/fi'
import {
  calculatePayslipTotals,
  downloadPayslipPdf,
  formatNominalId,
} from '@/utils/currency'

function RraCrestBadge({ compact = false }) {
  return (
    <div
      className={`inline-flex flex-col items-center select-none ${
        compact ? 'scale-90' : ''
      }`}
    >
      <div className="relative flex h-16 w-14 flex-col items-center justify-center rounded-b-2xl border-2 border-[#b8942e] bg-gradient-to-b from-[#d4b04c] via-[#b8942e] to-[#8a6a18] shadow-sm">
        <div className="flex h-9 w-9 items-center justify-center border border-white/50 bg-[#991b1b] font-serif text-base font-extrabold tracking-tight text-white">
          RЯ
        </div>
        <div className="mt-1 w-16 bg-[#c59b27] py-0.5 text-center text-[6px] font-bold uppercase tracking-wider text-zinc-900 shadow">
          Rudi Russel Akademie
        </div>
      </div>
    </div>
  )
}

export default function PayslipPreviewModal({ slip, onClose }) {
  if (!slip) return null

  const { normalized, totalIncome, totalDeduction, takeHomePay, terbilang } =
    calculatePayslipTotals(slip)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#c9a96e]/30 bg-[#121216] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
              Format Resmi Slip Gaji RRA
            </p>
            <h3 className="font-serif text-xl font-semibold text-white">
              {normalized.recipientName} · {normalized.slipDate}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadPayslipPdf(normalized)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-2 text-xs font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer"
            >
              <FiDownload size={14} />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup preview"
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-zinc-300 transition hover:bg-white/[0.1] hover:text-white cursor-pointer"
            >
              <FiX size={18} />
            </button>
          </div>
        </div>

        {/* Printable Document Preview (White Paper) */}
        <div className="overflow-auto bg-zinc-900/90 p-4 sm:p-6">
          <div className="mx-auto min-w-[740px] max-w-[920px] border-2 border-zinc-900 bg-white p-5 sm:p-6 text-zinc-900 shadow-xl font-sans">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-3">
              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold tracking-wide text-black">
                  SLIP GAJI
                </h2>
                <div className="w-60 bg-[#256db2] px-2.5 py-1 text-sm font-bold italic text-white">
                  {normalized.slipDate}
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="text-right">
                  <p className="text-xl font-extrabold tracking-wide text-black">
                    RUDI RÜSSEL AKADEMIE
                  </p>
                  <p className="mt-1 text-xs text-zinc-800">
                    {normalized.branchAddress}
                  </p>
                  <p className="text-xs font-medium text-zinc-800">
                    {normalized.branchName}
                  </p>
                </div>
                <RraCrestBadge compact />
              </div>
            </div>

            {/* Double Divider */}
            <div className="border-t-2 border-b border-zinc-900 py-[1px]" />

            {/* Recipient Metadata */}
            <div className="grid grid-cols-[150px_16px_1fr] gap-y-1 py-4 text-xs sm:text-sm font-medium text-zinc-900">
              <span>NAMA</span>
              <span>:</span>
              <span className="font-semibold">
                {String(normalized.recipientName || '').toUpperCase()}
              </span>

              <span>JABATAN</span>
              <span>:</span>
              <span>{normalized.jobTitle}</span>

              <span>STATUS</span>
              <span>:</span>
              <span>{normalized.employmentStatus}</span>
            </div>

            {/* Table Columns Header */}
            <div className="grid grid-cols-2 gap-8 border-y border-zinc-900 py-1.5 text-xs sm:text-sm font-bold text-black">
              <span>PENDAPATAN BONUS</span>
              <span>POTONGAN</span>
            </div>

            {/* Table Columns Body */}
            <div className="grid grid-cols-2 gap-8 py-2 text-xs text-zinc-900">
              {/* Left: Pendapatan */}
              <div className="space-y-2">
                <div className="grid grid-cols-[190px_14px_1fr] items-end border-b border-dashed border-zinc-500 pb-1.5">
                  <span>Gaji Pokok</span>
                  <span>:</span>
                  <span className="font-mono font-medium">
                    Rp {formatNominalId(normalized.baseSalary)}
                  </span>
                </div>
                <div className="grid grid-cols-[190px_14px_1fr] items-end border-b border-dashed border-zinc-500 pb-1.5">
                  <span>Tunjangan Tempat Tinggal &amp; Transport</span>
                  <span>:</span>
                  <span className="font-mono font-medium">
                    Rp {formatNominalId(normalized.housingTransportAllowance)}
                  </span>
                </div>
                <div className="grid grid-cols-[190px_14px_1fr] items-end border-b border-dashed border-zinc-500 pb-1.5">
                  <span>Tunjangan BPJS</span>
                  <span>:</span>
                  <span className="font-mono font-medium">
                    Rp {formatNominalId(normalized.bpjsAllowance)}
                  </span>
                </div>
                <div className="grid grid-cols-[190px_14px_1fr] items-end pb-1">
                  <span>Bonus</span>
                  <span>:</span>
                  <span
                    className={`font-mono ${
                      normalized.bonusAmount === null
                        ? 'italic text-zinc-500'
                        : 'font-semibold text-emerald-800'
                    }`}
                  >
                    {normalized.bonusAmount === null
                      ? '- (null)'
                      : `Rp ${formatNominalId(normalized.bonusAmount)}`}
                  </span>
                </div>
              </div>

              {/* Right: Potongan */}
              <div className="space-y-2">
                <div className="grid grid-cols-[160px_14px_1fr] items-end border-b border-dashed border-zinc-500 pb-1.5">
                  <span>Izin</span>
                  <span>:</span>
                  <span className="font-mono font-medium">
                    {totalDeduction > 0
                      ? `Rp ${formatNominalId(totalDeduction)}`
                      : '-'}
                  </span>
                </div>
                <div className="h-8 border-b border-dashed border-zinc-400" />
              </div>
            </div>

            {/* Totals Row */}
            <div className="grid grid-cols-2 gap-8 border-y border-zinc-900 py-2 text-xs sm:text-sm font-bold text-black">
              <div className="grid grid-cols-[190px_14px_1fr]">
                <span>Jumlah Pendapatan</span>
                <span>:</span>
                <span className="font-mono">
                  RP {formatNominalId(totalIncome)}
                </span>
              </div>
              <div className="grid grid-cols-[160px_14px_1fr]">
                <span>Jumlah Potongan</span>
                <span>:</span>
                <span className="font-mono">
                  {totalDeduction > 0
                    ? `Rp. ${formatNominalId(totalDeduction)}`
                    : 'Rp. -'}
                </span>
              </div>
            </div>

            {/* Take Home Pay, Terbilang & Signature */}
            <div className="mt-4 flex items-start justify-between gap-6">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-48 bg-[#256db2] px-3 py-1.5 text-sm font-bold italic text-white">
                    Take Home Pay
                  </div>
                  <span className="font-bold">:</span>
                  <div className="min-w-[190px] border border-zinc-900 px-3 py-1.5 font-mono text-sm font-bold text-black">
                    Rp {formatNominalId(takeHomePay)}
                  </div>
                </div>

                <div className="pl-[208px]">
                  <p className="text-xs italic text-zinc-800">Terbilang:</p>
                  <div className="mt-1 min-h-[52px] border border-zinc-900 px-3 py-2 text-xs font-medium text-zinc-900">
                    {terbilang}
                  </div>
                </div>
              </div>

              {/* Signature Block */}
              <div className="flex w-44 flex-col items-center pt-1 text-center">
                <p className="text-xs font-bold text-black">Finance</p>
                <div className="my-2 flex h-12 w-12 items-center justify-center rounded border-2 border-[#991b1b]/70 bg-[#991b1b]/10 font-serif text-base font-extrabold text-[#991b1b]/80">
                  RЯ
                </div>
                <div className="w-36 border-t border-zinc-900 pt-1 text-xs font-bold text-black">
                  {normalized.financeSignerName}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

