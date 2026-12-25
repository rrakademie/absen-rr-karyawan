const pool = require('../config/db')
const { checkBranchOfficeWifi, normalizeIp } = require('../middleware/officeWifi')
const {
  resolveAttendanceDisplayStatus,
  resolveEffectiveModeToday,
} = require('../utils/attendanceStatus')
const { computeLeaveQuota, isRichTextEmpty } = require('../utils/leaveQuota')
const { isFullWfaRole, supportsWfhForRole } = require('../utils/roles')
const {
  formatTimeByZone,
  getLocalDateString,
  getZoneLabel,
  toMysqlUtcDatetime,
} = require('../utils/timezone')

const networkStatus = async (req, res) => {
  try {
    const clientIp = normalizeIp(req.ip || req.socket?.remoteAddress)
    const isOfficeWifi = await checkBranchOfficeWifi(req.user.branch_id, clientIp)
    const effectiveModeToday = resolveEffectiveModeToday(req.user, req.user.wfhDays)

    return res.json({
      isOfficeWifi,
      effectiveModeToday,
      workMode: req.user.work_mode,
      wfhDays: req.user.wfhDays,
      branchCode: req.user.branch_code,
      branchName: req.user.branch_name,
      timezone: req.user.timezone,
      zoneLabel: getZoneLabel(req.user.timezone),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal cek jaringan: ${err.message}` })
  }
}

const updateMyWorkMode = async (req, res) => {
  try {
    if (!supportsWfhForRole(req.user.role) || isFullWfaRole(req.user.role)) {
      return res.status(403).json({
        message:
          req.user.role === 'guru'
            ? 'Role guru wajib WFO menggunakan WiFi kantor.'
            : 'Role marketing beroperasi dalam mode tetap WFA.',
      })
    }

    const { workMode, wfhDays = [] } = req.body || {}
    const allowedModes = ['WFO', 'WFH', 'HYBRID']
    if (!allowedModes.includes(workMode)) {
      return res.status(400).json({ message: 'Mode kerja harus WFO, WFH, atau HYBRID.' })
    }

    const cleanDays = Array.isArray(wfhDays)
      ? [...new Set(wfhDays.map(Number).filter((d) => d >= 1 && d <= 7))].sort(
          (a, b) => a - b
        )
      : []

    if (workMode === 'HYBRID' && cleanDays.length > 3) {
      return res.status(400).json({
        message: 'Jadwal WFH untuk mode Hybrid maksimal 3 hari dalam seminggu.',
      })
    }

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      await conn.query('UPDATE employees SET work_mode = ? WHERE id = ?', [
        workMode,
        req.user.id,
      ])
      await conn.query('DELETE FROM employee_wfh_days WHERE employee_id = ?', [
        req.user.id,
      ])
      if (workMode === 'HYBRID' && cleanDays.length > 0) {
        for (const d of cleanDays) {
          await conn.query(
            'INSERT INTO employee_wfh_days (employee_id, day_of_week) VALUES (?, ?)',
            [req.user.id, d]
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

    const nextUser = { ...req.user, work_mode: workMode }
    return res.json({
      workMode,
      wfhDays: workMode === 'HYBRID' ? cleanDays : [],
      effectiveModeToday: resolveEffectiveModeToday(
        nextUser,
        workMode === 'HYBRID' ? cleanDays : []
      ),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal ubah mode kerja: ${err.message}` })
  }
}

