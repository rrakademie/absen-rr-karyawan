const pool = require('../config/db')

const normalizeIp = (rawIp = '') => {
  let ip = String(rawIp || '').trim()
  if (ip.includes(',')) ip = ip.split(',')[0].trim()
  if (ip.startsWith('::ffff:')) ip = ip.slice(7)
  return ip
}

const matchesIpPattern = (clientIp, registeredIp) => {
  const client = normalizeIp(clientIp)
  const target = normalizeIp(registeredIp)
  if (!client || !target) return false
  if (client === target) return true
  if (
    (client === '127.0.0.1' || client === '::1') &&
    (target === '127.0.0.1' || target === '::1')
  ) {
    return true
  }
  if (target.endsWith('.*')) {
    const prefix = target.slice(0, -1)
    return client.startsWith(prefix)
  }
  return false
}

const checkBranchOfficeWifi = async (branchId, clientIp) => {
  const [rows] = await pool.query(
    'SELECT ip_address FROM office_networks WHERE branch_id = ? AND is_active = 1',
    [branchId]
  )
  return rows.some((row) => matchesIpPattern(clientIp, row.ip_address))
}

const requireOfficeWifi = async (req, res, next) => {
  try {
    const clientIp = normalizeIp(req.ip || req.socket?.remoteAddress)
    const ok = await checkBranchOfficeWifi(req.user.branch_id, clientIp)
    if (!ok) {
      return res.status(403).json({
        code: 'OUTSIDE_OFFICE_WIFI',
        message:
          'Anda belum terhubung ke jaringan WiFi kantor cabang. Silakan konek ke WiFi kantor dan nonaktifkan VPN sebelum absen WFO.',
      })
    }
    req.clientIp = clientIp
    return next()
  } catch (err) {
    return res.status(500).json({ message: `Gagal memvalidasi WiFi: ${err.message}` })
  }
}

module.exports = {
  normalizeIp,
  matchesIpPattern,
  checkBranchOfficeWifi,
  requireOfficeWifi,
}

