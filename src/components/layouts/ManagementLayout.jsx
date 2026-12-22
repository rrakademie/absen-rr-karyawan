import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import ManagementNavbar from '@/components/layouts/ManagementNavbar'
import ManagementSidebar from '@/components/layouts/ManagementSidebar'
import {
  INITIAL_ATTENDANCES,
  INITIAL_BONUSES,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_PAYSLIPS,
  INITIAL_WFH_REQUESTS,
} from '@/data/demoData'
import { ROLE_CONFIG } from '@/data/rolesConfig'
import { useSyncedDemoState } from '@/utils/demoStorage'

export default function ManagementLayout({ roleKey }) {
  const location = useLocation()
  const roleConfig = ROLE_CONFIG[roleKey] || ROLE_CONFIG['mstr-guru']

  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024
  )
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  )

  const [employees, setEmployees] = useState(INITIAL_EMPLOYEES)
  const [attendances, setAttendances] = useState(INITIAL_ATTENDANCES)
  const [wfhRequests, setWfhRequests] = useState(INITIAL_WFH_REQUESTS)
  const [leaveRequests, setLeaveRequests] = useState(INITIAL_LEAVE_REQUESTS)
  const [payslips, setPayslips] = useSyncedDemoState('rra_demo_payslips_v3', INITIAL_PAYSLIPS)
  const [bonuses, setBonuses] = useSyncedDemoState('rra_demo_bonuses_v3', INITIAL_BONUSES)

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      setIsSidebarOpen(!mobile)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const inScope = (item) => roleConfig.scopeRoles.includes(item.role)

  const scopedEmployees = employees.filter(inScope)
  const scopedAttendances = attendances.filter(inScope)
  const scopedWfhRequests = roleConfig.supportsWfh
    ? wfhRequests.filter(inScope)
    : []
  const scopedLeaves = leaveRequests.filter(inScope)

  const pendingLayer1 = scopedWfhRequests.filter((r) => r.status === 'pending').length
  const pendingLayer2 = roleConfig.supportsWfh
    ? scopedAttendances.filter((a) => a.wfhApprovalStatus === 'pending').length
    : 0
  const pendingCuti = scopedLeaves.filter(
    (r) => r.leaveType === 'cuti' && r.status === 'pending'
  ).length
  const pendingBadgeCount = pendingLayer1 + pendingLayer2 + pendingCuti

  const getPageTitle = () => {
    const path = location.pathname
    if (path.endsWith('/persetujuan')) {
      return roleConfig.supportsWfh
        ? `Persetujuan Cuti, WFH & Hybrid · ${roleConfig.label}`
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
      {/* Ambient Background */}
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
                employees: scopedEmployees,
                setEmployees,
                attendances: scopedAttendances,
                setAttendances,
                wfhRequests: scopedWfhRequests,
                setWfhRequests,
                leaveRequests: scopedLeaves,
                setLeaveRequests,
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

