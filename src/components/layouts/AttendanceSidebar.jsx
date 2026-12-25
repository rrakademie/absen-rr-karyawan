import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clearAuthSession } from '@/utils/auth'
import {
  FiCalendar,
  FiChevronLeft,
  FiClock,
  FiDollarSign,
  FiFileText,
  FiHome,
  FiLock,
  FiLogOut,
  FiWifi,
  FiX,
} from 'react-icons/fi'

export default function AttendanceSidebar({
  isSidebarOpen,
  isMobile,
  setIsSidebarOpen,
  profile,
  roleConfig,
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const { basePath, canManageWifi, portalLabel } = roleConfig

  const menuItems = [
    { name: 'Absensi Hari Ini', icon: FiHome, path: basePath },
    { name: 'Pengajuan Cuti / Izin', icon: FiFileText, path: `${basePath}/pengajuan` },
    { name: 'Riwayat Kehadiran', icon: FiCalendar, path: `${basePath}/riwayat` },
    { name: 'Slip Gaji & Bonus', icon: FiDollarSign, path: `${basePath}/slip-gaji` },
    ...(canManageWifi
      ? [
          {
            name: 'Setting WiFi Cabang',
            icon: FiWifi,
            path: `${basePath}/wifi-cabang`,
            badge: 'IT',
          },
        ]
      : []),
    { name: 'Profil & Password', icon: FiLock, path: `${basePath}/profil` },
  ]

  const sidebarWidth = isMobile
    ? isSidebarOpen
      ? 'w-[272px] translate-x-0'
      : 'w-[272px] -translate-x-full'
    : isSidebarOpen
      ? 'w-[272px] translate-x-0'
      : 'w-[84px] translate-x-0'

  const showLabels = isMobile || isSidebarOpen

  return (
    <aside
      className={`fixed lg:sticky top-0 left-0 z-50 flex h-dvh shrink-0 flex-col border-r border-white/[0.08] bg-[#0f0f13]/95 backdrop-blur-xl transition-all duration-300 ease-in-out ${sidebarWidth}`}
    >
      {/* Brand Header */}
      <div className="flex h-[72px] items-center justify-between border-b border-white/[0.07] px-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c9a96e]/40 bg-gradient-to-br from-[#c9a96e]/20 to-[#c9a96e]/5 shadow-[0_0_20px_rgba(201,169,110,0.15)]">
            <span className="font-serif text-lg font-bold tracking-wider text-[#e3c998]">
              RRA
            </span>
          </div>
          {showLabels && (
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
                {portalLabel}
              </p>
              <p className="truncate text-xs text-zinc-400">
                Rudi Russel Akademie
              </p>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Tutup menu"
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <FiX size={20} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            aria-label="Toggle sidebar"
            className="hidden lg:flex rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/[0.06] hover:text-[#e3c998] cursor-pointer"
          >
            <FiChevronLeft
              size={18}
              className={`transition-transform duration-300 ${!isSidebarOpen ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {/* Profile Pill */}
      {showLabels && (
        <div className="mx-4 mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c9a96e] to-[#dfbe84] font-serif text-base font-bold text-[#0a0a0c]">
              {profile.initial}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {profile.name}
              </p>
              <p className="truncate text-[11px] text-[#c9a96e]">
                Role: {profile.role} · {profile.branchName}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <FiClock size={12} className="text-[#c9a96e]" />
              Zona {profile.zoneLabel}
            </span>
            <span className="rounded-md bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
              {profile.workMode}
            </span>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
        {menuItems.map((item) => {
          const Icon = item.icon
          const active = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => isMobile && setIsSidebarOpen(false)}
              title={!showLabels ? item.name : undefined}
              className={`group flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                active
                  ? 'border border-[#c9a96e]/35 bg-gradient-to-r from-[#c9a96e]/20 to-[#c9a96e]/5 text-[#e3c998] shadow-[0_8px_24px_rgba(201,169,110,0.08)]'
                  : 'border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
              } ${!showLabels ? 'justify-center px-2' : ''}`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  size={18}
                  className={`shrink-0 ${active ? 'text-[#e3c998]' : 'text-zinc-500 group-hover:text-zinc-200'}`}
                />
                {showLabels && <span className="truncate">{item.name}</span>}
              </span>
              {showLabels && item.badge && (
                <span className="shrink-0 rounded-md border border-sky-500/35 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom Logout */}
      <div className="border-t border-white/[0.07] p-3">
        <button
          type="button"
          onClick={() => {
            clearAuthSession()
            navigate('/login')
          }}
          className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-300/90 transition hover:bg-rose-500/10 hover:text-rose-200 cursor-pointer ${
            !showLabels ? 'justify-center px-2' : ''
          }`}
        >
          <FiLogOut size={18} className="shrink-0" />
          {showLabels && <span>Keluar ke Login</span>}
        </button>
      </div>
    </aside>
  )
}

