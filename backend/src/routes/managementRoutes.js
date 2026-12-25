const express = require('express')
const mgmtCtrl = require('../controllers/managementController')
const { verifyToken, requireManagementScope } = require('../middleware/auth')

const router = express.Router()

const blockFinanceEmployeeManage = (req, res, next) => {
  if (req.user.role === 'finance') {
    return res.status(403).json({
      message: 'Portal Finance tidak mengelola akun karyawan.',
    })
  }
  return next()
}

router.use(verifyToken, requireManagementScope)

router.get('/dashboard', mgmtCtrl.getDashboard)
router.patch('/attendance/:id/checkout', mgmtCtrl.manualCheckout)
router.get('/leaves', mgmtCtrl.getLeaves)
router.patch('/leaves/:id/review', mgmtCtrl.reviewLeave)
router.get('/employees', blockFinanceEmployeeManage, mgmtCtrl.getEmployees)
router.patch(
  '/employees/:id/work-mode',
  blockFinanceEmployeeManage,
  mgmtCtrl.updateEmployeeWorkMode
)
router.patch(
  '/employees/:id/status',
  blockFinanceEmployeeManage,
  mgmtCtrl.toggleEmployeeStatus
)
router.post(
  '/employees/:id/reset-password',
  blockFinanceEmployeeManage,
  mgmtCtrl.resetEmployeePassword
)
router.get('/reports', mgmtCtrl.getReports)
router.get('/reports/export/excel', mgmtCtrl.exportReportsExcel)

module.exports = router

