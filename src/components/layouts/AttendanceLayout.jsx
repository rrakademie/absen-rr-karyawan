import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import AttendanceSidebar from '@/components/layouts/AttendanceSidebar'
import TopNavbar from '@/components/layouts/TopNavbar'
import {
  INITIAL_BONUSES,
  INITIAL_BRANCH_NETWORKS,
  INITIAL_PAYSLIPS,
} from '@/data/demoData'
import { BRANCH_OPTIONS, ROLE_CONFIG } from '@/data/rolesConfig'
import { useSyncedDemoState } from '@/utils/demoStorage'
import { getZoneLabel } from '@/utils/timezone'

export default function AttendanceLayout({ roleKey }) {
  const location = useLocation()
  const roleConfig = ROLE_CONFIG[roleKey] || ROLE_CONFIG.guru

  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024
  )
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  )

  const [branchCode, setBranchCode] = useState(roleConfig.defaultBranch || 'BDG')
  const [isOfficeWifi, setIsOfficeWifi] = useState(true)
  const [workMode, setWorkMode] = useState(roleConfig.defaultWorkMode || 'WFO')
  const [hybridDays, setHybridDays] = useState([2, 4])
  const [isHybridWfhToday, setIsHybridWfhToday] = useState(true)
  const [branchNetworks, setBranchNetworks] = useState(INITIAL_BRANCH_NETWORKS)
  const [payslips, setPayslips] = useSyncedDemoState('rra_demo_payslips_v4', INITIAL_PAYSLIPS)
  const [bonuses, setBonuses] = useSyncedDemoState('rra_demo_bonuses_v4', INITIAL_BONUSES)

  const branch =
    BRANCH_OPTIONS.find((b) => b.code === branchCode) || BRANCH_OPTIONS[0]

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      setIsSidebarOpen(!mobile)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const effectiveWorkMode = roleConfig.isFullWfa
    ? 'WFA'
    : roleConfig.allowWfh
      ? workMode
      : 'WFO'

  const profile = {
    ...roleConfig.sampleUser,
    role: roleConfig.key,
    roleLabel: roleConfig.label,
    branchCode: branch.code,
    branchName: branch.name,
    zoneLabel: getZoneLabel(branch.timezone),
    workMode: effectiveWorkMode,
  }

  const getPageTitle = () => {
    const path = location.pathname
    if (path.endsWith('/pengajuan')) return `Pengajuan Cuti, Sakit & Izin · ${roleConfig.label}`
    if (path.endsWith('/riwayat')) return `Riwayat Kehadiran · ${roleConfig.label}`
    if (path.endsWith('/slip-gaji')) return `Slip Gaji & Bonus · ${roleConfig.label}`
    if (path.endsWith('/wifi-cabang')) return 'Pengaturan WiFi Cabang (Eksklusif IT)'
    if (path.endsWith('/profil')) return `Profil & Kata Sandi · ${roleConfig.label}`
    return `Absensi ${roleConfig.label}`
  }

  return (
    <div className="relative flex min-h-dvh w-full overflow-x-hidden bg-[#0a0a0c] text-zinc-100 lg:h-dvh lg:overflow-hidden">
      {/* Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[420px] w-[420px] rounded-full bg-[#c9a96e]/7 blur-[130px]" />
        <div className="absolute -bottom-40 right-1/5 h-[420px] w-[420px] rounded-full bg-[#c9a96e]/6 blur-[140px]" />
      </div>

      {/* Mobile Drawer Backdrop */}
      {isMobile && isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <AttendanceSidebar
        isSidebarOpen={isSidebarOpen}
        isMobile={isMobile}
        setIsSidebarOpen={setIsSidebarOpen}
        profile={profile}
        roleConfig={roleConfig}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col lg:h-dvh lg:overflow-y-auto">
        <TopNavbar
          setIsSidebarOpen={setIsSidebarOpen}
          branch={branch}
          isOfficeWifi={isOfficeWifi}
          pageTitle={getPageTitle()}
        />

        {/* Bar Simulasi UI Preview */}
        <div className="border-b border-white/[0.06] bg-[#121216]/75 px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#c9a96e]">
              Simulasi Kondisi {roleConfig.label}
              {roleConfig.isFullWfa
                ? ' (Full WFA · Work From Anywhere)'
                : !roleConfig.allowWfh
                  ? ' (Full WFO · Wajib WiFi)'
                  : ''}
              :
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#18181d] px-2.5 py-1 text-xs text-zinc-200 outline-none focus:border-[#c9a96e]/60"
              >
                {BRANCH_OPTIONS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name} ({getZoneLabel(b.timezone)})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setIsOfficeWifi((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  isOfficeWifi
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                }`}
              >
                WiFi Kantor: {isOfficeWifi ? 'ON' : 'OFF'}
              </button>

              {roleConfig.allowWfh && !roleConfig.isFullWfa && (
                <>
                  <div className="flex overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]">
                    {['WFO', 'HYBRID', 'WFH'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setWorkMode(mode)}
                        className={`px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          workMode === mode
                            ? 'bg-[#c9a96e] text-[#0a0a0c]'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>

                  {workMode === 'HYBRID' && (
                    <button
                      type="button"
                      onClick={() => setIsHybridWfhToday((v) => !v)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        isHybridWfhToday
                          ? 'border-sky-500/35 bg-sky-500/15 text-sky-300'
                          : 'border-white/15 bg-white/[0.04] text-zinc-300'
                      }`}
                    >
                      Hari Ini: {isHybridWfhToday ? 'Hari WFH' : 'Hari WFO'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet
              context={{
                roleConfig,
                branch,
                isOfficeWifi,
                workMode: effectiveWorkMode,
                setWorkMode,
                hybridDays,
                setHybridDays,
                isHybridWfhToday,
                setIsHybridWfhToday,
                profile,
                branchNetworks,
                setBranchNetworks,
                payslips,
                setPayslips,
                bonuses,
                setBonuses,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  )
}

