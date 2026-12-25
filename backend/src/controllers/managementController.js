const bcrypt = require('bcryptjs')
const ExcelJS = require('exceljs')
const pool = require('../config/db')
const { resolveAttendanceDisplayStatus } = require('../utils/attendanceStatus')
const {
  canAccessTargetRole,
  isFullWfaRole,
  supportsWfhForRole,
} = require('../utils/roles')
const {
  formatTimeByZone,
  getLocalDateString,
  getZoneLabel,
} = require('../utils/timezone')

const buildScopeClause = (scopeRoles, alias = 'e', branch = 'ALL', role = 'ALL') => {
  const clauses = [`${alias}.role IN (?)`]
  const params = [scopeRoles]

  if (branch && branch !== 'ALL') {
    clauses.push('b.code = ?')
    params.push(branch)
  }
  if (role && role !== 'ALL') {
    clauses.push(`${alias}.role = ?`)
    params.push(role)
  }
  return { whereSql: clauses.join(' AND '), params }
}

const getDashboard = async (req, res) => {
  try {
    const { branch = 'ALL', role = 'ALL' } = req.query || {}
    const { whereSql, params } = buildScopeClause(req.scopeRoles, 'e', branch, role)

    const [attRows] = await pool.query(
      `SELECT a.id, a.employee_id, DATE_FORMAT(a.attendance_date, '%Y-%m-%d') AS attendance_date,
              a.work_type, a.check_in_at, a.check_out_at, a.wfh_report,
              a.wfh_approval_status, a.timezone_snapshot,
              e.full_name, e.role, b.code AS branch_code, b.name AS branch_name, b.timezone
       FROM attendances a
       INNER JOIN employees e ON e.id = a.employee_id
       INNER JOIN branches b ON b.id = a.branch_id
       WHERE ${whereSql}
       ORDER BY a.attendance_date DESC, a.id DESC`,
      params
    )

    const attIds = attRows.map((r) => r.id)
    let fileRows = []
    if (attIds.length > 0) {
      const [files] = await pool.query(
        'SELECT id, attendance_id, original_name FROM attendance_attachments WHERE attendance_id IN (?)',
        [attIds]
      )
      fileRows = files
    }

    const mappedAtts = attRows.map((row) => {
      const tz = row.timezone_snapshot || row.timezone
      const todayLocal = getLocalDateString(new Date(), tz)
      return {
        id: row.id,
        employeeId: row.employee_id,
        fullName: row.full_name,
        role: row.role,
        branchCode: row.branch_code,
        branchName: row.branch_name,
        zoneLabel: getZoneLabel(tz),
        date: row.attendance_date,
        workType: row.work_type,
        checkIn: formatTimeByZone(row.check_in_at, tz),
        checkOut: formatTimeByZone(row.check_out_at, tz),
        status: resolveAttendanceDisplayStatus(row, todayLocal),
        wfhApprovalStatus: row.wfh_approval_status,
        noteHtml: row.wfh_report || '',
        attachments: fileRows
          .filter((f) => f.attendance_id === row.id)
          .map((f) => ({ id: f.id, name: f.original_name })),
      }
    })

    // Gabungkan tanggal Sakit/Izin (recorded) & Cuti (approved) agar muncul di Monitoring
    const [leaveDateRows] = await pool.query(
      `SELECT d.id, r.id AS leave_request_id, r.employee_id, r.leave_type, r.reason,
              DATE_FORMAT(d.leave_date, '%Y-%m-%d') AS leave_date,
              e.full_name, e.role, b.code AS branch_code, b.name AS branch_name, b.timezone
       FROM leave_request_dates d
       INNER JOIN leave_requests r ON r.id = d.leave_request_id
       INNER JOIN employees e ON e.id = r.employee_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE ${whereSql}
         AND ((r.leave_type IN ('sakit', 'izin') AND r.status = 'recorded')
           OR (r.leave_type = 'cuti' AND r.status = 'approved'))
       ORDER BY d.leave_date DESC`,
      params
    )

    const leaveIds = [...new Set(leaveDateRows.map((l) => l.leave_request_id))]
    let leaveFiles = []
    if (leaveIds.length > 0) {
      const [lFiles] = await pool.query(
        'SELECT id, leave_request_id, original_name FROM leave_attachments WHERE leave_request_id IN (?)',
        [leaveIds]
      )
      leaveFiles = lFiles
    }

    const mappedLeaves = leaveDateRows.map((row) => ({
      id: `leave-${row.id}`,
      employeeId: row.employee_id,
      fullName: row.full_name,
      role: row.role,
      branchCode: row.branch_code,
      branchName: row.branch_name,
      zoneLabel: getZoneLabel(row.timezone),
      date: row.leave_date,
      workType: '-',
      checkIn: null,
      checkOut: null,
      status:
        row.leave_type === 'sakit'
          ? 'Sakit'
          : row.leave_type === 'izin'
            ? 'Izin'
            : 'Cuti',
      wfhApprovalStatus: 'not_applicable',
      noteHtml: row.reason || '',
      attachments: leaveFiles
        .filter((f) => f.leave_request_id === row.leave_request_id)
        .map((f) => ({ id: f.id, name: f.original_name, kind: 'leave' })),
    }))

    const attendances = [...mappedAtts, ...mappedLeaves].sort((a, b) =>
      b.date.localeCompare(a.date)
    )

    return res.json({ attendances })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat monitoring: ${err.message}` })
  }
}

const manualCheckout = async (req, res) => {
  try {
    const attId = Number(req.params.id)
    const { time = '17:00' } = req.body || {}

    const [rows] = await pool.query(
      `SELECT a.id, DATE_FORMAT(a.attendance_date, '%Y-%m-%d') AS attendance_date,
              a.timezone_snapshot, e.role
       FROM attendances a
       INNER JOIN employees e ON e.id = a.employee_id
       WHERE a.id = ? LIMIT 1`,
      [attId]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data absensi tidak ditemukan.' })
    }
    if (!canAccessTargetRole(req.user.role, rows[0].role)) {
      return res.status(403).json({ message: 'Karyawan berada di luar scope role Anda.' })
    }

    const offsetHours = rows[0].timezone_snapshot === 'Asia/Makassar' ? '+08:00' : '+07:00'
    const isoWithOffset = `${rows[0].attendance_date}T${time}:00${offsetHours}`
    const parsedUtc = new Date(isoWithOffset)
    const utcMysql = Number.isNaN(parsedUtc.getTime())
      ? new Date().toISOString().slice(0, 19).replace('T', ' ')
      : parsedUtc.toISOString().slice(0, 19).replace('T', ' ')

    await pool.query(
      'UPDATE attendances SET check_out_at = ?, manual_checkout_by = ? WHERE id = ?',
      [utcMysql, req.user.id, attId]
    )

    return res.json({ message: 'Jam pulang berhasil dilengkapi.', checkOut: time })
  } catch (err) {
    return res.status(500).json({ message: `Gagal melengkapi jam pulang: ${err.message}` })
  }
}

const getLeaves = async (req, res) => {
  try {
    const { whereSql, params } = buildScopeClause(req.scopeRoles, 'e')
    const [rows] = await pool.query(
      `SELECT r.id, r.employee_id, r.leave_type, r.reason, r.status, r.review_note,
              e.full_name, e.role, b.code AS branch_code, b.name AS branch_name
       FROM leave_requests r
       INNER JOIN employees e ON e.id = r.employee_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE ${whereSql}
       ORDER BY r.id DESC`,
      params
    )

    if (rows.length === 0) return res.json({ leaveRequests: [] })

    const ids = rows.map((r) => r.id)
    const [dateRows] = await pool.query(
      `SELECT leave_request_id, DATE_FORMAT(leave_date, '%Y-%m-%d') AS leave_date
       FROM leave_request_dates WHERE leave_request_id IN (?) ORDER BY leave_date ASC`,
      [ids]
    )
    const [fileRows] = await pool.query(
      'SELECT id, leave_request_id, original_name FROM leave_attachments WHERE leave_request_id IN (?)',
      [ids]
    )

    const leaveRequests = rows.map((r) => ({
      id: r.id,
      employeeId: r.employee_id,
      fullName: r.full_name,
      role: r.role,
      branchCode: r.branch_code,
      branchName: r.branch_name,
      leaveType: r.leave_type,
      dates: dateRows.filter((d) => d.leave_request_id === r.id).map((d) => d.leave_date),
      reasonHtml: r.reason || '',
      files: fileRows
        .filter((f) => f.leave_request_id === r.id)
        .map((f) => ({ id: f.id, name: f.original_name })),
      status: r.status,
      reviewNote: r.review_note || '',
    }))

    return res.json({ leaveRequests })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat daftar izin/cuti: ${err.message}` })
  }
}

