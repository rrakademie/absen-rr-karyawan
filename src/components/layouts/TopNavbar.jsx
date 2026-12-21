import { useEffect, useState } from 'react'
import { FiMapPin, FiMenu, FiWifi, FiWifiOff } from 'react-icons/fi'
import { formatFullDateByZone, formatTimeByZone, getZoneLabel } from '@/utils/timezone'

export default function TopNavbar({
  setIsSidebarOpen,
  branch,
  isOfficeWifi,
  pageTitle,
}) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const zoneLabel = getZoneLabel(branch.timezone)

  return (
    <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0a0a0c]/85 px-4 sm:px-6 backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setIsSidebarOpen((prev) => !prev)}
          aria-label="Buka navigasi"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-200 transition hover:border-[#c9a96e]/40 hover:text-[#e3c998] lg:hidden cursor-pointer"
        >
          <FiMenu size={20} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate font-serif text-xl sm:text-2xl font-semibold tracking-tight text-white">
            {pageTitle}
          </h1>
          <p className="hidden sm:block truncate text-xs text-zinc-400 capitalize">
            {formatFullDateByZone(now, branch.timezone)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* WiFi Status Pill */}
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1.5 text-[11px] font-medium ${
            isOfficeWifi
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {isOfficeWifi ? <FiWifi size={13} /> : <FiWifiOff size={13} />}
          <span className="hidden md:inline">
            {isOfficeWifi ? 'WiFi Kantor Terhubung' : 'Di Luar WiFi Kantor'}
          </span>
          <span className="md:hidden">{isOfficeWifi ? 'WiFi OK' : 'Non-WiFi'}</span>
        </div>

        {/* Live Branch Clock Pill */}
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
          <FiMapPin size={13} className="hidden sm:block text-[#c9a96e]" />
          <div className="text-right">
            <p className="font-mono text-xs sm:text-sm font-semibold text-white">
              {formatTimeByZone(now, branch.timezone)}
            </p>
            <p className="text-[10px] font-medium text-[#c9a96e]">
              {branch.name} · {zoneLabel}
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}

