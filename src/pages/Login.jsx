import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FiArrowRight,
  FiClock,
  FiEye,
  FiEyeOff,
  FiGlobe,
  FiLock,
  FiMail,
  FiShield,
  FiWifi,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import { ROLE_CONFIG } from '@/data/rolesConfig'

const BRANCHES = [
  { name: 'Bandung', zone: 'WIB', tz: 'Asia/Jakarta' },
  { name: 'Bandar Lampung', zone: 'WIB', tz: 'Asia/Jakarta' },
  { name: 'Karawang', zone: 'WIB', tz: 'Asia/Jakarta' },
  { name: 'Yogyakarta', zone: 'WIB', tz: 'Asia/Jakarta' },
  { name: 'Bali', zone: 'WITA', tz: 'Asia/Makassar' },
]

const DEMO_ROLES = [
  { role: 'guru', label: 'Guru', group: 'Karyawan' },
  { role: 'fo', label: 'FO', group: 'Karyawan' },
  { role: 'media', label: 'Media', group: 'Karyawan' },
  { role: 'marketing', label: 'Marketing', group: 'Karyawan · WFA' },
  { role: 'it_dev', label: 'IT / Dev', group: 'Karyawan + WiFi' },
  { role: 'international', label: 'International', group: 'Karyawan' },
  { role: 'sarana', label: 'Sarana', group: 'Karyawan' },
  { role: 'mstr-guru', label: 'Master Guru', group: 'Pemantau' },
  { role: 'mstr-aff-fo', label: 'Master Aff-FO', group: 'Pemantau' },
  { role: 'mstr-inter', label: 'Master Inter', group: 'Pemantau' },
  { role: 'mstr-sarana', label: 'Master Sarana', group: 'Pemantau' },
  { role: 'finance', label: 'Finance', group: 'Full Akses' },
  { role: 'gen-man', label: 'Gen-Man', group: 'Full Akses' },
  { role: 'direktur', label: 'Direktur', group: 'Full Akses' },
]

function formatClock(date, timeZone) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

