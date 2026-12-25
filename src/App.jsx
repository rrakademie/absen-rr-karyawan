import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import AttendanceLayout from '@/components/layouts/AttendanceLayout'
import ManagementLayout from '@/components/layouts/ManagementLayout'
import AttendanceDashboard from '@/pages/attendance/AttendanceDashboard'
import AttendancePengajuan from '@/pages/attendance/AttendancePengajuan'
import AttendanceProfil from '@/pages/attendance/AttendanceProfil'
import AttendanceRiwayat from '@/pages/attendance/AttendanceRiwayat'
import AttendanceSlipGaji from '@/pages/attendance/AttendanceSlipGaji'
import ItWifiSettings from '@/pages/it/ItWifiSettings'
import Login from '@/pages/Login'
import FinancePayroll from '@/pages/management/FinancePayroll'
import ManagementDashboard from '@/pages/management/ManagementDashboard'
import ManagementEmployees from '@/pages/management/ManagementEmployees'
import ManagementMyPayroll from '@/pages/management/ManagementMyPayroll'
import ManagementPersetujuan from '@/pages/management/ManagementPersetujuan'
import ManagementReports from '@/pages/management/ManagementReports'

const ATTENDANCE_ROUTES = [
  { path: '/guru', roleKey: 'guru' },
  { path: '/fo', roleKey: 'fo' },
  { path: '/it-dev', roleKey: 'it_dev' },
  { path: '/media', roleKey: 'media' },
  { path: '/marketing', roleKey: 'marketing' },
  { path: '/international', roleKey: 'international' },
  { path: '/sarana', roleKey: 'sarana' },
]

const MANAGEMENT_ROUTES = [
  { path: '/master-guru', roleKey: 'mstr-guru', payrollMode: 'self' },
  { path: '/master-aff-fo', roleKey: 'mstr-aff-fo', payrollMode: 'self' },
  { path: '/master-inter', roleKey: 'mstr-inter', payrollMode: 'self' },
  { path: '/master-sarana', roleKey: 'mstr-sarana', payrollMode: 'self' },
  { path: '/finance', roleKey: 'finance', payrollMode: 'manage' },
  { path: '/gen-man', roleKey: 'gen-man', payrollMode: 'self' },
  { path: '/direktur', roleKey: 'direktur', payrollMode: 'none' },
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
            element={
              <ProtectedRoute roleKey={roleKey}>
                <AttendanceLayout roleKey={roleKey} />
              </ProtectedRoute>
            }
          >
            <Route index element={<AttendanceDashboard />} />
            <Route path="pengajuan" element={<AttendancePengajuan />} />
            <Route path="riwayat" element={<AttendanceRiwayat />} />
            <Route path="slip-gaji" element={<AttendanceSlipGaji />} />
            {roleKey === 'it_dev' && (
              <Route path="wifi-cabang" element={<ItWifiSettings />} />
            )}
            <Route path="profil" element={<AttendanceProfil />} />
          </Route>
        ))}

        {/* Portal Pemantau / Atasan (1 set halaman, dibedakan oleh roleConfig & scopeRoles) */}
        {MANAGEMENT_ROUTES.map(({ path, roleKey, payrollMode }) => (
          <Route
            key={path}
            path={path}
            element={
              <ProtectedRoute roleKey={roleKey}>
                <ManagementLayout roleKey={roleKey} />
              </ProtectedRoute>
            }
          >
            <Route index element={<ManagementDashboard />} />
            <Route path="persetujuan" element={<ManagementPersetujuan />} />
            {roleKey !== 'finance' && (
              <Route path="kelola-karyawan" element={<ManagementEmployees />} />
            )}
            <Route path="laporan" element={<ManagementReports />} />
            {payrollMode === 'manage' && (
              <Route path="slip-gaji" element={<FinancePayroll />} />
            )}
            {payrollMode === 'self' && (
              <Route path="slip-gaji" element={<ManagementMyPayroll />} />
            )}
          </Route>
        ))}

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
