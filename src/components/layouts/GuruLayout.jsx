import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import GuruSidebar from '@/components/layouts/GuruSidebar'
import TopNavbar from '@/components/layouts/TopNavbar'
import { getZoneLabel } from '@/utils/timezone'

const PAGE_TITLES = {
  '/guru': 'Absensi Guru',
  '/guru/pengajuan': 'Pengajuan Cuti, Sakit & Izin',
  '/guru/riwayat': 'Riwayat Kehadiran Guru',
  '/guru/profil': 'Profil & Kata Sandi',
}

const SIM_BRANCHES = [
  { code: 'BDG', name: 'Bandung', timezone: 'Asia/Jakarta' },
  { code: 'BDL', name: 'Bandar Lampung', timezone: 'Asia/Jakarta' },
  { code: 'KRW', name: 'Karawang', timezone: 'Asia/Jakarta' },
  { code: 'YOG', name: 'Yogyakarta', timezone: 'Asia/Jakarta' },
  { code: 'DPS', name: 'Bali', timezone: 'Asia/Makassar' },
]

export default function GuruLayout() {
  const location = useLocation()
  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024
  )
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  )

  // State simulasi preview UI (Guru wajib WFO)
  const [branchCode, setBranchCode] = useState('BDG')
  const [isOfficeWifi, setIsOfficeWifi] = useState(true)

  const branch =
    SIM_BRANCHES.find((b) => b.code === branchCode) || SIM_BRANCHES[0]

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      setIsSidebarOpen(!mobile)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const profile = {
    name: 'Nadia Putri, S.Pd',
    initial: 'N',
    email: 'guru@rra.co.id',
    role: 'guru',
    position: 'Pengajar Bahasa Jerman',
    branchName: branch.name,
    zoneLabel: getZoneLabel(branch.timezone),
    workMode: 'WFO',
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

      <GuruSidebar
        isSidebarOpen={isSidebarOpen}
        isMobile={isMobile}
        setIsSidebarOpen={setIsSidebarOpen}
        profile={profile}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col lg:h-dvh lg:overflow-y-auto">
        <TopNavbar
          setIsSidebarOpen={setIsSidebarOpen}
          branch={branch}
          isOfficeWifi={isOfficeWifi}
          pageTitle={PAGE_TITLES[location.pathname] || 'Portal Guru'}
        />

        {/* Bar Simulasi UI Preview */}
        <div className="border-b border-white/[0.06] bg-[#121216]/75 px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#c9a96e]">
              Simulasi Kondisi Guru (WFO · Wajib WiFi Kantor):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#18181d] px-2.5 py-1 text-xs text-zinc-200 outline-none focus:border-[#c9a96e]/60"
              >
                {SIM_BRANCHES.map((b) => (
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
            </div>
          </div>
        </div>

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet
              context={{
                branch,
                branches: SIM_BRANCHES,
                isOfficeWifi,
                profile,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  )
}