const reviewLeave = async (req, res) => {
  try {
    const leaveId = Number(req.params.id)
    const { status, reviewNote = '' } = req.body || {}

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status review harus approved atau rejected.' })
    }

    const [rows] = await pool.query(
      `SELECT r.id, r.leave_type, e.role
       FROM leave_requests r
       INNER JOIN employees e ON e.id = r.employee_id
       WHERE r.id = ? LIMIT 1`,
      [leaveId]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Pengajuan tidak ditemukan.' })
    }
    if (rows[0].leave_type !== 'cuti') {
      return res.status(400).json({ message: 'Hanya pengajuan Cuti yang memerlukan approval.' })
    }
    if (!canAccessTargetRole(req.user.role, rows[0].role)) {
      return res.status(403).json({ message: 'Di luar cakupan role Anda.' })
    }

    await pool.query(
      'UPDATE leave_requests SET status = ?, reviewed_by = ?, reviewed_at = UTC_TIMESTAMP(), review_note = ? WHERE id = ?',
      [status, req.user.id, reviewNote, leaveId]
    )

    return res.json({ message: `Pengajuan cuti berhasil di-${status}.` })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memproses cuti: ${err.message}` })
  }
}

const getEmployees = async (req, res) => {
  try {
    const { whereSql, params } = buildScopeClause(req.scopeRoles, 'e')
    const [rows] = await pool.query(
      `SELECT e.id, e.full_name, e.email, e.role, e.position, e.employment_status,
              e.work_mode, e.is_active,
              b.code AS branch_code, b.name AS branch_name, b.timezone
       FROM employees e
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE ${whereSql}
       ORDER BY e.id ASC`,
      params
    )

    const empIds = rows.map((r) => r.id)
    let wfhDayRows = []
    if (empIds.length > 0) {
      const [days] = await pool.query(
        'SELECT employee_id, day_of_week FROM employee_wfh_days WHERE employee_id IN (?) ORDER BY day_of_week ASC',
        [empIds]
      )
      wfhDayRows = days
    }

    const employees = rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      role: r.role,
      position: r.position || r.role,
      employmentStatus: r.employment_status || 'PEGAWAI KONTRAK',
      branchCode: r.branch_code,
      branchName: r.branch_name,
      timezone: r.timezone,
      workMode: r.work_mode,
      wfhDays: wfhDayRows
        .filter((d) => d.employee_id === r.id)
        .map((d) => Number(d.day_of_week)),
      isActive: Boolean(r.is_active),
    }))

    return res.json({ employees })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat karyawan: ${err.message}` })
  }
}

