const pool = require('../config/db')
const { computeLeaveQuota, isRichTextEmpty } = require('../utils/leaveQuota')
const { getLocalDateString } = require('../utils/timezone')

const getQuota = async (req, res) => {
  try {
    const todayLocal = getLocalDateString(new Date(), req.user.timezone)
    const quota = await computeLeaveQuota(
      pool,
      req.user.id,
      todayLocal.slice(0, 4),
      todayLocal.slice(0, 7)
    )
    return res.json(quota)
  } catch (err) {
    return res.status(500).json({ message: `Gagal menghitung kuota cuti: ${err.message}` })
  }
}

const getMyLeaves = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, leave_type, reason, status, review_note, created_at
       FROM leave_requests
       WHERE employee_id = ?
       ORDER BY id DESC`,
      [req.user.id]
    )

    if (rows.length === 0) return res.json({ requests: [] })

    const ids = rows.map((r) => r.id)
    const [dateRows] = await pool.query(
      `SELECT leave_request_id, DATE_FORMAT(leave_date, '%Y-%m-%d') AS leave_date
       FROM leave_request_dates
       WHERE leave_request_id IN (?)
       ORDER BY leave_date ASC`,
      [ids]
    )
    const [fileRows] = await pool.query(
      `SELECT id, leave_request_id, original_name
       FROM leave_attachments
       WHERE leave_request_id IN (?)`,
      [ids]
    )

    const requests = rows.map((r) => ({
      id: r.id,
      type: r.leave_type,
      dates: dateRows.filter((d) => d.leave_request_id === r.id).map((d) => d.leave_date),
      reasonHtml: r.reason || '',
      files: fileRows
        .filter((f) => f.leave_request_id === r.id)
        .map((f) => ({ id: f.id, name: f.original_name })),
      status: r.status,
      note: r.review_note || '',
      createdAt: r.created_at,
    }))

    return res.json({ requests })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat pengajuan: ${err.message}` })
  }
}

const createLeave = async (req, res) => {
  try {
    const { leaveType, reasonHtml = '' } = req.body || {}
    let dates = []
    if (Array.isArray(req.body?.dates)) {
      dates = req.body.dates
    } else if (typeof req.body?.dates === 'string') {
      try {
        const parsed = JSON.parse(req.body.dates)
        dates = Array.isArray(parsed) ? parsed : [req.body.dates]
      } catch {
        dates = req.body.dates
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      }
    }

    const cleanDates = [...new Set(dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort()
    const files = Array.isArray(req.files) ? req.files : []

    if (!['sakit', 'izin', 'cuti'].includes(leaveType)) {
      return res.status(400).json({ message: 'Jenis pengajuan harus sakit, izin, atau cuti.' })
    }
    if (cleanDates.length === 0) {
      return res.status(400).json({ message: 'Pilih minimal 1 tanggal pengajuan.' })
    }

    if (leaveType === 'sakit' && files.length === 0) {
      return res.status(400).json({
        message: 'Pengajuan sakit wajib mengupload minimal 1 file surat dokter.',
      })
    }

    if (leaveType === 'izin' && isRichTextEmpty(reasonHtml)) {
      return res.status(400).json({
        message: 'Pengajuan izin wajib mengisi alasan.',
      })
    }

    if (leaveType === 'cuti') {
      if (cleanDates.length < 2) {
        return res.status(400).json({
          message: 'Pengajuan cuti minimal memilih 2 tanggal (boleh berderet atau loncat).',
        })
      }
      if (isRichTextEmpty(reasonHtml) && files.length === 0) {
        return res.status(400).json({
          message: 'Pengajuan cuti wajib mengisi alasan teks atau mengupload file surat.',
        })
      }

      const targetYear = cleanDates[0].slice(0, 4)
      const targetMonth = cleanDates[0].slice(0, 7)
      const quota = await computeLeaveQuota(pool, req.user.id, targetYear, targetMonth)
      if (!quota.canRequestCuti || cleanDates.length > quota.effectiveMonthlyMax) {
        return res.status(400).json({
          message: `Kuota cuti bulan ini hanya tersisa ${quota.effectiveMonthlyMax} hari (sisa tahunan ${quota.remainingAnnual}/10).`,
        })
      }
    }

    const status = leaveType === 'cuti' ? 'pending' : 'recorded'
    const defaultNote =
      status === 'recorded' ? 'Otomatis tercatat tanpa approval atasan' : null

    const conn = await pool.getConnection()
    let insertedId
    try {
      await conn.beginTransaction()
      const [result] = await conn.query(
        `INSERT INTO leave_requests (employee_id, leave_type, reason, status, review_note)
         VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, leaveType, reasonHtml || null, status, defaultNote]
      )
      insertedId = result.insertId

      for (const dt of cleanDates) {
        await conn.query(
          'INSERT INTO leave_request_dates (leave_request_id, leave_date) VALUES (?, ?)',
          [insertedId, dt]
        )
      }

      for (const f of files) {
        await conn.query(
          `INSERT INTO leave_attachments (leave_request_id, original_name, stored_name, file_path, mime_type, file_size)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            insertedId,
            f.originalname,
            f.filename,
            `leaves/${f.filename}`,
            f.mimetype,
            f.size,
          ]
        )
      }

      await conn.commit()
    } catch (txErr) {
      await conn.rollback()
      throw txErr
    } finally {
      conn.release()
    }

    return res.status(201).json({
      id: insertedId,
      status,
      message:
        status === 'recorded'
          ? `Pengajuan ${leaveType} langsung tercatat.`
          : 'Pengajuan cuti berhasil dikirim untuk persetujuan atasan.',
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal menyimpan pengajuan: ${err.message}` })
  }
}

module.exports = {
  getQuota,
  getMyLeaves,
  createLeave,
}

