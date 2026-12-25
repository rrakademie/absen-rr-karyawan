const express = require('express')
const itWifiCtrl = require('../controllers/itWifiController')
const { verifyToken, requireRole } = require('../middleware/auth')

const router = express.Router()

router.use(verifyToken, requireRole('it_dev'))

router.get('/branches', itWifiCtrl.listBranchNetworks)
router.get('/my-ip', itWifiCtrl.getCurrentIp)
router.post('/branches/:id/networks', itWifiCtrl.addBranchNetwork)
router.delete('/networks/:networkId', itWifiCtrl.deleteBranchNetwork)

module.exports = router

