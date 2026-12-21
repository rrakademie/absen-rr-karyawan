import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import GuruLayout from '@/components/layouts/GuruLayout'
import MasterGuruLayout from '@/components/layouts/MasterGuruLayout'
import GuruDashboard from '@/pages/guru/GuruDashboard'
import GuruPengajuan from '@/pages/guru/GuruPengajuan'
import GuruProfil from '@/pages/guru/GuruProfil'
import GuruRiwayat from '@/pages/guru/GuruRiwayat'
import Login from '@/pages/Login'
import MasterGuruDashboard from '@/pages/master-guru/MasterGuruDashboard'
import MasterGuruKaryawan from '@/pages/master-guru/MasterGuruKaryawan'
import MasterGuruLaporan from '@/pages/master-guru/MasterGuruLaporan'
import MasterGuruPersetujuan from '@/pages/master-guru/MasterGuruPersetujuan'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Portal Guru */}
        <Route path="/guru" element={<GuruLayout />}>
          <Route index element={<GuruDashboard />} />
          <Route path="pengajuan" element={<GuruPengajuan />} />
          <Route path="riwayat" element={<GuruRiwayat />} />
          <Route path="profil" element={<GuruProfil />} />
        </Route>

        {/* Portal Master Guru (mstr-guru) */}
        <Route path="/master-guru" element={<MasterGuruLayout />}>
          <Route index element={<MasterGuruDashboard />} />
          <Route path="persetujuan" element={<MasterGuruPersetujuan />} />
          <Route path="kelola-guru" element={<MasterGuruKaryawan />} />
          <Route path="laporan" element={<MasterGuruLaporan />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
