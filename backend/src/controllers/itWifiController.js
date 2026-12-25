const pool = require('../config/db')
const { normalizeIp } = require('../middleware/officeWifi')

const listBranchNetworks = async (_req, res) => {
  try {
    const [branches] = await pool.query(
      'SELECT id AS branchId, code, name, timezone FROM branches WHERE is_active = 1 ORDER BY id ASC'
    )
    const [networks] = await pool.query(
      'SELECT id, branch_id, label, ip_address, is_active FROM office_networks ORDER BY id ASC'
    )

    const result = branches.map((b) => ({
      ...b,
      networks: networks
        .filter((n) => n.branch_id === b.branchId)
        .map((n) => ({
          id: n.id,
          label: n.label,
          ipAddress: n.ip_address,
          isActive: Boolean(n.is_active),
        })),
    }))

    return res.json({ branches: result })
  } catch (err) {
    return res.status(500).json({ message: `Gagal memuat jaringan: ${err.message}` })
  }
}

const getCurrentIp = (req, res) => {
  const detectedIp = normalizeIp(req.ip || req.socket?.remoteAddress)
  return res.json({ detectedIp })
}

const addBranchNetwork = async (req, res) => {
  try {
    const branchId = Number(req.params.id)
    const { label, ipAddress } = req.body || {}

    if (!branchId || !label || !ipAddress) {
      return res.status(400).json({
        message: 'Cabang, label jaringan, dan IP address wajib diisi.',
      })
    }

    const cleanIp = normalizeIp(ipAddress)
    const [result] = await pool.query(
      `INSERT INTO office_networks (branch_id, label, ip_address, is_active, updated_by)
       VALUES (?, ?, ?, 1, ?)`,
      [branchId, String(label).trim(), cleanIp, req.user.id]
    )

    return res.status(201).json({
      network: {
        id: result.insertId,
        label: String(label).trim(),
        ipAddress: cleanIp,
        isActive: true,
      },
    })
  } catch (err) {
    return res.status(500).json({ message: `Gagal menambah IP WiFi: ${err.message}` })
  }
}

const deleteBranchNetwork = async (req, res) => {
  try {
    const networkId = Number(req.params.networkId)
    await pool.query('DELETE FROM office_networks WHERE id = ?', [networkId])
    return res.json({ message: 'IP WiFi cabang berhasil dihapus.' })
  } catch (err) {
    return res.status(500).json({ message: `Gagal menghapus IP WiFi: ${err.message}` })
  }
}

module.exports = {
  listBranchNetworks,
  getCurrentIp,
  addBranchNetwork,
  deleteBranchNetwork,
}

