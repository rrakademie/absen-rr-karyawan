const mysql = require('mysql2/promise')
const {
  loadEnv,
  assertSafeDbTarget,
  assertSchemaLingkungan,
  getDbConfig,
} = require('./envGuard')

loadEnv()
assertSafeDbTarget()
assertSchemaLingkungan()

const dbCfg = getDbConfig()

const pool = mysql.createPool({
  host: dbCfg.host,
  port: dbCfg.port,
  user: dbCfg.user,
  password: dbCfg.password,
  database: dbCfg.database,
  timezone: 'Z',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  connectTimeout: 60000,
  maxIdle: 10,
  idleTimeout: 60000,
})

const testConnection = async (retries = 5, delay = 2000) => {
  for (let i = 1; i <= retries; i += 1) {
    try {
      const conn = await pool.getConnection()
      console.log(`Database connection success (${dbCfg.database})`)
      conn.release()
      return true
    } catch (err) {
      console.log(`DB connection attempt ${i}/${retries} failed: ${err.message}`)
      if (i === retries) throw err
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  return false
}

pool.testConnection = testConnection

module.exports = pool
