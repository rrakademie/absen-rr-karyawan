const { getLocalDayOfWeek } = require('./timezone')
const { isFullWfaRole, supportsWfhForRole } = require('./roles')

const resolveEffectiveModeToday = (employee, wfhDays = [], now = new Date()) => {
  if (isFullWfaRole(employee.role)) return 'WFA'
  if (!supportsWfhForRole(employee.role)) return 'WFO'
  if (employee.work_mode === 'WFA') return 'WFA'
  if (employee.work_mode === 'WFH') return 'WFH'
  if (employee.work_mode === 'HYBRID') {
    const todayDow = getLocalDayOfWeek(now, employee.timezone)
    return wfhDays.includes(todayDow) ? 'WFH' : 'WFO'
  }
  return 'WFO'
}

const resolveAttendanceDisplayStatus = (attRow, todayLocal) => {
  if (!attRow) return 'Belum Absen'
  if (attRow.work_type === 'WFH' || attRow.work_type === 'WFA') {
    return attRow.check_out_at
      ? attRow.work_type
      : `${attRow.work_type} (Sedang Bekerja)`
  }
  if (attRow.check_out_at) return 'Absen Pulang'
  if (attRow.check_in_at) {
    const attDate = String(attRow.attendance_date).slice(0, 10)
    return attDate < todayLocal ? 'Belum Absen Pulang' : 'Absen Datang'
  }
  return 'Belum Absen'
}

module.exports = {
  resolveEffectiveModeToday,
  resolveAttendanceDisplayStatus,
}

