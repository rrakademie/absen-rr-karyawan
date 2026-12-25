const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const pool = require('../config/db')
const { getJwtSecret } = require('../config/envGuard')
const { resolveEffectiveModeToday } = require('../utils/attendanceStatus')
const { computeLeaveQuota } = require('../utils/leaveQuota')
const { getLocalDateString, getZoneLabel } = require('../utils/timezone')

const formatUserPayload = (user) => ({
  id: user.id,
  branchId: user.branch_id,
  branchCode: user.branch_code,
  branchName: user.branch_name,
  branchAddress: user.branch_address,
  timezone: user.timezone,
  zoneLabel: getZoneLabel(user.timezone),
  fullName: user.full_name,
  name: user.full_name,
  initial: (user.full_name || 'U').trim().charAt(0).toUpperCase(),
  email: user.email,
  role: user.role,
  position: user.position || user.role,
  employmentStatus: user.employment_status || 'PEGAWAI KONTRAK',
  workMode: user.work_mode,
  wfhDays: user.wfhDays || [],
  effectiveModeToday: resolveEffectiveModeToday(user, user.wfhDays || []),
})

const login = async (req, res) => {
  try {
    const { email, password } = req.body || {}
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan kata sandi wajib diisi.' })
    }

    const [rows] = await pool.query(
      `SELECT e.id, e.branch_id, e.full_name, e.email, e.password_hash, e.role,
              e.position, e.employment_status, e.work_mode, e.is_active,
              b.code AS branch_code, b.name AS branch_name,
              b.address AS branch_address, b.timezone
       FROM employees e
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE LOWER(e.email) = LOWER(?)
       LIMIT 1`,
      [String(email).trim()]
    )

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau kata sandi salah.' })
    }

    const user = rows[0]
    if (!user.is_active) {
      return res.status(403).json({
        message: 'Akun Anda telah dinonaktifkan. Hubungi atasan atau administrator.',
      })
    }

    const match = await bcrypt.compare(String(password), user.password_hash)
    if (!match) {
      return res.status(401).json({ message: 'Email atau kata sandi salah.' })
    }

    const [dayRows] = await pool.query(
      'SELECT day_of_week FROM employee_wfh_days WHERE employee_id = ? ORDER BY day_of_week ASC',
      [user.id]
    )
    user.wfhDays = dayRows.map((d) => Number(d.day_of_week))

    const token = jwt.sign(
      { id: user.id, role: user.role, branchId: user.branch_id },
      getJwtSecret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    return res.json({
      token,
      user: formatUserPayload(user),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal login: ${err.message}` })
  }
}

const me = async (req, res) => {
  try {
    const todayLocal = getLocalDateString(new Date(), req.user.timezone)
    const quota = await computeLeaveQuota(
      pool,
      req.user.id,
      todayLocal.slice(0, 4),
      todayLocal.slice(0, 7)
    )
    return res.json({
      user: formatUserPayload(req.user),
      leaveQuota: quota,
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat profil: ${err.message}` })
  }
}

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {}
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Kata sandi lama dan kata sandi baru wajib diisi.',
      })
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({
        message: 'Kata sandi baru minimal 6 karakter.',
      })
    }

    const [rows] = await pool.query(
      'SELECT password_hash FROM employees WHERE id = ? LIMIT 1',
      [req.user.id]
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Akun tidak ditemukan.' })
    }

    const match = await bcrypt.compare(
      String(currentPassword),
      rows[0].password_hash
    )
    if (!match) {
      return res.status(400).json({ message: 'Kata sandi saat ini tidak sesuai.' })
    }

    const nextHash = await bcrypt.hash(String(newPassword), 10)
    await pool.query('UPDATE employees SET password_hash = ? WHERE id = ?', [
      nextHash,
      req.user.id,
    ])

    return res.json({ message: 'Kata sandi berhasil diperbarui.' })
  } catch (err) {
    return res.status(500).json({ message: `Gagal ubah password: ${err.message}` })
  }
}

const listBranches = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, code, name, address, timezone FROM branches WHERE is_active = 1 ORDER BY id ASC'
    )
    return res.json({
      branches: rows.map((b) => ({
        ...b,
        zoneLabel: getZoneLabel(b.timezone),
      })),
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat cabang: ${err.message}` })
  }
}

module.exports = {
  login,
  me,
  changePassword,
  listBranches,
}