const updateEmployeeWorkMode = async (req, res) => {
  try {
    const empId = Number(req.params.id)
    const { workMode, wfhDays = [] } = req.body || {}

    const [rows] = await pool.query('SELECT id, role FROM employees WHERE id = ? LIMIT 1', [
      empId,
    ])
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Karyawan tidak ditemukan.' })
    }
    const targetRole = rows[0].role
    if (!canAccessTargetRole(req.user.role, targetRole)) {
      return res.status(403).json({ message: 'Di luar cakupan role Anda.' })
    }
    if (!supportsWfhForRole(targetRole) || isFullWfaRole(targetRole)) {
      return res.status(400).json({
        message: 'Mode kerja role ini tetap (guru wajib WFO, marketing wajib WFA).',
      })
    }
    if (!['WFO', 'WFH', 'HYBRID'].includes(workMode)) {
      return res.status(400).json({ message: 'Mode kerja harus WFO, WFH, atau HYBRID.' })
    }

    const cleanDays = Array.isArray(wfhDays)
      ? [...new Set(wfhDays.map(Number).filter((d) => d >= 1 && d <= 7))].sort(
          (a, b) => a - b
        )
      : []

    if (workMode === 'HYBRID' && cleanDays.length > 3) {
      return res.status(400).json({ message: 'Maksimal 3 hari WFH untuk mode Hybrid.' })
    }

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      await conn.query('UPDATE employees SET work_mode = ? WHERE id = ?', [
        workMode,
        empId,
      ])
      await conn.query('DELETE FROM employee_wfh_days WHERE employee_id = ?', [empId])
      if (workMode === 'HYBRID') {
        for (const d of cleanDays) {
          await conn.query(
            'INSERT INTO employee_wfh_days (employee_id, day_of_week) VALUES (?, ?)',
            [empId, d]
          )
        }
      }
      await conn.commit()
    } catch (txErr) {
      await conn.rollback()
      throw txErr
    } finally {
      conn.release()
    }

    return res.json({ workMode, wfhDays: workMode === 'HYBRID' ? cleanDays : [] })
  } catch (err) {
    return res.status(500).json({ message: `Gagal mengubah mode kerja: ${err.message}` })
  }
}

