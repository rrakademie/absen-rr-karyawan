import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  FiAlertTriangle,
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiFileText,
  FiLogIn,
  FiLogOut,
  FiPlay,
  FiSend,
  FiWifi,
  FiWifiOff,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import FileUploadBox from '@/components/ui/FileUploadBox'
import HybridDaySelector from '@/components/ui/HybridDaySelector'
import RichTextEditor from '@/components/ui/RichTextEditor'
import { isRichTextEmpty, sanitizeHtml } from '@/utils/sanitizeHtml'
import { formatShortTimeByZone, getLocalIsoDate, getZoneLabel } from '@/utils/timezone'

const STATUS_BADGES = {
  'Belum Absen': 'border-zinc-500/30 bg-zinc-500/10 text-zinc-300',
  'Absen Datang': 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'Absen Pulang': 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'Belum Absen Pulang': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  'WFH (Sedang Bekerja)': 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  'WFH (Menunggu Approval)': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  WFH: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'WFH (Ditolak)': 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  'WFA (Sedang Bekerja)': 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  'WFA (Menunggu Approval)': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  WFA: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'WFA (Ditolak)': 'border-rose-500/30 bg-rose-500/10 text-rose-300',
}

export default function AttendanceDashboard() {
  const {
    roleConfig,
    branch,
    isOfficeWifi,
    workMode,
    setWorkMode,
    hybridDays,
    setHybridDays,
    isHybridWfhToday,
    profile,
  } = useOutletContext()

  const zoneLabel = getZoneLabel(branch.timezone)
  const todayIso = getLocalIsoDate(new Date(), branch.timezone)

  const [wfoRecord, setWfoRecord] = useState({
    checkInAt: null,
    checkOutAt: null,
  })

  const [wfhReport, setWfhReport] = useState({
    startedAt: null,
    submittedAt: null,
    reportHtml: '',
    files: [],
    approvalStatus: 'none',
  })

  // Guru wajib WFO WiFi kantor; Marketing full WFA; role lain bisa WFH/Hybrid langsung tanpa persetujuan master
  const isWfaMode = roleConfig.isFullWfa || workMode === 'WFA'
  const isWfhToday =
    isWfaMode ||
    (roleConfig.allowWfh &&
      (workMode === 'WFH' || (workMode === 'HYBRID' && isHybridWfhToday)))
  const remoteModeTag = isWfaMode ? 'WFA' : 'WFH'

  const computeStatus = () => {
    if (isWfhToday) {
      if (wfhReport.approvalStatus === 'approved') return remoteModeTag
      if (wfhReport.startedAt) return `${remoteModeTag} (Sedang Bekerja)`
      return 'Belum Absen'
    }
    if (wfoRecord.checkInAt && wfoRecord.checkOutAt) return 'Absen Pulang'
    if (wfoRecord.checkInAt) return 'Absen Datang'
    return 'Belum Absen'
  }

  const currentStatus = computeStatus()

  const handleWfoCheckIn = () => {
    if (!isOfficeWifi) {
      Swal.fire({
        icon: 'warning',
        title: 'Koneksi WiFi Kantor Diperlukan',
        text: 'Perangkat Anda belum terhubung ke jaringan WiFi kantor. Hubungkan ke WiFi kantor cabang dan nonaktifkan VPN sebelum melakukan absensi.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    const now = new Date()
    setWfoRecord({ checkInAt: now, checkOutAt: null })
    Swal.fire({
      icon: 'success',
      title: 'Absen Datang Berhasil',
      text: `Tercatat pukul ${formatShortTimeByZone(now, branch.timezone)} di cabang ${branch.name}.`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  const handleWfoCheckOut = () => {
    if (!isOfficeWifi) {
      Swal.fire({
        icon: 'warning',
        title: 'Koneksi WiFi Kantor Diperlukan',
        text: 'Absen pulang WFO wajib menggunakan jaringan WiFi kantor cabang.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    const now = new Date()
    setWfoRecord((prev) => ({ ...prev, checkOutAt: now }))
    Swal.fire({
      icon: 'success',
      title: 'Absen Pulang Berhasil',
      text: `Tercatat pukul ${formatShortTimeByZone(now, branch.timezone)}.`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  const handleStartWfh = () => {
    const now = new Date()
    setWfhReport((prev) => ({ ...prev, startedAt: now }))
    Swal.fire({
      icon: 'success',
      title: `Mulai Kerja ${remoteModeTag} Tercatat`,
      text: `Absen masuk ${remoteModeTag} tercatat pukul ${formatShortTimeByZone(now, branch.timezone)}. Silakan submit laporan aktivitas saat selesai bekerja.`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  const handleSubmitWfhReport = (e) => {
    e.preventDefault()
    if (!wfhReport.startedAt) {
      Swal.fire({
        icon: 'warning',
        title: 'Klik Mulai Kerja Terlebih Dahulu',
        text: 'Anda harus menekan tombol Mulai Kerja sebelum mengirim laporan akhir WFH.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (isRichTextEmpty(wfhReport.reportHtml)) {
      Swal.fire({
        icon: 'error',
        title: 'Laporan Kerja Wajib Diisi',
        text: 'Silakan isi laporan aktivitas WFH pada kolom teks sebelum menekan Submit.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    const now = new Date()
    setWfhReport((prev) => ({
      ...prev,
      submittedAt: now,
      approvalStatus: 'approved',
    }))
    Swal.fire({
      icon: 'success',
      title: `Absensi ${remoteModeTag} Tercatat`,
      text: `Mulai ${formatShortTimeByZone(wfhReport.startedAt, branch.timezone)} · Submit ${formatShortTimeByZone(now, branch.timezone)}. Status hari ini langsung tercatat sebagai ${remoteModeTag} tanpa persetujuan master.`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  return (
    <div className="space-y-6">
      {/* Banner Khusus IT Dev */}
      {roleConfig.canManageWifi && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
          <div className="flex items-center gap-2.5">
            <FiWifi className="shrink-0 text-sky-300" size={16} />
            <span>
              <strong>Hak Khusus IT Dev:</strong> Anda satu-satunya role yang dapat
              mengatur daftar IP WiFi kantor untuk 5 cabang.
            </span>
          </div>
          <Link
            to={`${roleConfig.basePath}/wifi-cabang`}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-400/15 px-3 py-1.5 font-semibold text-sky-200 hover:bg-sky-400/25"
          >
            Buka Setting WiFi <FiArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* Status Ringkas Atas */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium text-zinc-400">Status Hari Ini</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                STATUS_BADGES[currentStatus] || STATUS_BADGES['Belum Absen']
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {currentStatus}
            </span>
            <span className="font-mono text-xs text-zinc-500">{todayIso}</span>
          </div>
          <p className="mt-3 text-xs text-zinc-400">
            Mode hari ini:{' '}
            <span className="font-semibold text-[#e3c998]">
              {isWfaMode
                ? 'WFA (Work From Anywhere · Lapangan)'
                : isWfhToday
                  ? 'WFH (Bebas Jaringan)'
                  : 'WFO (Wajib WiFi Kantor)'}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium text-zinc-400">Jam Tercatat</p>
          {isWfhToday ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Mulai Kerja
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {formatShortTimeByZone(wfhReport.startedAt, branch.timezone)}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Submit Laporan
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {formatShortTimeByZone(wfhReport.submittedAt, branch.timezone)}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Absen Datang
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {formatShortTimeByZone(wfoRecord.checkInAt, branch.timezone)}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Absen Pulang
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {formatShortTimeByZone(wfoRecord.checkOutAt, branch.timezone)}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-5 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-400">Sisa Kuota Cuti</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-serif text-3xl font-semibold text-[#e3c998]">
                8
              </span>
              <span className="text-xs text-zinc-400">/ 10 hari tahun ini</span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-xs">
            <span className="text-zinc-400">Maks bulan ini: 5 hari</span>
            <Link
              to={`${roleConfig.basePath}/pengajuan`}
              className="inline-flex items-center gap-1 font-medium text-[#c9a96e] hover:text-[#e3c998]"
            >
              Ajukan <FiArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* PANEL UTAMA ABSENSI */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7">
          {!isWfhToday ? (
            <div className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-7 backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c9a96e]">
                    Absensi Kantor (WFO · {profile.roleLabel})
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-white">
                    Kehadiran di Cabang {branch.name}
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                    isOfficeWifi
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  }`}
                >
                  {isOfficeWifi ? <FiWifi size={13} /> : <FiWifiOff size={13} />}
                  {isOfficeWifi ? 'WiFi Kantor Terhubung' : 'Di Luar WiFi Kantor'}
                </span>
              </div>

              {!isOfficeWifi ? (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 text-xs leading-relaxed text-rose-200">
                  <FiAlertTriangle
                    className="mt-0.5 shrink-0 text-rose-300"
                    size={16}
                  />
                  <div>
                    <p className="font-semibold">
                      Perangkat belum terhubung ke jaringan WiFi kantor
                    </p>
                    <p className="mt-0.5 text-rose-200/80">
                      Absensi WFO wajib melalui WiFi cabang {branch.name} (pastikan VPN
                      tidak aktif).
                      {roleConfig.allowWfh
                        ? ' Jika hari ini perlu WFH, ajukan di panel kanan.'
                        : ' Jika berhalangan hadir, gunakan menu Pengajuan Sakit, Izin, atau Cuti.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-200">
                  <FiCheckCircle
                    className="mt-0.5 shrink-0 text-emerald-300"
                    size={16}
                  />
                  <p>
                    Koneksi WiFi cabang <strong>{branch.name}</strong> terverifikasi.
                    Anda dapat menekan tombol Absen Datang maupun Absen Pulang di bawah
                    ini.
                  </p>
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleWfoCheckIn}
                  disabled={Boolean(wfoRecord.checkInAt)}
                  className="flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-4 text-sm font-semibold text-[#0a0a0c] shadow-[0_10px_28px_rgba(201,169,110,0.22)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <FiLogIn size={18} />
                  <span>
                    {wfoRecord.checkInAt ? 'Sudah Absen Datang' : 'Absen Datang'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleWfoCheckOut}
                  disabled={!wfoRecord.checkInAt || Boolean(wfoRecord.checkOutAt)}
                  className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#c9a96e]/40 bg-[#c9a96e]/10 px-5 py-4 text-sm font-semibold text-[#e3c998] transition hover:bg-[#c9a96e]/20 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <FiLogOut size={18} />
                  <span>
                    {wfoRecord.checkOutAt ? 'Sudah Absen Pulang' : 'Absen Pulang'}
                  </span>
                </button>
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-zinc-500">
                * Tidak ada batas jam terlambat/lembur. Jika lupa menekan Absen Pulang
                sampai pergantian hari, status otomatis tercatat{' '}
                <span className="text-amber-300">Belum Absen Pulang</span>.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#c9a96e]/25 bg-[#121216]/90 p-5 sm:p-7 backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c9a96e]">
                    Absensi &amp; Laporan {remoteModeTag} ({profile.roleLabel})
                  </p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-white">
                    {!wfhReport.startedAt
                      ? isWfaMode
                        ? 'Mulai Aktivitas Lapangan (WFA)'
                        : 'Mulai Kerja dari Rumah'
                      : `Laporan Kerja ${remoteModeTag}`}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
                  {isWfaMode ? `Anywhere / Lapangan (${zoneLabel})` : `Bebas Jaringan (${zoneLabel})`}
                </span>
              </div>

              {!wfhReport.startedAt ? (
                <div className="mt-5 space-y-5">
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {isWfaMode ? (
                      <>
                        Role Anda aktif dalam mode{' '}
                        <strong className="text-sky-300">WFA (Work From Anywhere)</strong>{' '}
                        sehingga langsung beroperasi di lapangan tanpa perlu koneksi WiFi
                        kantor. Tekan <strong className="text-zinc-200">Mulai Kerja ({remoteModeTag})</strong>{' '}
                        untuk mencatat waktu mulai.
                      </>
                    ) : (
                      <>
                        Tekan tombol <strong className="text-zinc-200">Mulai Kerja</strong> untuk
                        mencatat absen masuk WFH Anda. Setelah selesai bekerja, isi laporan
                        aktivitas lalu kirim sebagai pengganti absen pulang.
                      </>
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={handleStartWfh}
                    className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-4 text-sm font-semibold text-[#0a0a0c] shadow-[0_10px_28px_rgba(201,169,110,0.22)] transition hover:brightness-105 cursor-pointer"
                  >
                    <FiPlay size={17} />
                    <span>Mulai Kerja {isWfaMode ? '(WFA)' : ''}</span>
                  </button>
                </div>
              ) : wfhReport.approvalStatus === 'none' ? (
                <form onSubmit={handleSubmitWfhReport} className="mt-5 space-y-5">
                  <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
                    Mulai kerja tercatat pukul{' '}
                    <span className="font-mono font-semibold">
                      {formatShortTimeByZone(wfhReport.startedAt, branch.timezone)}
                    </span>
                    . Isi laporan di bawah dan klik <strong>Submit / Kirim</strong> saat
                    mengakhiri jam kerja.
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-zinc-300">
                      Laporan Pekerjaan Hari Ini{' '}
                      <span className="text-rose-400">* Wajib</span>
                    </label>
                    <RichTextEditor
                      value={wfhReport.reportHtml}
                      onChange={(val) =>
                        setWfhReport((prev) => ({ ...prev, reportHtml: val }))
                      }
                      placeholder={roleConfig.wfhPlaceholder}
                    />
                  </div>

                  <FileUploadBox
                    label="Upload Bukti / Dokumen Pendukung"
                    required={false}
                    maxMb={3}
                    files={wfhReport.files}
                    onChange={(files) =>
                      setWfhReport((prev) => ({ ...prev, files }))
                    }
                    helperText="Opsional · PDF, PNG, JPG (maks 3 MB/file, bisa >1 file)"
                  />

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-4 text-sm font-semibold text-[#0a0a0c] shadow-[0_10px_28px_rgba(201,169,110,0.22)] transition hover:brightness-105 cursor-pointer"
                  >
                    <FiSend size={17} />
                    <span>Submit / Kirim Laporan WFH</span>
                  </button>
                </form>
              ) : (
                <div className="mt-6 space-y-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                      <FiCheckCircle className="text-[#e3c998]" />
                      Mulai{' '}
                      {formatShortTimeByZone(wfhReport.startedAt, branch.timezone)} ·
                      Submit{' '}
                      {formatShortTimeByZone(wfhReport.submittedAt, branch.timezone)}
                    </span>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-emerald-300">
                      Tercatat ({remoteModeTag})
                    </span>
                  </div>

                  <div
                    className="rounded-xl bg-black/30 p-3.5 text-xs text-zinc-300"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(wfhReport.reportHtml),
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Kolom Kanan */}
        <aside className="lg:col-span-5 space-y-5">
          {roleConfig.allowWfh && !roleConfig.isFullWfa && (
            <div className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                  Pengaturan Mandiri · Tanpa Approval Master
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
                  Mode WFH &amp; Jadwal Hybrid
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Role Anda dapat langsung melakukan absensi WFH maupun mengatur
                  sendiri jadwal hari Hybrid (maksimal 3 hari/minggu) tanpa perlu
                  persetujuan master. Pengaturan dari atasan di portal Master tetap
                  tersedia bila disetel oleh kepala divisi.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {['WFO', 'HYBRID', 'WFH'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setWorkMode(mode)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                      workMode === mode
                        ? 'border-[#c9a96e] bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c]'
                        : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-[#c9a96e]/50'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {workMode === 'HYBRID' && (
                <HybridDaySelector
                  selectedDays={hybridDays}
                  onChangeDays={setHybridDays}
                  title="Atur Hari WFH Saya (Maks 3 Hari)"
                />
              )}
            </div>
          )}

          {/* Shortcut Sakit / Izin / Cuti */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
              Akses Luar Kantor
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
              Pengajuan Sakit, Izin, &amp; Cuti
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Dapat diakses dari mana saja tanpa harus konek WiFi kantor. Sakit &amp;
              Izin langsung tercatat; Cuti perlu persetujuan{' '}
              <span className="text-[#e3c998]">{roleConfig.supervisorLabel}</span>.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                to={`${roleConfig.basePath}/pengajuan`}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-3 py-3 text-xs font-semibold text-[#0a0a0c] transition hover:brightness-105"
              >
                <FiFileText size={14} />
                Buat Pengajuan
              </Link>
              <Link
                to={`${roleConfig.basePath}/riwayat`}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3 text-xs font-medium text-zinc-200 transition hover:border-[#c9a96e]/50 hover:text-[#e3c998]"
              >
                <FiCalendar size={14} />
                Lihat Riwayat
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

