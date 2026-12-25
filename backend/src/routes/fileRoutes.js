const express = require('express')
const fileCtrl = require('../controllers/fileController')
const { verifyToken } = require('../middleware/auth')

const router = express.Router()

router.use(verifyToken)

router.get('/attendance/:attachmentId', fileCtrl.downloadAttendanceFile)
router.get('/leave/:attachmentId', fileCtrl.downloadLeaveFile)
router.get('/payslip/:payslipId', fileCtrl.downloadPayslipFile)

module.exports = router