function formatDateLabel(date, timeZone) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [now, setNow] = useState(() => new Date())
  const [showPreviewRoles, setShowPreviewRoles] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const wibTime = formatClock(now, 'Asia/Jakarta')
  const witaTime = formatClock(now, 'Asia/Makassar')
  const wibDate = formatDateLabel(now, 'Asia/Jakarta')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Mohon masukkan email dan kata sandi Anda.')
      return
    }

    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      const normalized = email.trim().toLowerCase()
      const matchedRole = Object.values(ROLE_CONFIG).find((cfg) =>
        normalized.startsWith(cfg.key)
      )
      if (matchedRole) {
        navigate(matchedRole.basePath)
        return
      }
      Swal.fire({
        icon: 'info',
        title: 'Email Tidak Dikenali di Preview',
        html: `Gunakan salah satu akun demo di bagian <b>Pilih Role</b> (misal <code>guru@rra.co.id</code>, <code>marketing@rra.co.id</code>, <code>international@rra.co.id</code>, <code>sarana@rra.co.id</code>, <code>mstr-inter@rra.co.id</code>, <code>finance@rra.co.id</code>, dll).`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }, 450)
  }

  const handleQuickRoleFill = (item) => {
    setEmail(`${item.role}@rra.co.id`)
    setPassword('password123')
    setErrorMsg('')
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#0a0a0c] text-zinc-100 lg:flex-row">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 h-[380px] w-[380px] sm:h-[520px] sm:w-[520px] rounded-full bg-[#c9a96e]/10 blur-[120px]" />
        <div className="absolute -bottom-44 -right-24 h-[400px] w-[400px] sm:h-[540px] sm:w-[540px] rounded-full bg-[#c9a96e]/8 blur-[140px]" />
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* LEFT PANE — Editorial Brand & Live Branch Timezone Showcase (Desktop lg+) */}
      <aside className="relative hidden lg:flex lg:w-[48%] xl:w-[52%] flex-col justify-between gap-8 p-8 xl:p-12 2xl:p-16 border-r border-white/[0.07]">
        {/* Top Brand Mark */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#c9a96e]/40 bg-gradient-to-br from-[#c9a96e]/20 to-[#c9a96e]/5 shadow-[0_0_25px_rgba(201,169,110,0.15)]">
              <span className="font-serif text-xl font-bold tracking-wider text-[#e3c998]">
                RRA
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c9a96e]">
                Rudi Russel Akademie
              </p>
              <p className="text-xs text-zinc-400">Employee Attendance System</p>
            </div>
          </div>
        </div>

        {/* Center Hero Copy */}
        <div className="relative z-10 my-auto max-w-xl py-4 xl:py-8">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1 text-xs font-medium text-zinc-300">
            <FiGlobe className="text-[#c9a96e]" />
            Terintegrasi 5 Cabang · WIB &amp; WITA
          </p>

          <h1 className="font-serif text-4xl xl:text-5xl 2xl:text-6xl font-semibold leading-[1.08] tracking-tight text-white">
            Presisi Waktu,{' '}
            <span className="italic font-medium text-[#e3c998]">
              Transparansi Kerja.
            </span>
          </h1>

          <p className="mt-4 xl:mt-5 text-sm xl:text-base leading-relaxed text-zinc-400">
            Satu portal ringan untuk absensi kantor berbasis WiFi cabang,
            pelaporan WFH &amp; Hybrid, hingga pengajuan izin, sakit, dan cuti
            karyawan secara real-time.
          </p>

          {/* Feature Highlights */}
          <div className="mt-6 xl:mt-8 grid grid-cols-3 gap-2.5 xl:gap-3">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5 xl:p-4 backdrop-blur-sm">
              <FiWifi className="mb-2 h-4 w-4 xl:h-5 xl:w-5 text-[#c9a96e]" />
              <p className="text-xs font-semibold text-zinc-200">WiFi Kantor</p>
              <p className="mt-1 text-[11px] leading-snug text-zinc-500">
                Verifikasi IP otomatis per cabang
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5 xl:p-4 backdrop-blur-sm">
              <FiClock className="mb-2 h-4 w-4 xl:h-5 xl:w-5 text-[#c9a96e]" />
              <p className="text-xs font-semibold text-zinc-200">Multi-Zona</p>
              <p className="mt-1 text-[11px] leading-snug text-zinc-500">
                Waktu akurat mengikuti cabang
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5 xl:p-4 backdrop-blur-sm">
              <FiShield className="mb-2 h-4 w-4 xl:h-5 xl:w-5 text-[#c9a96e]" />
              <p className="text-xs font-semibold text-zinc-200">Role Scope</p>
              <p className="mt-1 text-[11px] leading-snug text-zinc-500">
                Alur approval rapi &amp; terukur
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Live Clock Card */}
        <div className="relative z-10 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 xl:p-5 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                Waktu Server Cabang
              </p>
              <p className="mt-0.5 text-xs text-zinc-300 capitalize">{wibDate}</p>
            </div>
            <div className="flex items-center gap-4 xl:gap-5">
              <div className="text-left sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  WIB (4 Cabang)
                </p>
                <p className="font-mono text-base xl:text-lg font-semibold tracking-wider text-white">
                  {wibTime}
                </p>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div className="text-left sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#c9a96e]">
                  WITA (Bali)
                </p>
                <p className="font-mono text-base xl:text-lg font-semibold tracking-wider text-[#e3c998]">
                  {witaTime}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-1.5 xl:gap-2 border-t border-white/[0.06] pt-3">
            {BRANCHES.map((branch) => (
              <span
                key={branch.name}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400"
              >
                <span className="h-1 w-1 rounded-full bg-[#c9a96e]" />
                {branch.name}
                <span className="text-[10px] text-zinc-500">({branch.zone})</span>
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* RIGHT PANE — Login Card (Mobile-first, Tablet & Desktop) */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        {/* Mobile & Tablet Brand Header */}
        <div className="mb-6 flex w-full max-w-[440px] items-center justify-between lg:hidden">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c9a96e]/40 bg-gradient-to-br from-[#c9a96e]/20 to-[#c9a96e]/5">
              <span className="font-serif text-lg font-bold text-[#e3c998]">
                RRA
              </span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                Rudi Russel Akademie
              </p>
              <p className="text-[11px] text-zinc-400">Attendance System</p>
            </div>
          </div>
        </div>

        <div className="w-full max-w-[440px]">
          <div className="rounded-2xl sm:rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 sm:p-8 lg:p-9 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            <div className="mb-6 sm:mb-7">
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#c9a96e]">
                Portal Absensi
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Selamat Datang Kembali
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-zinc-400">
                Masuk dengan email karyawan untuk mencatat kehadiran atau memantau tim.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Input */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 sm:mb-2 block text-xs font-medium tracking-wide text-zinc-300"
                >
                  Email Karyawan
                </label>
                <div className="relative">
                  <FiMail className="pointer-events-none absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@rra.co.id"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-10 sm:pl-11 pr-4 text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition focus:border-[#c9a96e]/70 focus:bg-white/[0.06] focus:ring-2 focus:ring-[#c9a96e]/20"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <div className="mb-1.5 sm:mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium tracking-wide text-zinc-300"
                  >
                    Kata Sandi
                  </label>
                  <span className="text-[11px] text-zinc-500">
                    Lupa Password?
                  </span>
                </div>
                <div className="relative">
                  <FiLock className="pointer-events-none absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-10 sm:pl-11 pr-11 text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition focus:border-[#c9a96e]/70 focus:bg-white/[0.06] focus:ring-2 focus:ring-[#c9a96e]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 transition hover:text-zinc-200 cursor-pointer"
                  >
                    {showPassword ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-zinc-400 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-white/5 accent-[#c9a96e]"
                  />
                  Ingat sesi saya di perangkat ini
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="group relative mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-3.5 text-sm font-semibold text-[#0a0a0c] shadow-[0_10px_30px_rgba(201,169,110,0.25)] transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <span>Memverifikasi...</span>
                ) : (
                  <>
                    <span>Masuk ke Portal</span>
                    <FiArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Role Fill (Hanya untuk Preview Tahap Desain UI) */}
            <div className="mt-6 border-t border-white/[0.07] pt-5">
              <button
                type="button"
                onClick={() => setShowPreviewRoles((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 text-xs font-medium text-zinc-400 transition hover:text-[#e3c998] cursor-pointer"
              >
                <span className="text-left">Isi Cepat Akun Demo (UI Preview)</span>
                <span className="shrink-0 text-[11px] text-[#c9a96e]">
                  {showPreviewRoles ? 'Tutup' : 'Pilih Role'}
                </span>
              </button>

              {showPreviewRoles && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {DEMO_ROLES.map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => handleQuickRoleFill(item)}
                      className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-2.5 py-2 text-left transition hover:border-[#c9a96e]/50 hover:bg-[#c9a96e]/10 cursor-pointer"
                    >
                      <p className="truncate text-[11px] font-semibold text-zinc-200">
                        {item.label}
                      </p>
                      <p className="truncate text-[10px] text-zinc-500">
                        {item.group}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Mobile & Tablet Live Clock + Branch Info Card */}
          <div className="mt-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 backdrop-blur-md lg:hidden">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  WIB · 4 Cabang
                </p>
                <p className="mt-0.5 font-mono text-base font-semibold tracking-wider text-white">
                  {wibTime}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#c9a96e]">
                  WITA · Bali
                </p>
                <p className="mt-0.5 font-mono text-base font-semibold tracking-wider text-[#e3c998]">
                  {witaTime}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {BRANCHES.map((branch) => (
                <span
                  key={branch.name}
                  className="inline-flex items-center gap-1 rounded-md bg-white/[0.03] px-2 py-0.5 text-[10px] text-zinc-400"
                >
                  <span className="h-1 w-1 rounded-full bg-[#c9a96e]" />
                  {branch.name}
                </span>
              ))}
            </div>
          </div>

          <p className="mt-5 text-center text-[11px] text-zinc-500">
            Absensi WFO memerlukan koneksi WiFi kantor.
          </p>
        </div>
      </main>
    </div>
  )
}