const toggleEmployeeStatus = async (req, res) => {
  try {
    const empId = Number(req.params.id)
    const [rows] = await pool.query(
      'SELECT id, role, is_active FROM employees WHERE id = ? LIMIT 1',
      [empId]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Karyawan tidak ditemukan.' })
    }
    if (!canAccessTargetRole(req.user.role, rows[0].role)) {
      return res.status(403).json({ message: 'Di luar cakupan role Anda.' })
    }

    const nextActive = rows[0].is_active ? 0 : 1
    await pool.query('UPDATE employees SET is_active = ? WHERE id = ?', [
      nextActive,
      empId,
    ])
    return res.json({ isActive: Boolean(nextActive) })
  } catch (err) {
    return res.status(500).json({ message: `Gagal ubah status akun: ${err.message}` })
  }
}

const resetEmployeePassword = async (req, res) => {
  try {
    const empId = Number(req.params.id)
    const { newPassword } = req.body || {}
    if (!newPassword || String(newPassword).trim().length < 6) {
      return res.status(400).json({ message: 'Kata sandi baru minimal 6 karakter.' })
    }

    const [rows] = await pool.query('SELECT id, role FROM employees WHERE id = ? LIMIT 1', [
      empId,
    ])
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Karyawan tidak ditemukan.' })
    }
    if (!canAccessTargetRole(req.user.role, rows[0].role)) {
      return res.status(403).json({ message: 'Di luar cakupan role Anda.' })
    }

    const hash = await bcrypt.hash(String(newPassword).trim(), 10)
    await pool.query('UPDATE employees SET password_hash = ? WHERE id = ?', [hash, empId])
    return res.json({ message: 'Password karyawan berhasil direset.' })
  } catch (err) {
    return res.status(500).json({ message: `Gagal reset password: ${err.message}` })
  }
}

