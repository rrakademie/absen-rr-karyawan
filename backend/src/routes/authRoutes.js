const express = require('express')
const rateLimit = require('express-rate-limit')
const authCtrl = require('../controllers/authController')
const { verifyToken } = require('../middleware/auth')

const router = express.Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan login. Coba lagi 15 menit lagi.' },
})

router.post('/login', loginLimiter, authCtrl.login)
router.get('/branches', authCtrl.listBranches)
router.get('/me', verifyToken, authCtrl.me)
router.put('/change-password', verifyToken, authCtrl.changePassword)

module.exports = router

