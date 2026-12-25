import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  FiCalendar,
  FiCheckCircle,
  FiFileText,
  FiInfo,
  FiPlus,
  FiSend,
  FiX,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import FileUploadBox from '@/components/ui/FileUploadBox'
import PaginationControls from '@/components/ui/PaginationControls'
import RichTextEditor from '@/components/ui/RichTextEditor'
import { usePagination } from '@/hooks/usePagination'
import { buildProtectedFileUrl } from '@/utils/auth'
import { isRichTextEmpty, sanitizeHtml } from '@/utils/sanitizeHtml'

const ANNUAL_LIMIT = 10

export default function LeaveRequestManager({
  todayIso,
  approverLabel = 'atasan',
  requests = [],
  quota = {},
  onSubmitLeave,
}) {
  const { refreshContext } = useOutletContext() || {}
  const [activeTab, setActiveTab] = useState('cuti') // 'cuti' | 'sakit' | 'izin'
  const [submitting, setSubmitting] = useState(false)

  // Form Sakit
  const [sakitDateInput, setSakitDateInput] = useState(todayIso)
  const [sakitDates, setSakitDates] = useState([todayIso])
  const [sakitReason, setSakitReason] = useState('')
  const [sakitFiles, setSakitFiles] = useState([])

  // Form Izin
  const [izinDateInput, setIzinDateInput] = useState(todayIso)
  const [izinDates, setIzinDates] = useState([todayIso])
  const [izinReason, setIzinReason] = useState('')
  const [izinFiles, setIzinFiles] = useState([])

  // Form Cuti
  const [cutiDateInput, setCutiDateInput] = useState(todayIso)
  const [cutiDates, setCutiDates] = useState([])
  const [cutiReasonMode, setCutiReasonMode] = useState('text') // 'text' | 'file'
  const [cutiReason, setCutiReason] = useState('')
  const [cutiFiles, setCutiFiles] = useState([])

  const remainingAnnual = quota.remainingAnnual ?? ANNUAL_LIMIT
  const effectiveMonthlyMax = quota.effectiveMonthlyMax ?? 5
  const canRequestCuti = quota.canRequestCuti ?? effectiveMonthlyMax >= 2

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    startIndex,
    paginatedItems,
    setPage,
    resetPage,
  } = usePagination(requests, 5)

  const addDateToList = (dateStr, list, setList) => {
    if (!dateStr || list.includes(dateStr)) return
    setList([...list, dateStr].sort())
  }

  const removeDateFromList = (dateStr, list, setList) => {
    setList(list.filter((d) => d !== dateStr))
  }

  const handleSubmitSakit = async (e) => {
    e.preventDefault()
    if (sakitDates.length === 0) {
      Swal.fire({
        icon: 'error',
        title: 'Pilih Tanggal Sakit',
        text: 'Tambahkan minimal 1 tanggal sakit.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (sakitFiles.length === 0) {
      Swal.fire({
        icon: 'error',
        title: 'Surat Dokter Wajib Diupload',
        text: 'Pengajuan sakit wajib melampirkan minimal 1 file surat dokter (PDF/PNG/JPG, maks 3 MB/file).',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    setSubmitting(true)
    try {
      await onSubmitLeave({
        leaveType: 'sakit',
        dates: sakitDates,
        reasonHtml: sakitReason,
        files: sakitFiles,
      })
      setSakitReason('')
      setSakitFiles([])
      resetPage()
      await refreshContext?.()
      Swal.fire({
        icon: 'success',
        title: 'Pengajuan Sakit Tercatat',
        text: 'Status sakit dan surat dokter langsung tersimpan untuk dipantau atasan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Mengirim',
        text: err.response?.data?.message || 'Gagal mengirim pengajuan sakit.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitIzin = async (e) => {
    e.preventDefault()
    if (izinDates.length === 0) {
      Swal.fire({
        icon: 'error',
        title: 'Pilih Tanggal Izin',
        text: 'Tambahkan minimal 1 tanggal izin.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (isRichTextEmpty(izinReason)) {
      Swal.fire({
        icon: 'error',
        title: 'Alasan Izin Wajib Diisi',
        text: 'Mohon isi kolom alasan izin terlebih dahulu.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    setSubmitting(true)
    try {
      await onSubmitLeave({
        leaveType: 'izin',
        dates: izinDates,
        reasonHtml: izinReason,
        files: izinFiles,
      })
      setIzinReason('')
      setIzinFiles([])
      resetPage()
      await refreshContext?.()
      Swal.fire({
        icon: 'success',
        title: 'Pengajuan Izin Tercatat',
        text: 'Status izin langsung tersimpan tanpa perlu approval.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Mengirim',
        text: err.response?.data?.message || 'Gagal mengirim pengajuan izin.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitCuti = async (e) => {
    e.preventDefault()
    if (!canRequestCuti) {
      Swal.fire({
        icon: 'warning',
        title: 'Kuota Cuti Tidak Mencukupi',
        text: `Sisa maksimal bulan ini hanya ${effectiveMonthlyMax} hari (minimal pengajuan 2 hari).`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (cutiDates.length < 2) {
      Swal.fire({
        icon: 'error',
        title: 'Minimal 2 Tanggal Cuti',
        text: 'Pengajuan cuti minimal memilih 2 hari (boleh berderet atau loncat-loncat).',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (cutiDates.length > effectiveMonthlyMax) {
      Swal.fire({
        icon: 'error',
        title: 'Melebihi Kuota Cuti',
        text: `Maksimal pengajuan yang tersedia saat ini adalah ${effectiveMonthlyMax} hari.`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    const hasText = !isRichTextEmpty(cutiReason)
    const hasFile = cutiFiles.length > 0
    if (cutiReasonMode === 'text' && !hasText && !hasFile) {
      Swal.fire({
        icon: 'error',
        title: 'Alasan Cuti Wajib Diisi',
        text: 'Isi kolom alasan teks atau pilih upload file PDF/gambar.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (cutiReasonMode === 'file' && !hasFile && !hasText) {
      Swal.fire({
        icon: 'error',
        title: 'File Alasan Wajib Diupload',
        text: 'Upload minimal 1 file bukti/surat cuti (PDF/PNG/JPG) atau tulis di kolom teks.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    setSubmitting(true)
    try {
      await onSubmitLeave({
        leaveType: 'cuti',
        dates: cutiDates,
        reasonHtml: cutiReason,
        files: cutiFiles,
      })
      setCutiDates([])
      setCutiReason('')
      setCutiFiles([])
      resetPage()
      await refreshContext?.()
      Swal.fire({
        icon: 'success',
        title: 'Pengajuan Cuti Terkirim',
        text: `Pengajuan cuti masuk ke antrean approval ${approverLabel}.`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Mengirim Cuti',
        text: err.response?.data?.message || 'Gagal mengirim pengajuan cuti.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-[#c9a96e]/25 bg-[#c9a96e]/[0.07] px-4 py-3.5 text-xs text-zinc-200">
        <FiInfo className="mt-0.5 shrink-0 text-[#e3c998]" size={16} />
        <p className="leading-relaxed">
          Menu ini dapat diakses dari <strong>mana saja</strong> (tidak memerlukan WiFi
          kantor). Pengajuan <strong>Sakit &amp; Izin</strong> langsung tercatat tanpa
          approval, sedangkan <strong>Cuti</strong> memerlukan persetujuan{' '}
          <span className="text-[#e3c998] font-medium">{approverLabel}</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-7 backdrop-blur-xl">
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-1.5">
            {[
              { key: 'cuti', label: 'Cuti' },
              { key: 'sakit', label: 'Sakit' },
              { key: 'izin', label: 'Izin' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-xl py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c] shadow'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'cuti' && (
            <form onSubmit={handleSubmitCuti} className="mt-6 space-y-5">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                    Sisa Cuti Tahunan
                  </p>
                  <p className="mt-1 font-serif text-2xl font-semibold text-white">
                    {remainingAnnual}{' '}
                    <span className="font-sans text-xs font-normal text-zinc-400">
                      / {ANNUAL_LIMIT} hari
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#c9a96e]">
                    Maks Bulan Ini
                  </p>
                  <p className="mt-1 font-serif text-2xl font-semibold text-[#e3c998]">
                    {effectiveMonthlyMax}{' '}
                    <span className="font-sans text-xs font-normal text-zinc-400">
                      hari tersedia
                    </span>
                  </p>
                </div>
              </div>

              {!canRequestCuti && (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                  Pengajuan cuti ditutup sementara karena sisa kuota bulan ini &lt; 2
                  hari.
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Pilih Tanggal Cuti (Min. 2 hari, boleh berderet/loncat)
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={cutiDateInput}
                    onChange={(e) => setCutiDateInput(e.target.value)}
                    className="flex-1 rounded-xl border border-white/10 bg-[#18181d] px-3.5 py-2.5 text-base sm:text-sm text-white outline-none focus:border-[#c9a96e]/70"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addDateToList(cutiDateInput, cutiDates, setCutiDates)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96e]/40 bg-[#c9a96e]/10 px-4 py-2.5 text-xs font-semibold text-[#e3c998] hover:bg-[#c9a96e]/20 cursor-pointer"
                  >
                    <FiPlus size={14} /> Tambah
                  </button>
                </div>

                {cutiDates.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {cutiDates.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#c9a96e]/35 bg-[#c9a96e]/10 px-2.5 py-1 font-mono text-xs text-[#e3c998]"
                      >
                        {d}
                        <button
                          type="button"
                          onClick={() =>
                            removeDateFromList(d, cutiDates, setCutiDates)
                          }
                          className="text-zinc-400 hover:text-rose-300 cursor-pointer"
                        >
                          <FiX size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">
                    Alasan Cuti <span className="text-rose-400">* Pilih Salah Satu</span>
                  </label>
                  <div className="flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setCutiReasonMode('text')}
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        cutiReasonMode === 'text'
                          ? 'bg-[#c9a96e] text-[#0a0a0c]'
                          : 'text-zinc-400'
                      }`}
                    >
                      Kolom Teks
                    </button>
                    <button
                      type="button"
                      onClick={() => setCutiReasonMode('file')}
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        cutiReasonMode === 'file'
                          ? 'bg-[#c9a96e] text-[#0a0a0c]'
                          : 'text-zinc-400'
                      }`}
                    >
                      Upload File
                    </button>
                  </div>
                </div>

                {cutiReasonMode === 'text' ? (
                  <RichTextEditor
                    value={cutiReason}
                    onChange={setCutiReason}
                    placeholder="Jelaskan keperluan cuti Anda..."
                  />
                ) : (
                  <FileUploadBox
                    label="Surat / Bukti Cuti (PDF, PNG, JPG)"
                    required
                    maxMb={3}
                    files={cutiFiles}
                    onChange={setCutiFiles}
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || !canRequestCuti}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-3.5 text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <FiSend size={16} />
                <span>Ajukan Cuti ke {approverLabel}</span>
              </button>
            </form>
          )}

          {activeTab === 'sakit' && (
            <form onSubmit={handleSubmitSakit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Tanggal Sakit
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={sakitDateInput}
                    onChange={(e) => setSakitDateInput(e.target.value)}
                    className="flex-1 rounded-xl border border-white/10 bg-[#18181d] px-3.5 py-2.5 text-base sm:text-sm text-white outline-none focus:border-[#c9a96e]/70"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addDateToList(sakitDateInput, sakitDates, setSakitDates)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96e]/40 bg-[#c9a96e]/10 px-4 py-2.5 text-xs font-semibold text-[#e3c998] cursor-pointer"
                  >
                    <FiPlus size={14} /> Tambah
                  </button>
                </div>
                {sakitDates.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {sakitDates.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-300"
                      >
                        {d}
                        <button
                          type="button"
                          onClick={() =>
                            removeDateFromList(d, sakitDates, setSakitDates)
                          }
                          className="text-zinc-400 hover:text-rose-300 cursor-pointer"
                        >
                          <FiX size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <FileUploadBox
                label="Upload Surat Keterangan Dokter"
                required
                maxMb={3}
                files={sakitFiles}
                onChange={setSakitFiles}
              />

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Keterangan Tambahan <span className="text-zinc-500">(Opsional)</span>
                </label>
                <RichTextEditor
                  value={sakitReason}
                  onChange={setSakitReason}
                  placeholder="Catatan tambahan (opsional)..."
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-3.5 text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer disabled:opacity-50"
              >
                <FiCheckCircle size={16} />
                <span>Catat Sakit (Langsung Tercatat)</span>
              </button>
            </form>
          )}

          {activeTab === 'izin' && (
            <form onSubmit={handleSubmitIzin} className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Tanggal Izin
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={izinDateInput}
                    onChange={(e) => setIzinDateInput(e.target.value)}
                    className="flex-1 rounded-xl border border-white/10 bg-[#18181d] px-3.5 py-2.5 text-base sm:text-sm text-white outline-none focus:border-[#c9a96e]/70"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addDateToList(izinDateInput, izinDates, setIzinDates)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96e]/40 bg-[#c9a96e]/10 px-4 py-2.5 text-xs font-semibold text-[#e3c998] cursor-pointer"
                  >
                    <FiPlus size={14} /> Tambah
                  </button>
                </div>
                {izinDates.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {izinDates.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 font-mono text-xs text-sky-300"
                      >
                        {d}
                        <button
                          type="button"
                          onClick={() =>
                            removeDateFromList(d, izinDates, setIzinDates)
                          }
                          className="text-zinc-400 hover:text-rose-300 cursor-pointer"
                        >
                          <FiX size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Alasan Izin <span className="text-rose-400">* Wajib</span>
                </label>
                <RichTextEditor
                  value={izinReason}
                  onChange={setIzinReason}
                  placeholder="Tuliskan alasan izin Anda..."
                />
              </div>

              <FileUploadBox
                label="Lampiran Pendukung (Opsional)"
                required={false}
                maxMb={3}
                files={izinFiles}
                onChange={setIzinFiles}
              />

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-3.5 text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer disabled:opacity-50"
              >
                <FiCheckCircle size={16} />
                <span>Catat Izin (Langsung Tercatat)</span>
              </button>
            </form>
          )}
        </section>

        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-3">
            <h3 className="font-serif text-2xl font-semibold text-white">
              Riwayat Pengajuan Saya
            </h3>
            {paginatedItems.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Belum ada riwayat pengajuan sakit, izin, atau cuti.
              </p>
            ) : (
              paginatedItems.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#e3c998]">
                      {req.type}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        req.status === 'approved' || req.status === 'recorded'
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
                        className="inline-flex items-center gap-1 rounded bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-zinc-200"
                      >
                        <FiCalendar size={10} className="text-[#c9a96e]" />
                        {d}
                      </span>
                    ))}
                  </div>

                  {req.reasonHtml && (
                    <div
                      className="rounded-xl bg-black/25 p-2.5 text-xs text-zinc-300"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeHtml(req.reasonHtml),
                      }}
                    />
                  )}

                  {Array.isArray(req.files) && req.files.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {req.files.map((f, idx) =>
                        typeof f === 'string' ? (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-300"
                          >
                            <FiFileText size={11} className="text-[#c9a96e]" />
                            {f}
                          </span>
                        ) : (
                          <a
                            key={f.id}
                            href={buildProtectedFileUrl('leave', f.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-200 hover:border-[#c9a96e]/50"
                          >
                            <FiFileText size={11} className="text-[#c9a96e]" />
                            {f.name}
                          </a>
                        )
                      )}
                    </div>
                  )}

                  {req.note && (
                    <p className="text-[11px] text-zinc-400">Catatan: {req.note}</p>
                  )}
                </div>
              ))
            )}
          </div>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            startIndex={startIndex}
            onPageChange={setPage}
            itemLabel="pengajuan"
          />
        </aside>
      </div>
    </div>
  )
}
