import { FiSliders } from 'react-icons/fi'
import Swal from 'sweetalert2'
import { DAY_OPTIONS } from '@/data/rolesConfig'

/**
 * Reusable selector for Hybrid WFH weekdays (max 3 days).
 * Shared between Employee Dashboard (self-service) and Master Employees Management.
 */
export default function HybridDaySelector({
  selectedDays = [],
  onChangeDays,
  title = 'Jadwal Hari WFH di Rumah (Maks 3 Hari)',
}) {
  const handleToggleDay = (dayValue) => {
    const exists = selectedDays.includes(dayValue)
    if (!exists && selectedDays.length >= 3) {
      Swal.fire({
        icon: 'warning',
        title: 'Maksimal 3 Hari Hybrid',
        text: 'Jadwal WFH untuk mode Hybrid maksimal 3 hari dalam seminggu.',
        background: '#141418',
        color: '#f4f4f5',
        confirmButtonColor: '#c9a96e',
      })
      return
    }

    const updated = exists
      ? selectedDays.filter((d) => d !== dayValue)
      : [...selectedDays, dayValue].sort((a, b) => a - b)

    onChangeDays(updated)
  }

  return (
    <div className="rounded-2xl border border-[#c9a96e]/25 bg-[#c9a96e]/[0.06] p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#e3c998]">
          <FiSliders size={13} />
          {title}
        </span>
        <span className="shrink-0 font-mono text-[11px] text-zinc-300">
          {selectedDays.length}/3 dipilih
        </span>
      </div>
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
        {DAY_OPTIONS.map((d) => {
          const active = selectedDays.includes(d.value)
          return (
            <button
              key={d.value}
              type="button"
              onClick={() => handleToggleDay(d.value)}
              className={`rounded-lg border py-1.5 text-[11px] font-medium transition cursor-pointer ${
                active
                  ? 'border-[#c9a96e] bg-[#c9a96e] text-[#0a0a0c] font-semibold'
                  : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
              }`}
            >
              {d.short}
            </button>
          )
        })}
      </div>
    </div>
  )
}

