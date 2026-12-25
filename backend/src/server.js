const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const multer = require('multer')
const { loadEnv } = require('./config/envGuard')
const pool = require('./config/db')
require('./config/storage')

const authRoutes = require('./routes/authRoutes')
const attendanceRoutes = require('./routes/attendanceRoutes')
const leaveRoutes = require('./routes/leaveRoutes')
const itRoutes = require('./routes/itRoutes')
const managementRoutes = require('./routes/managementRoutes')
const payrollRoutes = require('./routes/payrollRoutes')
const fileRoutes = require('./routes/fileRoutes')

loadEnv()

const app = express()
const PORT = Number(process.env.PORT || 5000)

app.set('trust proxy', process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : 1)

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return cb(null, true)
      }
      return cb(new Error('Origin tidak diizinkan oleh CORS.'))
    },
    credentials: true,
  })
)
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true, limit: '2mb' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'absensi-rra-backend' })
})

app.use('/api/auth', authRoutes)
app.use('/api', attendanceRoutes)
app.use('/api/leaves', leaveRoutes)
app.use('/api/it', itRoutes)
app.use('/api/management', managementRoutes)
app.use('/api', payrollRoutes)
app.use('/api/files', fileRoutes)

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran file melebihi batas maksimal 3 MB.'
        : `Upload error: ${err.message}`
    return res.status(400).json({ message: msg })
  }
  if (err) {
    return res.status(400).json({ message: err.message || 'Terjadi kesalahan server.' })
  }
  return res.status(404).json({ message: 'Endpoint tidak ditemukan.' })
})

async function startServer() {
  try {
    await pool.testConnection()
    app.listen(PORT, () => {
      console.log(`RRA Absensi Backend berjalan di http://localhost:${PORT}`)
    })
  } catch (err) {
    console.error('Gagal menjalankan server:', err.message)
    process.exit(1)
  }
}

if (require.main === module) {
  startServer()
}

module.exports = { app, startServer }

