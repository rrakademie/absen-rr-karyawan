import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import MasterGuruNavbar from '@/components/layouts/MasterGuruNavbar'
import MasterGuruSidebar from '@/components/layouts/MasterGuruSidebar'
import {
  INITIAL_DAILY_ATTENDANCES,
  INITIAL_GURU_EMPLOYEES,
  INITIAL_LEAVE_REQUESTS,
} from '@/data/masterGuruDemo'

const PAGE_TITLES = {
  '/master-guru': 'Monitoring Kehadiran Guru',
  '/master-guru/persetujuan': 'Persetujuan Cuti & Pantau Izin/Sakit',
  '/master-guru/kelola-guru': 'Kelola Akun Guru',
  '/master-guru/laporan': 'Rekap & Export Laporan Guru',
}

export default function MasterGuruLayout() {
  const location = useLocation()
  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024
  )
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  )

  const [employees, setEmployees] = useState(INITIAL_GURU_EMPLOYEES)
  const [attendances, setAttendances] = useState(INITIAL_DAILY_ATTENDANCES)
  const [leaveRequests, setLeaveRequests] = useState(INITIAL_LEAVE_REQUESTS)

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      setIsSidebarOpen(!mobile)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const pendingBadgeCount = leaveRequests.filter(
    (r) => r.leaveType === 'cuti' && r.status === 'pending'
  ).length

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

      <MasterGuruSidebar
        isSidebarOpen={isSidebarOpen}
        isMobile={isMobile}
        setIsSidebarOpen={setIsSidebarOpen}
        pendingBadgeCount={pendingBadgeCount}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col lg:h-dvh lg:overflow-y-auto">
        <MasterGuruNavbar
          setIsSidebarOpen={setIsSidebarOpen}
          pageTitle={PAGE_TITLES[location.pathname] || 'Master Guru'}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet
              context={{
                employees,
                setEmployees,
                attendances,
                setAttendances,
                leaveRequests,
                setLeaveRequests,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  )
}
