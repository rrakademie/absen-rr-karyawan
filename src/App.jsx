import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AttendanceLayout from '@/components/layouts/AttendanceLayout'
import ManagementLayout from '@/components/layouts/ManagementLayout'
import AttendanceDashboard from '@/pages/attendance/AttendanceDashboard'
import AttendancePengajuan from '@/pages/attendance/AttendancePengajuan'
import AttendanceProfil from '@/pages/attendance/AttendanceProfil'
import AttendanceRiwayat from '@/pages/attendance/AttendanceRiwayat'
import ItWifiSettings from '@/pages/it/ItWifiSettings'
import Login from '@/pages/Login'
import ManagementDashboard from '@/pages/management/ManagementDashboard'
import ManagementEmployees from '@/pages/management/ManagementEmployees'
import ManagementPersetujuan from '@/pages/management/ManagementPersetujuan'
import ManagementReports from '@/pages/management/ManagementReports'

const ATTENDANCE_ROUTES = [
  { path: '/guru', roleKey: 'guru' },
  { path: '/fo', roleKey: 'fo' },
  { path: '/it-dev', roleKey: 'it_dev' },
  { path: '/media', roleKey: 'media' },
]

const MANAGEMENT_ROUTES = [
  { path: '/master-guru', roleKey: 'mstr-guru' },
  { path: '/master-aff-fo', roleKey: 'mstr-aff-fo' },
  { path: '/finance', roleKey: 'finance' },
  { path: '/gen-man', roleKey: 'gen-man' },
  { path: '/direktur', roleKey: 'direktur' },
]

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Portal Karyawan (1 set halaman, dibedakan oleh roleConfig) */}
        {ATTENDANCE_ROUTES.map(({ path, roleKey }) => (
          <Route
            key={path}
            path={path}
            element={<AttendanceLayout roleKey={roleKey} />}
          >
            <Route index element={<AttendanceDashboard />} />
            <Route path="pengajuan" element={<AttendancePengajuan />} />
            <Route path="riwayat" element={<AttendanceRiwayat />} />
            {roleKey === 'it_dev' && (
              <Route path="wifi-cabang" element={<ItWifiSettings />} />
            )}
            <Route path="profil" element={<AttendanceProfil />} />
          </Route>
        ))}

        {/* Portal Pemantau / Atasan (1 set halaman, dibedakan oleh roleConfig & scopeRoles) */}
        {MANAGEMENT_ROUTES.map(({ path, roleKey }) => (
          <Route
            key={path}
            path={path}
            element={<ManagementLayout roleKey={roleKey} />}
          >
            <Route index element={<ManagementDashboard />} />
            <Route path="persetujuan" element={<ManagementPersetujuan />} />
            <Route path="kelola-karyawan" element={<ManagementEmployees />} />
            <Route path="laporan" element={<ManagementReports />} />
          </Route>
        ))}

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
