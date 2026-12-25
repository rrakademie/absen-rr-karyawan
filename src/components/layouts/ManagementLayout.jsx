import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import ManagementNavbar from '@/components/layouts/ManagementNavbar'
import ManagementSidebar from '@/components/layouts/ManagementSidebar'
import { ROLE_CONFIG } from '@/data/rolesConfig'
import { getStoredUser } from '@/utils/auth'
import api from '@/utils/axios'

export default function ManagementLayout({ roleKey }) {
  const location = useLocation()
  const roleConfig = ROLE_CONFIG[roleKey] || ROLE_CONFIG['mstr-guru']

  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024
  )
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  )

  const [currentUserProfile] = useState(() => getStoredUser())
  const [employees, setEmployees] = useState([])
  const [attendances, setAttendances] = useState([])
  const [leaveRequests, setLeaveRequests] = useState([])

  const refreshManagementData = useCallback(async () => {
    try {
      const requests = [
        api.get('/management/dashboard'),
        api.get('/management/leaves'),
      ]
      if (roleConfig.canManageEmployees !== false) {
        requests.push(api.get('/management/employees'))
      }

      const [dashRes, leaveRes, empRes] = await Promise.all(requests)
      setAttendances(dashRes.data?.attendances || [])
      setLeaveRequests(leaveRes.data?.leaveRequests || [])
      if (empRes?.data?.employees) {
        setEmployees(empRes.data.employees)
      }
    } catch {
      // Handled by axios interceptor
    }
  }, [roleConfig.canManageEmployees])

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
    const requests = [
      api.get('/management/dashboard'),
      api.get('/management/leaves'),
    ]
    if (roleConfig.canManageEmployees !== false) {
      requests.push(api.get('/management/employees'))
    }

    Promise.all(requests)
      .then(([dashRes, leaveRes, empRes]) => {
        if (!active) return
        setAttendances(dashRes.data?.attendances || [])
        setLeaveRequests(leaveRes.data?.leaveRequests || [])
        if (empRes?.data?.employees) {
          setEmployees(empRes.data.employees)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [roleKey, roleConfig.canManageEmployees])

  const pendingBadgeCount = leaveRequests.filter(
    (r) => r.leaveType === 'cuti' && r.status === 'pending'
  ).length

  const getPageTitle = () => {
    const path = location.pathname
    if (path.endsWith('/persetujuan')) {
      return roleConfig.supportsWfh
        ? `Persetujuan Cuti & Pantau WFH/Sakit/Izin · ${roleConfig.label}`
        : `Persetujuan Cuti & Pantau Izin/Sakit · ${roleConfig.label}`
    }
    if (path.endsWith('/kelola-karyawan')) {
      return `Kelola Karyawan · ${roleConfig.label}`
    }
    if (path.endsWith('/laporan')) {
      return `Rekap & Export Laporan · ${roleConfig.label}`
    }
    if (path.endsWith('/slip-gaji')) {
      return roleConfig.canManagePayroll
        ? 'Kelola Slip Gaji & Bonus · Finance'
        : `Slip Gaji & Input Bonus · ${roleConfig.label}`
    }
    return `Monitoring Kehadiran · ${roleConfig.label}`
  }

  return (
    <div className="relative flex min-h-dvh w-full overflow-x-hidden bg-[#0a0a0c] text-zinc-100 lg:h-dvh lg:overflow-hidden">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[420px] w-[420px] rounded-full bg-[#c9a96e]/7 blur-[130px]" />
        <div className="absolute -bottom-40 right-1/5 h-[420px] w-[420px] rounded-full bg-[#c9a96e]/6 blur-[140px]" />
      </div>

      {isMobile && isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <ManagementSidebar
        isSidebarOpen={isSidebarOpen}
        isMobile={isMobile}
        setIsSidebarOpen={setIsSidebarOpen}
        roleConfig={roleConfig}
        currentUserProfile={currentUserProfile}
        pendingBadgeCount={pendingBadgeCount}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col lg:h-dvh lg:overflow-y-auto">
        <ManagementNavbar
          setIsSidebarOpen={setIsSidebarOpen}
          pageTitle={getPageTitle()}
          subtitle={`Scope: ${roleConfig.scopeLabel} · 5 Cabang`}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet
              context={{
                roleConfig,
                currentUserProfile,
                employees,
                attendances,
                leaveRequests,
                refreshManagementData,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  )
}