const getToday = async (req, res) => {
  try {
    const todayLocal = getLocalDateString(new Date(), req.user.timezone)
    const [attRows] = await pool.query(
      'SELECT * FROM attendances WHERE employee_id = ? AND attendance_date = ? LIMIT 1',
      [req.user.id, todayLocal]
    )

    let attachments = []
    const record = attRows[0] || null
    if (record) {
      const [attFiles] = await pool.query(
        'SELECT id, original_name FROM attendance_attachments WHERE attendance_id = ?',
        [record.id]
      )
      attachments = attFiles
    }

    const [leaveRows] = await pool.query(
      `SELECT r.leave_type, r.status
       FROM leave_requests r
       INNER JOIN leave_request_dates d ON d.leave_request_id = r.id
       WHERE r.employee_id = ? AND d.leave_date = ?
         AND ((r.leave_type IN ('sakit', 'izin') AND r.status = 'recorded')
           OR (r.leave_type = 'cuti' AND r.status = 'approved'))
       LIMIT 1`,
      [req.user.id, todayLocal]
    )

    const quota = await computeLeaveQuota(
      pool,
      req.user.id,
      todayLocal.slice(0, 4),
      todayLocal.slice(0, 7)
    )

    const clientIp = normalizeIp(req.ip || req.socket?.remoteAddress)
    const isOfficeWifi = await checkBranchOfficeWifi(req.user.branch_id, clientIp)
    const effectiveModeToday = resolveEffectiveModeToday(req.user, req.user.wfhDays)

    let computedStatus = resolveAttendanceDisplayStatus(record, todayLocal)
    if (leaveRows.length > 0 && !record) {
      const t = leaveRows[0].leave_type
      computedStatus = t === 'sakit' ? 'Sakit' : t === 'izin' ? 'Izin' : 'Cuti'
    }

    return res.json({
      todayIso: todayLocal,
      zoneLabel: getZoneLabel(req.user.timezone),
      isOfficeWifi,
      effectiveModeToday,
      workMode: req.user.work_mode,
      wfhDays: req.user.wfhDays,
      computedStatus,
      leaveQuota: quota,
      record: record
        ? {
            id: record.id,
            workType: record.work_type,
            checkInAt: record.check_in_at,
            checkOutAt: record.check_out_at,
            checkInTime: formatTimeByZone(record.check_in_at, req.user.timezone),
            checkOutTime: formatTimeByZone(record.check_out_at, req.user.timezone),
            wfhReport: record.wfh_report || '',
            attachments,
          }
        : null,
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat absen hari ini: ${err.message}` })
  }
}

const getHistory = async (req, res) => {
  try {
    const { month, status } = req.query || {}
    const todayLocal = getLocalDateString(new Date(), req.user.timezone)
    const zoneLabel = getZoneLabel(req.user.timezone)

    const params = [req.user.id]
    let monthFilterSql = ''
    if (month && /^\d{4}-\d{2}$/.test(String(month))) {
      monthFilterSql = "AND DATE_FORMAT(attendance_date, '%Y-%m') = ?"
      params.push(month)
    }

    const [attRows] = await pool.query(
      `SELECT id, DATE_FORMAT(attendance_date, '%Y-%m-%d') AS attendance_date,
              work_type, check_in_at, check_out_at, wfh_report, timezone_snapshot
       FROM attendances
       WHERE employee_id = ? ${monthFilterSql}
       ORDER BY attendance_date DESC`,
      params
    )

    const attItems = attRows.map((row) => {
      const tz = row.timezone_snapshot || req.user.timezone
      return {
        id: `att-${row.id}`,
        date: row.attendance_date,
        workType: row.work_type,
        checkIn: formatTimeByZone(row.check_in_at, tz),
        checkOut: formatTimeByZone(row.check_out_at, tz),
        zoneLabel: getZoneLabel(tz),
        status: resolveAttendanceDisplayStatus(row, todayLocal),
      }
    })

    const leaveParams = [req.user.id]
    let leaveMonthSql = ''
    if (month && /^\d{4}-\d{2}$/.test(String(month))) {
      leaveMonthSql = "AND DATE_FORMAT(d.leave_date, '%Y-%m') = ?"
      leaveParams.push(month)
    }

    const [leaveDates] = await pool.query(
      `SELECT d.id, DATE_FORMAT(d.leave_date, '%Y-%m-%d') AS leave_date, r.leave_type
       FROM leave_request_dates d
       INNER JOIN leave_requests r ON r.id = d.leave_request_id
       WHERE r.employee_id = ?
         AND ((r.leave_type IN ('sakit', 'izin') AND r.status = 'recorded')
           OR (r.leave_type = 'cuti' AND r.status = 'approved'))
         ${leaveMonthSql}
       ORDER BY d.leave_date DESC`,
      leaveParams
    )

    const leaveItems = leaveDates.map((row) => ({
      id: `leave-${row.id}`,
      date: row.leave_date,
      workType: '-',
      checkIn: null,
      checkOut: null,
      zoneLabel,
      status:
        row.leave_type === 'sakit'
          ? 'Sakit'
          : row.leave_type === 'izin'
            ? 'Izin'
            : 'Cuti',
    }))

    let merged = [...attItems, ...leaveItems].sort((a, b) =>
      b.date.localeCompare(a.date)
    )

    if (status && status !== 'ALL') {
      merged = merged.filter((item) => item.status === status)
    }

    return res.json({ history: merged })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat riwayat: ${err.message}` })
  }
}

const checkInWfo = async (req, res) => {
  try {
    const now = new Date()
    const todayLocal = getLocalDateString(now, req.user.timezone)

    const [existing] = await pool.query(
      'SELECT id, work_type, check_in_at FROM attendances WHERE employee_id = ? AND attendance_date = ? LIMIT 1',
      [req.user.id, todayLocal]
    )

    if (existing.length > 0 && existing[0].check_in_at) {
      return res.status(400).json({ message: 'Anda sudah melakukan absen datang hari ini.' })
    }

    const utcNow = toMysqlUtcDatetime(now)
    await pool.query(
      `INSERT INTO attendances (
         employee_id, branch_id, attendance_date, work_type, check_in_at,
         check_in_ip, wfh_approval_status, timezone_snapshot
       ) VALUES (?, ?, ?, 'WFO', ?, ?, 'not_applicable', ?)`,
      [
        req.user.id,
        req.user.branch_id,
        todayLocal,
        utcNow,
        req.clientIp || null,
        req.user.timezone,
      ]
    )

    return res.status(201).json({
      message: 'Absen Datang WFO berhasil dicatat.',
      checkInTime: formatTimeByZone(now, req.user.timezone),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal absen datang: ${err.message}` })
  }
}

const checkOutWfo = async (req, res) => {
  try {
    const now = new Date()
    const todayLocal = getLocalDateString(now, req.user.timezone)

    const [rows] = await pool.query(
      'SELECT id, work_type, check_in_at, check_out_at FROM attendances WHERE employee_id = ? AND attendance_date = ? LIMIT 1',
      [req.user.id, todayLocal]
    )

    if (rows.length === 0 || !rows[0].check_in_at) {
      return res.status(400).json({ message: 'Anda belum melakukan Absen Datang hari ini.' })
    }
    if (rows[0].check_out_at) {
      return res.status(400).json({ message: 'Anda sudah melakukan Absen Pulang hari ini.' })
    }

    await pool.query(
      'UPDATE attendances SET check_out_at = ?, check_out_ip = ? WHERE id = ?',
      [toMysqlUtcDatetime(now), req.clientIp || null, rows[0].id]
    )

    return res.json({
      message: 'Absen Pulang WFO berhasil dicatat.',
      checkOutTime: formatTimeByZone(now, req.user.timezone),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal absen pulang: ${err.message}` })
  }
}

