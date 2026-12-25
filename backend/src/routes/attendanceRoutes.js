const express = require('express')
const attCtrl = require('../controllers/attendanceController')
const { verifyToken, requireRole } = require('../middleware/auth')
const { requireOfficeWifi } = require('../middleware/officeWifi')
const { createUploadMiddleware } = require('../middleware/upload')

const router = express.Router()
const EMPLOYEE_ROLES = [
  'guru',
  'fo',
  'it_dev',
  'media',
  'marketing',
  'international',
  'sarana',
]

router.use(verifyToken)

router.get('/network/status', attCtrl.networkStatus)
router.get('/attendance/today', requireRole(...EMPLOYEE_ROLES), attCtrl.getToday)
router.get('/attendance/history', requireRole(...EMPLOYEE_ROLES), attCtrl.getHistory)
router.put(
  '/attendance/my-work-mode',
  requireRole(...EMPLOYEE_ROLES),
  attCtrl.updateMyWorkMode
)
router.post(
  '/attendance/check-in',
  requireRole(...EMPLOYEE_ROLES),
  requireOfficeWifi,
  attCtrl.checkInWfo
)
router.post(
  '/attendance/check-out',
  requireRole(...EMPLOYEE_ROLES),
  requireOfficeWifi,
  attCtrl.checkOutWfo
)
router.post(
  '/attendance/wfh/start',
  requireRole(...EMPLOYEE_ROLES),
  attCtrl.startRemoteWork
)
router.post(
  '/attendance/wfh/submit',
  requireRole(...EMPLOYEE_ROLES),
  createUploadMiddleware('wfh'),
  attCtrl.submitRemoteReport
)

module.exports = router

