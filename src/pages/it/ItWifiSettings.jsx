import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  FiCrosshair,
  FiPlus,
  FiShieldOff,
  FiTrash2,
  FiWifi,
} from 'react-icons/fi'
import Swal from 'sweetalert2'
import api from '@/utils/axios'
import { getZoneLabel } from '@/utils/timezone'

export default function ItWifiSettings() {
  const { profile, refreshContext } = useOutletContext()
  const [branchNetworks, setBranchNetworks] = useState([])
  const [selectedBranchId, setSelectedBranchId] = useState(1)
  const [label, setLabel] = useState('')
  const [ipAddress, setIpAddress] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadNetworks = useCallback(async () => {
    try {
      const { data } = await api.get('/it/branches')
      const list = data?.branches || []
      setBranchNetworks(list)
      if (list.length > 0) {
        setSelectedBranchId((prev) =>
          list.some((b) => b.branchId === prev) ? prev : list[0].branchId
        )
      }
    } catch {
      // Handled by interceptor
    }
  }, [])

  useEffect(() => {
    if (profile.role !== 'it_dev') return
    let active = true
    api
      .get('/it/branches')
      .then(({ data }) => {
        if (!active) return
        const list = data?.branches || []
        setBranchNetworks(list)
        if (list[0]) setSelectedBranchId(list[0].branchId)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [profile.role])

  if (profile.role !== 'it_dev') {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-rose-500/30 bg-[#121216]/90 p-8 text-center backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
          <FiShieldOff size={24} />
        </div>
        <h2 className="mt-4 font-serif text-2xl font-semibold text-white">
          Akses Terbatas Khusus IT Dev
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          Pengaturan IP jaringan WiFi cabang hanya dapat diakses oleh role{' '}
          <span className="font-semibold text-sky-300">it_dev</span>. Role aktif Anda
          saat ini adalah <span className="text-zinc-200">{profile.role}</span>.
        </p>
      </div>
    )
  }

  const handleDetectCurrentIp = async () => {
    try {
      const { data } = await api.get('/it/my-ip')
      setIpAddress(data?.detectedIp || '')
      if (!label.trim()) {
        const target = branchNetworks.find(
          (b) => b.branchId === Number(selectedBranchId)
        )
        setLabel(`WiFi Kantor ${target?.name || ''} (Detected)`)
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Deteksi IP',
        text: err.response?.data?.message || 'Tidak dapat mendeteksi IP saat ini.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  const handleAddNetwork = async (e) => {
    e.preventDefault()
    if (!label.trim() || !ipAddress.trim()) {
      Swal.fire({
        icon: 'error',
        title: 'Data Belum Lengkap',
        text: 'Isi label jaringan dan IP address WiFi cabang.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    setSubmitting(true)
    try {
      await api.post(`/it/branches/${selectedBranchId}/networks`, {
        label: label.trim(),
        ipAddress: ipAddress.trim(),
      })
      setLabel('')
      setIpAddress('')
      await Promise.all([loadNetworks(), refreshContext?.()])
      Swal.fire({
        icon: 'success',
        title: 'IP WiFi Cabang Ditambahkan',
        text: 'Karyawan WFO di cabang terkait langsung menggunakan IP baru ini.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Menyimpan IP WiFi',
        text: err.response?.data?.message || 'Terjadi kesalahan saat menyimpan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteNetwork = async (networkId, netLabel) => {
    const res = await Swal.fire({
      icon: 'warning',
      title: 'Hapus IP WiFi?',
      text: `Jaringan "${netLabel}" tidak akan lagi dikenali sebagai WiFi kantor.`,
      showCancelButton: true,
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Batal',
      background: '#141418',
      color: '#f4f4f5',
      confirmButtonColor: '#e11d48',
    })

    if (!res.isConfirmed) return

    try {
      await api.delete(`/it/networks/${networkId}`)
      await Promise.all([loadNetworks(), refreshContext?.()])
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Menghapus IP',
        text: err.response?.data?.message || 'Terjadi kesalahan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Form Tambah IP WiFi Cabang */}
      <section className="lg:col-span-5 rounded-3xl border border-[#c9a96e]/25 bg-[#121216]/90 p-5 sm:p-6 backdrop-blur-xl h-fit">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
          Eksklusif IT / Dev
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-white">
          Tambah IP WiFi Cabang
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
          Daftarkan IP publik router/ISP kantor untuk tiap cabang. Daftar IP tersimpan
          di database sehingga aman tanpa ubah{' '}
          <code className="text-zinc-200">.env</code>.
        </p>

        <form onSubmit={handleAddNetwork} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Pilih Cabang
            </label>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-[#18181d] px-3.5 py-2.5 text-base sm:text-sm text-white outline-none focus:border-[#c9a96e]/70"
            >
              {branchNetworks.map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.name} ({getZoneLabel(b.timezone)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Label Jaringan / ISP
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Contoh: WiFi Utama Biznet Lt. 1"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">
                IP Publik / CIDR
              </label>
              <button
                type="button"
                onClick={handleDetectCurrentIp}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#e3c998] hover:underline cursor-pointer"
              >
                <FiCrosshair size={12} />
                Gunakan IP Saat Ini
              </button>
            </div>
            <input
              type="text"
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
              placeholder="Contoh: 103.145.22.10"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 font-mono text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-4 py-3 text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer disabled:opacity-50"
          >
            <FiPlus size={16} />
            <span>Simpan IP WiFi Cabang</span>
          </button>
        </form>
      </section>

      {/* Daftar Cabang & IP Terdaftar */}
      <section className="lg:col-span-7 space-y-4">
        {branchNetworks.map((branch) => (
          <div
            key={branch.branchId}
            className="rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-5 backdrop-blur-xl space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c9a96e]/30 bg-[#c9a96e]/10 font-mono text-xs font-bold text-[#e3c998]">
                  {branch.code}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {branch.name}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Zona {getZoneLabel(branch.timezone)} ({branch.timezone})
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                {branch.networks.length} IP Terdaftar
              </span>
            </div>

            {branch.networks.length === 0 ? (
              <p className="rounded-xl bg-white/[0.03] px-3.5 py-3 text-xs text-zinc-500">
                Belum ada IP WiFi terdaftar untuk cabang ini.
              </p>
            ) : (
              <div className="space-y-2">
                {branch.networks.map((net) => (
                  <div
                    key={net.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-xs font-medium text-zinc-200">
                        <FiWifi className="shrink-0 text-[#c9a96e]" size={14} />
                        <span className="truncate">{net.label}</span>
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[#e3c998]">
                        {net.ipAddress}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNetwork(net.id, net.label)}
                      aria-label="Hapus IP"
                      className="shrink-0 rounded-lg p-2 text-zinc-400 transition hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                    >
                      <FiTrash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
