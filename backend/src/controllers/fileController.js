const fs = require('fs')
const path = require('path')
const pool = require('../config/db')
const { UPLOADS_ROOT } = require('../config/storage')
const { canAccessTargetRole } = require('../utils/roles')

const sendSafeUpload = (res, relativePath, originalName) => {
  const resolved = path.resolve(UPLOADS_ROOT, relativePath)
  if (!resolved.startsWith(path.resolve(UPLOADS_ROOT))) {
    return res.status(403).json({ message: 'Path file tidak valid.' })
  }
  if (!fs.existsSync(resolved)) {
    return res.status(404).json({ message: 'File tidak ditemukan di server.' })
  }
  if (originalName) {
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(originalName)}"`)
  }
  return res.sendFile(resolved)
}

const downloadAttendanceFile = async (req, res) => {
  try {
    const id = Number(req.params.attachmentId)
    const [rows] = await pool.query(
      `SELECT aa.file_path, aa.original_name, a.employee_id, e.role
       FROM attendance_attachments aa
       INNER JOIN attendances a ON a.id = aa.attendance_id
       INNER JOIN employees e ON e.id = a.employee_id
       WHERE aa.id = ? LIMIT 1`,
      [id]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lampiran absensi tidak ditemukan.' })
    }
    const row = rows[0]
    if (row.employee_id !== req.user.id && !canAccessTargetRole(req.user.role, row.role)) {
      return res.status(403).json({ message: 'Tidak memiliki akses ke file ini.' })
    }
    return sendSafeUpload(res, row.file_path, row.original_name)
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat lampiran: ${err.message}` })
  }
}

const downloadLeaveFile = async (req, res) => {
  try {
    const id = Number(req.params.attachmentId)
    const [rows] = await pool.query(
      `SELECT la.file_path, la.original_name, lr.employee_id, e.role
       FROM leave_attachments la
       INNER JOIN leave_requests lr ON lr.id = la.leave_request_id
       INNER JOIN employees e ON e.id = lr.employee_id
       WHERE la.id = ? LIMIT 1`,
      [id]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lampiran pengajuan tidak ditemukan.' })
    }
    const row = rows[0]
    if (row.employee_id !== req.user.id && !canAccessTargetRole(req.user.role, row.role)) {
      return res.status(403).json({ message: 'Tidak memiliki akses ke file ini.' })
    }
    return sendSafeUpload(res, row.file_path, row.original_name)
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat lampiran: ${err.message}` })
  }
}

const downloadPayslipFile = async (req, res) => {
  try {
    const id = Number(req.params.payslipId)
    const [rows] = await pool.query(
      'SELECT recipient_id, attachment_path, attachment_name FROM payslips WHERE id = ? LIMIT 1',
      [id]
    )
    if (rows.length === 0 || !rows[0].attachment_path) {
      return res.status(404).json({ message: 'Lampiran slip gaji tidak ditemukan.' })
    }
    const row = rows[0]
    if (row.recipient_id !== req.user.id && req.user.role !== 'finance') {
      return res.status(403).json({ message: 'Tidak memiliki akses ke lampiran slip ini.' })
    }
    return sendSafeUpload(res, row.attachment_path, row.attachment_name)
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat lampiran slip: ${err.message}` })
  }
}

module.exports = {
  downloadAttendanceFile,
  downloadLeaveFile,
  downloadPayslipFile,
}

