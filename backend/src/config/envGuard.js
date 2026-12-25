const fs = require('fs')
const path = require('path')
const dotenv = require('dotenv')

const loadEnv = () => {
  const backendEnv = path.join(__dirname, '../../.env')
  const rootEnv = path.join(__dirname, '../../../.env')
  if (fs.existsSync(backendEnv)) {
    dotenv.config({ path: backendEnv })
  }
  if (fs.existsSync(rootEnv)) {
    dotenv.config({ path: rootEnv })
  }
}

const isProdEnv = (env = process.env) => env.NODE_ENV === 'production'
const isTestEnv = (env = process.env) => env.NODE_ENV === 'test'

const isRemoteDbHost = (host) => {
  if (!host || typeof host !== 'string') return false
  const h = host.trim().toLowerCase()
  if (
    ['localhost', '127.0.0.1', '::1', 'mysql', 'host.docker.internal'].includes(h)
  ) {
    return false
  }
  if (/^(10|192\.168)\./.test(h)) return false
  const m172 = h.match(/^172\.(\d+)\./)
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return false
  return true
}

const assertSafeDbTarget = (env = process.env) => {
  if (isProdEnv(env) || isTestEnv(env)) return
  const host = env.DB_HOST || ''
  if (isRemoteDbHost(host) && env.ALLOW_REMOTE_DB !== 'true') {
    throw new Error(
      `[SAFETY] Menolak start: DB_HOST=${host} adalah database REMOTE sedangkan NODE_ENV bukan production. ` +
        'Testing local dilarang menulis ke DB REMOTE. Set ALLOW_REMOTE_DB=true bila disengaja.'
    )
  }
}

const NAMA_SCHEMA_UJI = /(^|[-_])test([-_]|$)/i
const assertSchemaLingkungan = (env = process.env) => {
  const role = String(env.APP_ROLE || '').trim().toLowerCase()
  const schema = String(env.DB_DATABASE || env.DB_NAME || '').trim()
  if (!role || !schema) return
  const uji = NAMA_SCHEMA_UJI.test(schema)
  if (role === 'staging' && !uji) {
    throw new Error(
      `[SAFETY] APP_ROLE=staging tapi DB_DATABASE=${schema} bukan schema uji.`
    )
  }
  if (role !== 'staging' && uji) {
    throw new Error(
      `[SAFETY] APP_ROLE=${role} menunjuk schema uji ${schema}. Berhenti.`
    )
  }
}

const getDbConfig = (env = process.env) => ({
  host: env.DB_HOST || 'localhost',
  port: Number(env.DB_PORT || 3306),
  user: env.DB_USERNAME || env.DB_USER || 'root',
  password: env.DB_PASSWORD ?? '',
  database: env.DB_DATABASE || env.DB_NAME || 'rra-karyawan-absen',
})

const getJwtSecret = (env = process.env) => {
  const secret = env.JWT_SECRET || env.JWT_secret
  if (secret && String(secret).trim().length >= 8) return String(secret).trim()
  if (isProdEnv(env)) {
    throw new Error('[SECURITY] JWT_SECRET wajib diset di environment production.')
  }
  return 'rra-dev-fallback-secret-change-in-prod'
}

module.exports = {
  loadEnv,
  isProdEnv,
  isTestEnv,
  isRemoteDbHost,
  assertSafeDbTarget,
  assertSchemaLingkungan,
  getDbConfig,
  getJwtSecret,
}
