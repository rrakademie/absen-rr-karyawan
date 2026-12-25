const pool = require('../config/db')
const { canAccessTargetRole, isEmployeeRole, resolveScopedRoles } = require('../utils/roles')

const formatPayslipRow = (r) => ({
  id: r.id,
  recipientId: r.recipient_id,
  recipientName: r.recipient_name,
  recipientRole: r.recipient_role,
  jobTitle: r.job_title,
  employmentStatus: r.employment_status,
  branchCode: r.branch_code,
  branchName: r.branch_name,
  branchAddress: r.branch_address,
  period: r.period_month,
  slipDate: r.slip_date_label,
  baseSalary: Number(r.base_salary || 0),
  housingTransportAllowance: Number(r.housing_transport_allowance || 0),
  bpjsAllowance: Number(r.bpjs_allowance || 0),
  bonusAmount:
    r.bonus_amount === null || r.bonus_amount === undefined
      ? null
      : Number(r.bonus_amount),
  deductionIzin: Number(r.deduction_izin || 0),
  deductionAmount: Number(r.deduction_izin || 0),
  financeSignerName: r.finance_signer_name || 'Irene Ardianti',
  note: r.note || '',
  attachmentName: r.attachment_name || '',
  status: r.status,
  sentAt: r.sent_at
    ? new Date(r.sent_at).toISOString().slice(0, 10)
    : '',
})

async function hydrateBonuses(bonusRows) {
  if (bonusRows.length === 0) return []
  const ids = bonusRows.map((b) => b.id)
  const [itemRows] = await pool.query(
    'SELECT id, bonus_id, title, amount FROM employee_bonus_items WHERE bonus_id IN (?) ORDER BY id ASC',
    [ids]
  )

  return bonusRows.map((b) => ({
    id: b.id,
    recipientId: b.recipient_id,
    recipientName: b.recipient_name,
    recipientRole: b.recipient_role,
    branchCode: b.branch_code,
    branchName: b.branch_name,
    period: b.period_month,
    note: b.note || '',
    headNote: b.head_note || '',
    financeNote: b.finance_note || '',
    submittedByRole: b.submitted_by_role,
    status: b.status,
    updatedAt: b.updated_at
      ? new Date(b.updated_at).toISOString().slice(0, 10)
      : '',
    items: itemRows
      .filter((i) => i.bonus_id === b.id)
      .map((i) => ({
        id: i.id,
        title: i.title,
        amount:
          i.amount === null || i.amount === undefined ? null : Number(i.amount),
      })),
  }))
}

const getMyPayslips = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM payslips p
       INNER JOIN employees e ON e.id = p.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE p.recipient_id = ?
       ORDER BY p.period_month DESC, p.id DESC`,
      [req.user.id]
    )
    return res.json({ payslips: rows.map(formatPayslipRow) })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat slip gaji: ${err.message}` })
  }
}