const startRemoteWork = async (req, res) => {
  try {
    if (!supportsWfhForRole(req.user.role)) {
      return res.status(403).json({ message: 'Role guru hanya bisa absen WFO.' })
    }

    const now = new Date()
    const todayLocal = getLocalDateString(now, req.user.timezone)
    const remoteType = isFullWfaRole(req.user.role) ? 'WFA' : 'WFH'

    const [existing] = await pool.query(
      'SELECT id, check_in_at FROM attendances WHERE employee_id = ? AND attendance_date = ? LIMIT 1',
      [req.user.id, todayLocal]
    )

    if (existing.length > 0 && existing[0].check_in_at) {
      return res.status(400).json({ message: 'Anda sudah menekan Mulai Kerja hari ini.' })
    }

    await pool.query(
      `INSERT INTO attendances (
         employee_id, branch_id, attendance_date, work_type, check_in_at,
         check_in_ip, wfh_approval_status, timezone_snapshot
       ) VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)`,
      [
        req.user.id,
        req.user.branch_id,
        todayLocal,
        remoteType,
        toMysqlUtcDatetime(now),
        normalizeIp(req.ip || req.socket?.remoteAddress),
        req.user.timezone,
      ]
    )

    return res.status(201).json({
      message: `Mulai Kerja ${remoteType} berhasil dicatat.`,
      workType: remoteType,
      checkInTime: formatTimeByZone(now, req.user.timezone),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal mulai kerja: ${err.message}` })
  }
}

const submitRemoteReport = async (req, res) => {
  try {
    if (!supportsWfhForRole(req.user.role)) {
      return res.status(403).json({ message: 'Role guru hanya bisa absen WFO.' })
    }

    const { reportHtml = '' } = req.body || {}
    if (isRichTextEmpty(reportHtml)) {
      return res.status(400).json({
        message: 'Laporan pekerjaan wajib diisi sebelum submit.',
      })
    }

    const now = new Date()
    const todayLocal = getLocalDateString(now, req.user.timezone)

    const [rows] = await pool.query(
      'SELECT id, work_type, check_in_at, check_out_at FROM attendances WHERE employee_id = ? AND attendance_date = ? LIMIT 1',
      [req.user.id, todayLocal]
    )

    if (rows.length === 0 || !rows[0].check_in_at) {
      return res.status(400).json({
        message: 'Tekan tombol Mulai Kerja terlebih dahulu sebelum mengirim laporan.',
      })
    }
    if (rows[0].check_out_at) {
      return res.status(400).json({ message: 'Laporan kerja hari ini sudah dikirim.' })
    }

    const attId = rows[0].id
    const files = Array.isArray(req.files) ? req.files : []

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      await conn.query(
        `UPDATE attendances
         SET check_out_at = ?, check_out_ip = ?, wfh_report = ?, wfh_approval_status = 'approved'
         WHERE id = ?`,
        [
          toMysqlUtcDatetime(now),
          normalizeIp(req.ip || req.socket?.remoteAddress),
          reportHtml,
          attId,
        ]
      )

      for (const f of files) {
        await conn.query(
          `INSERT INTO attendance_attachments (attendance_id, original_name, stored_name, file_path, mime_type, file_size)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [attId, f.originalname, f.filename, `wfh/${f.filename}`, f.mimetype, f.size]
        )
      }
      await conn.commit()
    } catch (txErr) {
      await conn.rollback()
      throw txErr
    } finally {
      conn.release()
    }

    return res.json({
      message: `Laporan ${rows[0].work_type} langsung tercatat tanpa persetujuan master.`,
      checkOutTime: formatTimeByZone(now, req.user.timezone),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal kirim laporan: ${err.message}` })
  }
}

module.exports = {
  networkStatus,
  updateMyWorkMode,
  getToday,
  getHistory,
  checkInWfo,
  checkOutWfo,
  startRemoteWork,
  submitRemoteReport,
}

