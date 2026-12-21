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
  FiWifi,
  FiWifiOff,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import { formatShortTimeByZone, getLocalIsoDate, getZoneLabel } from '@/utils/timezone'

const STATUS_BADGES = {
  'Belum Absen': 'border-zinc-500/30 bg-zinc-500/10 text-zinc-300',
  'Absen Datang': 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'Absen Pulang': 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  'Belum Absen Pulang': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
}

export default function GuruDashboard() {
  const { branch, isOfficeWifi } = useOutletContext()
  const zoneLabel = getZoneLabel(branch.timezone)
  const todayIso = getLocalIsoDate(new Date(), branch.timezone)

  const [wfoRecord, setWfoRecord] = useState({
    checkInAt: null,
    checkOutAt: null,
  })

  const currentStatus =
    wfoRecord.checkInAt && wfoRecord.checkOutAt
      ? 'Absen Pulang'
      : wfoRecord.checkInAt
        ? 'Absen Datang'
        : 'Belum Absen'

  const handleWfoCheckIn = () => {
    if (!isOfficeWifi) {
      Swal.fire({
        icon: 'warning',
        title: 'Koneksi WiFi Kantor Diperlukan',
        text: 'Perangkat Anda belum terhubung ke jaringan WiFi kantor. Silakan sambungkan ke WiFi kantor cabang dan nonaktifkan VPN sebelum melakukan absensi.',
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
        text: 'Absen pulang guru wajib dilakukan melalui jaringan WiFi kantor cabang.',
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
      text: `Tercatat pukul ${formatShortTimeByZone(now, branch.timezone)}. Terima kasih atas dedikasi mengajar Anda hari ini!`,
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#c9a96e',
    })
  }

  return (
    <div className="space-y-6">
      {/* Status Ringkas Atas */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium text-zinc-400">Status Hari Ini</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_BADGES[currentStatus]}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {currentStatus}
            </span>
            <span className="font-mono text-xs text-zinc-500">{todayIso}</span>
          </div>
          <p className="mt-3 text-xs text-zinc-400">
            Mode kerja:{' '}
            <span className="font-semibold text-[#e3c998]">WFO (Wajib WiFi)</span>{' '}
            · {branch.name} ({zoneLabel})
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#121216]/90 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium text-zinc-400">Jam Tercatat</p>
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
              to="/guru/pengajuan"
              className="inline-flex items-center gap-1 font-medium text-[#c9a96e] hover:text-[#e3c998]"
            >
              Ajukan <FiArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* Panel Absensi WFO & Akses Cepat */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-7 backdrop-blur-xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c9a96e]">
                Absensi Kantor (WFO)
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
                  Perangkat belum terhubung ke WiFi kantor
                </p>
                <p className="mt-0.5 text-rose-200/80">
                  Seluruh absensi guru wajib dilakukan menggunakan WiFi kantor cabang{' '}
                  {branch.name} (pastikan VPN tidak aktif). Jika berhalangan hadir,
                  gunakan menu Pengajuan Sakit, Izin, atau Cuti.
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
                Koneksi WiFi cabang <strong>{branch.name}</strong> terverifikasi. Anda
                dapat menekan tombol Absen Datang maupun Absen Pulang di bawah ini.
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
        </section>

        {/* Shortcut Ketidakhadiran & Riwayat */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-3xl border border-white/[0.08] bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                Akses Luar Kantor
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
                Pengajuan Sakit, Izin, &amp; Cuti
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Dapat diakses dari mana saja tanpa harus terhubung ke WiFi kantor:
              </p>
              <ul className="mt-3 space-y-2 text-xs text-zinc-300">
                <li className="rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="font-semibold text-white">Sakit:</span> Wajib
                  upload surat dokter (PDF/PNG/JPG, maks 3 MB) — langsung tercatat.
                </li>
                <li className="rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="font-semibold text-white">Izin:</span> Wajib isi
                  alasan, lampiran opsional — langsung tercatat.
                </li>
                <li className="rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="font-semibold text-white">Cuti:</span> Min 2
                  hari, maks 5 hari/bulan &amp; 10 hari/tahun — perlu approval{' '}
                  <span className="text-[#e3c998]">mstr-guru</span>.
                </li>
              </ul>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                to="/guru/pengajuan"
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-3 py-3 text-xs font-semibold text-[#0a0a0c] transition hover:brightness-105"
              >
                <FiFileText size={14} />
                Buat Pengajuan
              </Link>
              <Link
                to="/guru/riwayat"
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