const getBonuses = async (req, res) => {
  try {
    let whereSql = 'eb.recipient_id = ?'
    let params = [req.user.id]

    if (req.user.role.startsWith('mstr-')) {
      const scoped = resolveScopedRoles(req.user.role)
      whereSql = '(eb.recipient_id = ? OR e.role IN (?))'
      params = [req.user.id, scoped]
    } else if (req.user.role === 'finance') {
      whereSql = '1 = 1'
      params = []
    }

    const [rows] = await pool.query(
      `SELECT eb.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM employee_bonuses eb
       INNER JOIN employees e ON e.id = eb.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE ${whereSql}
       ORDER BY eb.id DESC`,
      params
    )

    const bonuses = await hydrateBonuses(rows)
    return res.json({ bonuses })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat bonus: ${err.message}` })
  }
}

const createBonusClaim = async (req, res) => {
  try {
    const { recipientId, period, items = [], note = '' } = req.body || {}
    const targetId = Number(recipientId) || req.user.id

    const [empRows] = await pool.query(
      'SELECT id, role FROM employees WHERE id = ? LIMIT 1',
      [targetId]
    )
    if (empRows.length === 0) {
      return res.status(404).json({ message: 'Penerima bonus tidak ditemukan.' })
    }

    const targetEmp = empRows[0]
    if (targetId !== req.user.id && !canAccessTargetRole(req.user.role, targetEmp.role)) {
      return res.status(403).json({ message: 'Tidak berhak mengajukan bonus untuk user ini.' })
    }

    const cleanItems = Array.isArray(items)
      ? items
          .map((item) => ({
            title: String(item.title || '').trim(),
            amount:
              req.user.role === 'finance' || (!isEmployeeRole(req.user.role) && item.amount !== null && item.amount !== undefined && item.amount !== '')
                ? Number(item.amount) || 0
                : null,
          }))
          .filter((item) => item.title.length > 0)
      : []

    if (cleanItems.length === 0) {
      return res.status(400).json({ message: 'Tambahkan minimal 1 item judul bonus.' })
    }

    const initialStatus =
      req.user.role === 'finance'
        ? 'approved'
        : isEmployeeRole(req.user.role)
          ? 'pending_head'
          : 'pending_finance'

    const conn = await pool.getConnection()
    let insertedId
    try {
      await conn.beginTransaction()
      const [resHeader] = await conn.query(
        `INSERT INTO employee_bonuses (
           recipient_id, period_month, note, submitted_by, submitted_by_role, status
         ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          targetId,
          period || '2026-12',
          String(note || '').trim() || null,
          req.user.id,
          req.user.role,
          initialStatus,
        ]
      )
      insertedId = resHeader.insertId

      for (const item of cleanItems) {
        await conn.query(
          'INSERT INTO employee_bonus_items (bonus_id, title, amount) VALUES (?, ?, ?)',
          [insertedId, item.title, item.amount]
        )
      }
      await conn.commit()
    } catch (txErr) {
      await conn.rollback()
      throw txErr
    } finally {
      conn.release()
    }

    const [createdRows] = await pool.query(
      `SELECT eb.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM employee_bonuses eb
       INNER JOIN employees e ON e.id = eb.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE eb.id = ? LIMIT 1`,
      [insertedId]
    )

    const [hydrated] = await hydrateBonuses(createdRows)
    return res.status(201).json({ bonus: hydrated })
  } catch (err) {
    return res.status(500).json({ message: `Gagal ajukan bonus: ${err.message}` })
  }
}

const headSubmitBonus = async (req, res) => {
  try {
    const bonusId = Number(req.params.id)
    const { items = [], headNote = '' } = req.body || {}

    const [rows] = await pool.query(
      `SELECT eb.*, e.role AS recipient_role
       FROM employee_bonuses eb
       INNER JOIN employees e ON e.id = eb.recipient_id
       WHERE eb.id = ? LIMIT 1`,
      [bonusId]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Klaim bonus tidak ditemukan.' })
    }
    if (!canAccessTargetRole(req.user.role, rows[0].recipient_role)) {
      return res.status(403).json({ message: 'Klaim ini di luar divisi Anda.' })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Daftar item nominal wajib dikirim.' })
    }
    if (items.some((i) => Number(i.amount) <= 0 || Number.isNaN(Number(i.amount)))) {
      return res.status(400).json({
        message: 'Setiap item klaim wajib diisi nominal > 0 sebelum dikirim ke Finance.',
      })
    }

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      for (const item of items) {
        await conn.query(
          'UPDATE employee_bonus_items SET amount = ? WHERE id = ? AND bonus_id = ?',
          [Number(item.amount), Number(item.id), bonusId]
        )
      }
      await conn.query(
        `UPDATE employee_bonuses
         SET status = 'pending_finance', head_note = ?, priced_by_head = ?
         WHERE id = ?`,
        [String(headNote || '').trim() || null, req.user.id, bonusId]
      )
      await conn.commit()
    } catch (txErr) {
      await conn.rollback()
      throw txErr
    } finally {
      conn.release()
    }

    const [updatedRows] = await pool.query(
      `SELECT eb.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM employee_bonuses eb
       INNER JOIN employees e ON e.id = eb.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE eb.id = ? LIMIT 1`,
      [bonusId]
    )
    const [hydrated] = await hydrateBonuses(updatedRows)
    return res.json({ bonus: hydrated })
  } catch (err) {
    return res.status(500).json({ message: `Gagal kirim nominal ke Finance: ${err.message}` })
  }
}

