import { useEffect, useState } from 'react'
import { FiEye, FiGlobe, FiMenu } from 'react-icons/fi'
import { formatFullDateByZone, formatTimeByZone } from '@/utils/timezone'

export default function ManagementNavbar({
  setIsSidebarOpen,
  pageTitle,
  subtitle = 'Monitoring 5 Cabang',
}) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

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
            {formatFullDateByZone(now, 'Asia/Jakarta')} · {subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#c9a96e]/30 bg-[#c9a96e]/10 px-3 py-1.5 text-[11px] font-medium text-[#e3c998]">
          <FiEye size={13} />
          Mode Pemantau (Tanpa Absen)
        </span>

        <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
          <FiGlobe size={13} className="hidden sm:block text-[#c9a96e]" />
          <div className="flex items-center gap-2.5 text-right">
            <div>
              <p className="font-mono text-xs font-semibold text-white">
                {formatTimeByZone(now, 'Asia/Jakarta')}
              </p>
              <p className="text-[10px] text-zinc-400">WIB</p>
            </div>
            <div className="h-5 w-px bg-white/10" />
            <div>
              <p className="font-mono text-xs font-semibold text-[#e3c998]">
                {formatTimeByZone(now, 'Asia/Makassar')}
              </p>
              <p className="text-[10px] text-[#c9a96e]">WITA</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

