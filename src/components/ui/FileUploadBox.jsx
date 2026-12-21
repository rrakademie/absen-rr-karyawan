import { useRef } from 'react'
import { FiFileText, FiImage, FiTrash2, FiUploadCloud } from 'react-icons/fi'
import Swal from 'sweetalert2'

const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg']

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function FileUploadBox({
  files = [],
  onChange,
  maxMb = 3,
  required = false,
  label = 'Upload Lampiran',
  helperText,
}) {
  const inputRef = useRef(null)

  const handleSelect = (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    if (picked.length === 0) return

    const maxBytes = maxMb * 1024 * 1024
    const valid = []
    const rejected = []

    picked.forEach((file) => {
      const extOk = /\.(pdf|png|jpe?g)$/i.test(file.name)
      const typeOk = ALLOWED_TYPES.includes(file.type) || extOk
      if (!typeOk) {
        rejected.push(`${file.name} (format harus PDF, PNG, atau JPG)`)
        return
      }
      if (file.size > maxBytes) {
        rejected.push(`${file.name} (melebihi batas ${maxMb} MB)`)
        return
      }
      valid.push(file)
    })

    if (rejected.length > 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Beberapa File Ditolak',
        html: `<ul style="text-align:left;font-size:13px;color:#d4d4d8;">${rejected
          .map((r) => `<li>• ${r}</li>`)
          .join('')}</ul>`,
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
    }

    if (valid.length > 0) {
      onChange([...files, ...valid])
    }
  }

  const handleRemove = (index) => {
    onChange(files.filter((_, i) => i !== index))
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-medium tracking-wide text-zinc-300">
          {label}{' '}
          {required ? (
            <span className="text-rose-400">* Wajib</span>
          ) : (
            <span className="text-zinc-500">(Opsional)</span>
          )}
        </label>
        <span className="text-[11px] text-zinc-500">
          PDF, PNG, JPG · Maks {maxMb} MB/file · Multi-file
        </span>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-5 text-center transition hover:border-[#c9a96e]/60 hover:bg-[#c9a96e]/[0.05] cursor-pointer"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9a96e]/30 bg-[#c9a96e]/10 text-[#e3c998]">
          <FiUploadCloud size={20} />
        </div>
        <div>
          <p className="text-xs sm:text-sm font-medium text-zinc-200">
            Klik untuk memilih file
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {helperText || `Bisa upload lebih dari 1 file (maks ${maxMb} MB per file)`}
          </p>
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
        onChange={handleSelect}
        className="hidden"
      />

      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((file, idx) => {
            const isPdf = file.name.toLowerCase().endsWith('.pdf')
            return (
              <li
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#c9a96e]/10 text-[#e3c998]">
                    {isPdf ? <FiFileText size={16} /> : <FiImage size={16} />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-zinc-200">
                      {file.name}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {formatSize(file.size)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label="Hapus file"
                  className="shrink-0 rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                >
                  <FiTrash2 size={15} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

