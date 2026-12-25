import { useState } from 'react'
import { FiKey, FiLock, FiMapPin, FiUser } from 'react-icons/fi'
import Swal from 'sweetalert2'
import api from '@/utils/axios'

export default function ProfilePasswordSection({
  profile,
  branchName,
  zoneLabel,
  supervisorLabel,
}) {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      Swal.fire({
        icon: 'error',
        title: 'Lengkapi Semua Kolom',
        text: 'Masukkan kata sandi lama dan kata sandi baru Anda.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (form.newPassword.length < 6) {
      Swal.fire({
        icon: 'error',
        title: 'Kata Sandi Terlalu Pendek',
        text: 'Kata sandi baru minimal 6 karakter.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      Swal.fire({
        icon: 'error',
        title: 'Konfirmasi Tidak Cocok',
        text: 'Kata sandi baru dan konfirmasi harus sama.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    setSubmitting(true)
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      Swal.fire({
        icon: 'success',
        title: 'Kata Sandi Diperbarui',
        text: data?.message || 'Kata sandi berhasil diperbarui.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Memperbarui Kata Sandi',
        text: err.response?.data?.message || 'Terjadi kesalahan saat menyimpan.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="lg:col-span-5 rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-6 backdrop-blur-xl space-y-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c9a96e] to-[#dfbe84] font-serif text-2xl font-bold text-[#0a0a0c]">
            {profile.initial}
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-white">
              {profile.name}
            </h2>
            <p className="text-xs text-[#c9a96e]">{profile.position}</p>
          </div>
        </div>

        <div className="space-y-3 border-t border-white/[0.07] pt-4 text-xs">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 text-zinc-400">
              <FiUser size={14} className="text-[#c9a96e]" />
              Email Login
            </span>
            <span className="font-medium text-zinc-100">{profile.email}</span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 text-zinc-400">
              <FiMapPin size={14} className="text-[#c9a96e]" />
              Cabang &amp; Zona
            </span>
            <span className="font-medium text-zinc-100">
              {branchName} ({zoneLabel})
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 text-zinc-400">
              <FiLock size={14} className="text-[#c9a96e]" />
              Pantauan Atasan
            </span>
            <span className="font-medium text-[#e3c998]">{supervisorLabel}</span>
          </div>
        </div>
      </section>

      <section className="lg:col-span-7 rounded-3xl border border-white/[0.09] bg-[#121216]/90 p-6 backdrop-blur-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a96e]">
          Keamanan Akun
        </p>
        <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
          Ganti Kata Sandi Mandiri
        </h3>

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Kata Sandi Saat Ini
            </label>
            <input
              type="password"
              value={form.currentPassword}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, currentPassword: e.target.value }))
              }
              placeholder="Masukkan kata sandi lama"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Kata Sandi Baru
              </label>
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, newPassword: e.target.value }))
                }
                placeholder="Minimal 6 karakter"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Ulangi Kata Sandi Baru
              </label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                }
                placeholder="Konfirmasi kata sandi"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-base sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-[#c9a96e]/70"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] px-5 py-3 text-sm font-semibold text-[#0a0a0c] transition hover:brightness-105 cursor-pointer disabled:opacity-50"
          >
            <FiKey size={16} />
            <span>Simpan Kata Sandi Baru</span>
          </button>
        </form>
      </section>
    </div>
  )
}

