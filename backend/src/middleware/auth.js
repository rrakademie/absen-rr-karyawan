const jwt = require('jsonwebtoken')
const pool = require('../config/db')
const { getJwtSecret } = require('../config/envGuard')
const { isManagementRole, resolveScopedRoles } = require('../utils/roles')

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization || ''
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  if (req.query && typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim()
  }
  return null
}

const verifyToken = async (req, res, next) => {
  try {
    const token = extractBearerToken(req)
    if (!token) {
      return res.status(401).json({ message: 'Sesi login tidak ditemukan.' })
    }

    const decoded = jwt.verify(token, getJwtSecret())
    const [rows] = await pool.query(
      `SELECT e.id, e.branch_id, e.full_name, e.email, e.role, e.position,
              e.employment_status, e.work_mode, e.is_active,
              b.code AS branch_code, b.name AS branch_name,
              b.address AS branch_address, b.timezone
       FROM employees e
       INNER JOIN branches b ON b.id = e.branch_id
       WHERE e.id = ?
       LIMIT 1`,
      [decoded.id]
    )

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Akun tidak ditemukan.' })
    }

    const user = rows[0]
    if (!user.is_active) {
      return res.status(403).json({
        message: 'Akun Anda telah dinonaktifkan oleh atasan. Hubungi administrator.',
      })
    }

    const [dayRows] = await pool.query(
      'SELECT day_of_week FROM employee_wfh_days WHERE employee_id = ? ORDER BY day_of_week ASC',
      [user.id]
    )

    req.user = {
      ...user,
      wfhDays: dayRows.map((d) => Number(d.day_of_week)),
    }
    return next()
  } catch (err) {
    return res.status(401).json({
      message:
        err.name === 'TokenExpiredError'
          ? 'Sesi login berakhir, silakan login ulang.'
          : 'Token autentikasi tidak valid.',
    })
  }
}

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Akses ditolak. Fitur ini khusus untuk role: ${allowedRoles.join(', ')}.`,
    })
  }
  return next()
}

const requireManagementScope = (req, res, next) => {
  if (!req.user || !isManagementRole(req.user.role)) {
    return res.status(403).json({
      message: 'Akses ditolak. Khusus portal pemantau / atasan.',
    })
  }
  req.scopeRoles = resolveScopedRoles(req.user.role)
  return next()
}

module.exports = {
  verifyToken,
  requireRole,
  requireManagementScope,
}

