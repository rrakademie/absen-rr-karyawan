import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import AttendanceSidebar from '@/components/layouts/AttendanceSidebar'
import TopNavbar from '@/components/layouts/TopNavbar'
import { ROLE_CONFIG } from '@/data/rolesConfig'
import { getStoredUser, updateStoredUser } from '@/utils/auth'
import api from '@/utils/axios'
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

  const [userState, setUserState] = useState(() => getStoredUser())
  const [networkState, setNetworkState] = useState({
    isOfficeWifi: false,
    effectiveModeToday: roleConfig.defaultWorkMode || 'WFO',
    workMode: roleConfig.defaultWorkMode || 'WFO',
    wfhDays: [],
  })
  const [leaveQuota, setLeaveQuota] = useState({
    annualLimit: 10,
    monthlyLimit: 5,
    remainingAnnual: 10,
    effectiveMonthlyMax: 5,
    canRequestCuti: true,
  })

  const refreshContext = useCallback(async () => {
    try {
      const [meRes, netRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/network/status'),
      ])
      if (meRes.data?.user) {
        setUserState(meRes.data.user)
        updateStoredUser(meRes.data.user)
      }
      if (meRes.data?.leaveQuota) {
        setLeaveQuota(meRes.data.leaveQuota)
      }
      if (netRes.data) {
        setNetworkState(netRes.data)
      }
    } catch {
      // Interceptor handles 401 redirect
    }
  }, [])

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      setIsSidebarOpen(!mobile)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([api.get('/auth/me'), api.get('/network/status')])
      .then(([meRes, netRes]) => {
        if (!active) return
        if (meRes.data?.user) {
          setUserState(meRes.data.user)
          updateStoredUser(meRes.data.user)
        }
        if (meRes.data?.leaveQuota) {
          setLeaveQuota(meRes.data.leaveQuota)
        }
        if (netRes.data) {
          setNetworkState(netRes.data)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [roleKey])

  const branch = {
    code: userState?.branchCode || roleConfig.defaultBranch || 'BDG',
    name: userState?.branchName || 'Bandung',
    timezone: userState?.timezone || 'Asia/Jakarta',
  }

  const effectiveWorkMode = roleConfig.isFullWfa
    ? 'WFA'
    : roleConfig.allowWfh
      ? networkState.workMode || userState?.workMode || 'WFO'
      : 'WFO'

  const profile = {
    id: userState?.id || roleConfig.sampleUser.id,
    name: userState?.fullName || roleConfig.sampleUser.name,
    initial: userState?.initial || roleConfig.sampleUser.initial,
    email: userState?.email || roleConfig.sampleUser.email,
    position: userState?.position || roleConfig.sampleUser.position,
    role: roleConfig.key,
    roleLabel: roleConfig.label,
    branchCode: branch.code,
    branchName: branch.name,
    zoneLabel: getZoneLabel(branch.timezone),
    workMode: effectiveWorkMode,
  }

  const handleUpdateWorkMode = async (nextMode, nextDays) => {
    const payload = {
      workMode: nextMode,
      wfhDays: nextDays ?? networkState.wfhDays ?? [],
    }
    const { data } = await api.put('/attendance/my-work-mode', payload)
    setNetworkState((prev) => ({
      ...prev,
      workMode: data.workMode,
      wfhDays: data.wfhDays,
      effectiveModeToday: data.effectiveModeToday,
    }))
    updateStoredUser({ workMode: data.workMode, wfhDays: data.wfhDays })
    return data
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
          isOfficeWifi={networkState.isOfficeWifi}
          pageTitle={getPageTitle()}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet
              context={{
                roleConfig,
                branch,
                isOfficeWifi: networkState.isOfficeWifi,
                workMode: effectiveWorkMode,
                effectiveModeToday:
                  roleConfig.isFullWfa
                    ? 'WFA'
                    : roleConfig.allowWfh
                      ? networkState.effectiveModeToday || effectiveWorkMode
                      : 'WFO',
                hybridDays: networkState.wfhDays || [],
                handleUpdateWorkMode,
                leaveQuota,
                profile,
                refreshContext,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  )
}