async function computeReportRows(scopeRoles, month, branch = 'ALL', role = 'ALL') {
  const { whereSql, params } = buildScopeClause(scopeRoles, 'e', branch, role)
  const [empRows] = await pool.query(
    `SELECT e.id, e.full_name, e.role, b.code AS branch_code, b.name AS branch_name, b.timezone
     FROM employees e
     INNER JOIN branches b ON b.id = e.branch_id
     WHERE ${whereSql}
     ORDER BY e.id ASC`,
    params
  )

  if (empRows.length === 0) return []
  const empIds = empRows.map((e) => e.id)

  const monthCondition =
    month && /^\d{4}-\d{2}$/.test(month)
      ? "AND DATE_FORMAT(attendance_date, '%Y-%m') = ?"
      : ''
  const attParams = monthCondition ? [empIds, month] : [empIds]

  const [attRows] = await pool.query(
    `SELECT employee_id, DATE_FORMAT(attendance_date, '%Y-%m-%d') AS attendance_date,
            work_type, check_in_at, check_out_at, timezone_snapshot
     FROM attendances
     WHERE employee_id IN (?) ${monthCondition}`,
    attParams
  )

  const leaveMonthCond =
    month && /^\d{4}-\d{2}$/.test(month)
      ? "AND DATE_FORMAT(d.leave_date, '%Y-%m') = ?"
      : ''
  const leaveParams = leaveMonthCond ? [empIds, month] : [empIds]

  const [leaveRows] = await pool.query(
    `SELECT r.employee_id, r.leave_type
     FROM leave_request_dates d
     INNER JOIN leave_requests r ON r.id = d.leave_request_id
     WHERE r.employee_id IN (?) ${leaveMonthCond}
       AND ((r.leave_type IN ('sakit', 'izin') AND r.status = 'recorded')
         OR (r.leave_type = 'cuti' AND r.status = 'approved'))`,
    leaveParams
  )

  return empRows.map((emp) => {
    const todayLocal = getLocalDateString(new Date(), emp.timezone)
    const logs = attRows.filter((a) => a.employee_id === emp.id)
    const leaves = leaveRows.filter((l) => l.employee_id === emp.id)

    let wfoComplete = 0
    let incomplete = 0
    let wfh = 0

    for (const row of logs) {
      const status = resolveAttendanceDisplayStatus(row, todayLocal)
      if (status === 'Absen Pulang' || status === 'Absen Datang') wfoComplete += 1
      else if (status === 'Belum Absen Pulang') incomplete += 1
      else if (status === 'WFH' || status === 'WFA') wfh += 1
    }

    return {
      id: emp.id,
      fullName: emp.full_name,
      role: emp.role,
      branch: `${emp.branch_name} (${getZoneLabel(emp.timezone)})`,
      wfoComplete,
      incomplete,
      wfh,
      sakit: leaves.filter((l) => l.leave_type === 'sakit').length,
      izin: leaves.filter((l) => l.leave_type === 'izin').length,
      cuti: leaves.filter((l) => l.leave_type === 'cuti').length,
    }
  })
}

const getReports = async (req, res) => {
  try {
    const { month = '2026-12', branch = 'ALL', role = 'ALL' } = req.query || {}
    const rows = await computeReportRows(req.scopeRoles, month, branch, role)
    return res.json({ reports: rows })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat rekap laporan: ${err.message}` })
  }
}

const exportReportsExcel = async (req, res) => {
  try {
    const { month = '2026-12', branch = 'ALL', role = 'ALL' } = req.query || {}
    const rows = await computeReportRows(req.scopeRoles, month, branch, role)

    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet(`Rekap ${month}`)
    const includeWfhCol = req.user.role !== 'mstr-guru'

    const columns = [
      { header: 'No', key: 'no', width: 6 },
      { header: 'Nama Karyawan', key: 'fullName', width: 28 },
      { header: 'Role', key: 'role', width: 14 },
      { header: 'Cabang & Zona', key: 'branch', width: 24 },
      { header: 'WFO', key: 'wfoComplete', width: 10 },
      { header: 'Belum Pulang', key: 'incomplete', width: 14 },
      ...(includeWfhCol ? [{ header: 'WFH / WFA', key: 'wfh', width: 12 }] : []),
      { header: 'Sakit', key: 'sakit', width: 10 },
      { header: 'Izin', key: 'izin', width: 10 },
      { header: 'Cuti', key: 'cuti', width: 10 },
    ]
    sheet.columns = columns

    rows.forEach((r, idx) => {
      sheet.addRow({
        no: idx + 1,
        fullName: r.fullName,
        role: r.role,
        branch: r.branch,
        wfoComplete: r.wfoComplete,
        incomplete: r.incomplete,
        ...(includeWfhCol ? { wfh: r.wfh } : {}),
        sakit: r.sakit,
        izin: r.izin,
        cuti: r.cuti,
      })
    })

    sheet.getRow(1).font = { bold: true }

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="rekap-absensi-${req.user.role}-${month}.xlsx"`
    )

    await workbook.xlsx.write(res)
    return res.end()
  } catch (err) {
    return res.status(500).json({ message: `Gagal export Excel: ${err.message}` })
  }
}

module.exports = {
  getDashboard,
  manualCheckout,
  getLeaves,
  reviewLeave,
  getEmployees,
  updateEmployeeWorkMode,
  toggleEmployeeStatus,
  resetEmployeePassword,
  getReports,
  exportReportsExcel,
}

