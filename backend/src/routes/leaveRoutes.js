const express = require('express')
const leaveCtrl = require('../controllers/leaveController')
const { verifyToken, requireRole } = require('../middleware/auth')
const { createUploadMiddleware } = require('../middleware/upload')

const router = express.Router()

router.use(
  verifyToken,
  requireRole('guru', 'fo', 'it_dev', 'media', 'marketing', 'international', 'sarana')
)

router.get('/quota', leaveCtrl.getQuota)
router.get('/my', leaveCtrl.getMyLeaves)
router.post('/', createUploadMiddleware('leaves'), leaveCtrl.createLeave)

module.exports = router

