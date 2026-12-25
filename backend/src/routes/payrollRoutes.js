const express = require('express')
const payrollCtrl = require('../controllers/payrollController')
const { verifyToken, requireRole } = require('../middleware/auth')
const { createUploadMiddleware } = require('../middleware/upload')

const router = express.Router()

router.use(verifyToken)

// Sisi penerima slip & bonus (karyawan, mstr-*, gen-man)
router.get('/payroll/my-payslips', payrollCtrl.getMyPayslips)
router.get('/payroll/bonuses', payrollCtrl.getBonuses)
router.post('/payroll/bonuses', payrollCtrl.createBonusClaim)
router.patch(
  '/payroll/bonuses/:id/head-submit',
  requireRole('mstr-guru', 'mstr-aff-fo', 'mstr-inter', 'mstr-sarana', 'gen-man', 'direktur'),
  payrollCtrl.headSubmitBonus
)

// Sisi eksklusif Finance
router.get('/finance/payroll', requireRole('finance'), payrollCtrl.financeListPayrollData)
router.post(
  '/finance/payslips',
  requireRole('finance'),
  createUploadMiddleware('payslips', 1),
  payrollCtrl.financeCreatePayslip
)
router.post('/finance/bonuses', requireRole('finance'), payrollCtrl.createBonusClaim)
router.put('/finance/bonuses/:id', requireRole('finance'), payrollCtrl.financeUpdateBonusItems)
router.patch('/finance/bonuses/:id/approve', requireRole('finance'), payrollCtrl.financeApproveBonus)
router.patch('/finance/bonuses/:id/reject', requireRole('finance'), payrollCtrl.financeRejectBonus)
router.delete('/finance/bonuses/:id', requireRole('finance'), payrollCtrl.financeDeleteBonus)

module.exports = router

