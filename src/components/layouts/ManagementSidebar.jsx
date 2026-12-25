import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clearAuthSession } from '@/utils/auth'
import {
  FiBarChart2,
  FiCheckSquare,
  FiChevronLeft,
  FiDollarSign,
  FiEye,
  FiHome,
  FiLogOut,
  FiUsers,
  FiX,
} from 'react-icons/fi'

export default function ManagementSidebar({
  isSidebarOpen,
  isMobile,
  setIsSidebarOpen,
  roleConfig,
  currentUserProfile,
  pendingBadgeCount = 0,
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    basePath,
    portalLabel,
    shortCode,
    scopeLabel,
    key,
    sampleUser,
    canManagePayroll,
    canManageEmployees = true,
    receivesPayslip,
  } = roleConfig

  const menuItems = [
    { name: 'Monitoring Absensi', icon: FiHome, path: basePath },
    {
      name: 'Persetujuan & Pantau',
      icon: FiCheckSquare,
      path: `${basePath}/persetujuan`,
    },
    ...(canManageEmployees
      ? [
          {
            name: 'Kelola Karyawan',
            icon: FiUsers,
            path: `${basePath}/kelola-karyawan`,
          },
        ]
      : []),
    { name: 'Laporan & Export', icon: FiBarChart2, path: `${basePath}/laporan` },
    ...(canManagePayroll
      ? [
          {
            name: 'Kelola Slip Gaji & Bonus',
            icon: FiDollarSign,
            path: `${basePath}/slip-gaji`,
          },
        ]
      : receivesPayslip
        ? [
            {
              name: 'Slip Gaji & Bonus',
              icon: FiDollarSign,
              path: `${basePath}/slip-gaji`,
            },
          ]
        : []),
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

      {showLabels && (
        <div className="mx-4 mt-4 rounded-2xl border border-[#c9a96e]/20 bg-[#c9a96e]/[0.05] p-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c9a96e] to-[#dfbe84] font-serif text-base font-bold text-[#0a0a0c]">
              {shortCode}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {currentUserProfile?.fullName || sampleUser.name}
              </p>
              <p className="truncate text-[11px] text-[#e3c998]">Role: {key}</p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[11px] text-zinc-400">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              <FiEye size={12} className="shrink-0 text-[#c9a96e]" />
              <span className="truncate">{scopeLabel}</span>
            </span>
            <span className="shrink-0 rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
              Pemantau
            </span>
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
        {menuItems.map((item) => {
          const Icon = item.icon
          const active = location.pathname === item.path
          const showBadge =
            item.path === `${basePath}/persetujuan` && pendingBadgeCount > 0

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
              {showLabels && showBadge && (
                <span className="shrink-0 rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  {pendingBadgeCount}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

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