const financeListPayrollData = async (_req, res) => {
  try {
    const [slipRows] = await pool.query(
      `SELECT p.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM payslips p
       INNER JOIN employees e ON e.id = p.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       ORDER BY p.period_month DESC, p.id DESC`
    )

    const [recipientRows] = await pool.query(
      `SELECT e.id, e.full_name, e.email, e.role, e.position, e.employment_status,
              b.code AS branch_code, b.name AS branch_name, b.address AS branch_address
       FROM employees e
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE e.role NOT IN ('finance', 'direktur') AND e.is_active = 1
       ORDER BY e.id ASC`
    )

    const [bonusRows] = await pool.query(
      `SELECT eb.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM employee_bonuses eb
       INNER JOIN employees e ON e.id = eb.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       ORDER BY eb.id DESC`
    )

    const bonuses = await hydrateBonuses(bonusRows)

    return res.json({
      payslips: slipRows.map(formatPayslipRow),
      recipients: recipientRows.map((r) => ({
        id: r.id,
        fullName: r.full_name,
        email: r.email,
        role: r.role,
        jobTitle: String(r.position || r.role || '').toUpperCase(),
        employmentStatus: r.employment_status || 'PEGAWAI KONTRAK',
        branchCode: r.branch_code,
        branchName: r.branch_name,
        branchAddress: r.branch_address,
      })),
      bonuses,
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat payroll Finance: ${err.message}` })
  }
}

const financeCreatePayslip = async (req, res) => {
  try {
    const body = req.body || {}
    const recipientId = Number(body.recipientId)
    const period = String(body.period || '').trim()

    if (!recipientId || !/^\d{4}-\d{2}$/.test(period)) {
      return res.status(400).json({ message: 'Penerima dan periode YYYY-MM wajib valid.' })
    }

    const bonusRaw = body.bonusAmount
    const bonusAmount =
      bonusRaw === null ||
      bonusRaw === undefined ||
      bonusRaw === '' ||
      bonusRaw === 'null'
        ? null
        : Number(bonusRaw) || 0

    const file = Array.isArray(req.files) && req.files[0] ? req.files[0] : null
    const attachmentPath = file ? `payslips/${file.filename}` : null
    const attachmentName = file ? file.originalname : null

    await pool.query(
      `INSERT INTO payslips (
         recipient_id, period_month, slip_date_label, job_title, employment_status,
         branch_address, base_salary, housing_transport_allowance, bpjs_allowance,
         bonus_amount, deduction_izin, finance_signer_name, note,
         attachment_path, attachment_name, status, created_by, sent_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sent', ?, UTC_TIMESTAMP())
       ON DUPLICATE KEY UPDATE
         slip_date_label = VALUES(slip_date_label),
         job_title = VALUES(job_title),
         employment_status = VALUES(employment_status),
         branch_address = VALUES(branch_address),
         base_salary = VALUES(base_salary),
         housing_transport_allowance = VALUES(housing_transport_allowance),
         bpjs_allowance = VALUES(bpjs_allowance),
         bonus_amount = VALUES(bonus_amount),
         deduction_izin = VALUES(deduction_izin),
         finance_signer_name = VALUES(finance_signer_name),
         note = VALUES(note),
         attachment_path = COALESCE(VALUES(attachment_path), attachment_path),
         attachment_name = COALESCE(VALUES(attachment_name), attachment_name),
         sent_at = UTC_TIMESTAMP()`,
      [
        recipientId,
        period,
        String(body.slipDate || '').trim() || period,
        String(body.jobTitle || 'KARYAWAN').toUpperCase(),
        String(body.employmentStatus || 'PEGAWAI KONTRAK').toUpperCase(),
        String(body.branchAddress || 'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3'),
        Number(body.baseSalary || 0),
        Number(body.housingTransportAllowance || 0),
        Number(body.bpjsAllowance || 0),
        bonusAmount,
        Number(body.deductionIzin || 0),
        String(body.financeSignerName || 'Irene Ardianti').trim(),
        String(body.note || '').trim() || null,
        attachmentPath,
        attachmentName,
        req.user.id,
      ]
    )

    const [saved] = await pool.query(
      `SELECT p.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM payslips p
       INNER JOIN employees e ON e.id = p.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE p.recipient_id = ? AND p.period_month = ? LIMIT 1`,
      [recipientId, period]
    )

    return res.status(201).json({ payslip: formatPayslipRow(saved[0]) })
  } catch (err) {
    return res.status(500).json({ message: `Gagal simpan slip gaji: ${err.message}` })
  }
}

const financeUpdateBonusItems = async (req, res) => {
  try {
    const bonusId = Number(req.params.id)
    const { items = [], financeNote = '' } = req.body || {}

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Item nominal bonus wajib diisi.' })
    }
    if (items.some((i) => Number(i.amount) <= 0 || Number.isNaN(Number(i.amount)))) {
      return res.status(400).json({ message: 'Nominal setiap item harus lebih dari 0.' })
    }

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      for (const item of items) {
        await conn.query(
          'UPDATE employee_bonus_items SET amount = ? WHERE id = ? AND bonus_id = ?',
          [Number(item.amount), Number(item.id), bonusId]
        )
      }
      await conn.query(
        'UPDATE employee_bonuses SET finance_note = ?, updated_by_finance = ? WHERE id = ?',
        [String(financeNote || '').trim() || null, req.user.id, bonusId]
      )
      await conn.commit()
    } catch (txErr) {
      await conn.rollback()
      throw txErr
    } finally {
      conn.release()
    }

    const [rows] = await pool.query(
      `SELECT eb.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM employee_bonuses eb
       INNER JOIN employees e ON e.id = eb.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE eb.id = ? LIMIT 1`,
      [bonusId]
    )
    const [hydrated] = await hydrateBonuses(rows)
    return res.json({ bonus: hydrated })
  } catch (err) {
    return res.status(500).json({ message: `Gagal edit bonus: ${err.message}` })
  }
}

const financeSetBonusStatus = (targetStatus) => async (req, res) => {
  try {
    const bonusId = Number(req.params.id)
    const defaultNote =
      targetStatus === 'approved'
        ? 'Disetujui Finance & dikembalikan ke karyawan penerima'
        : 'Ditolak oleh Finance'

    await pool.query(
      `UPDATE employee_bonuses
       SET status = ?, finance_note = COALESCE(NULLIF(finance_note, ''), ?), updated_by_finance = ?
       WHERE id = ?`,
      [targetStatus, defaultNote, req.user.id, bonusId]
    )

    const [rows] = await pool.query(
      `SELECT eb.*, e.full_name AS recipient_name, e.role AS recipient_role,
              b.code AS branch_code, b.name AS branch_name
       FROM employee_bonuses eb
       INNER JOIN employees e ON e.id = eb.recipient_id
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE eb.id = ? LIMIT 1`,
      [bonusId]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data bonus tidak ditemukan.' })
    }
    const [hydrated] = await hydrateBonuses(rows)
    return res.json({ bonus: hydrated })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memperbarui status bonus: ${err.message}` })
  }
}

const financeDeleteBonus = async (req, res) => {
  try {
    const bonusId = Number(req.params.id)
    await pool.query('DELETE FROM employee_bonuses WHERE id = ?', [bonusId])
    return res.json({ message: 'Data bonus berhasil dihapus.' })
  } catch (err) {
    return res.status(500).json({ message: `Gagal hapus bonus: ${err.message}` })
  }
}

module.exports = {
  getMyPayslips,
  getBonuses,
  createBonusClaim,
  headSubmitBonus,
  financeListPayrollData,
  financeCreatePayslip,
  financeUpdateBonusItems,
  financeApproveBonus: financeSetBonusStatus('approved'),
  financeRejectBonus: financeSetBonusStatus('rejected'),
  financeDeleteBonus,
}

