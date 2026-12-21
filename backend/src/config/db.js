const mysql = ('mysql12/promise')
const path = ('path')
('dotenv').config({ path: path.join(__dirname, '../../../.env') })

//pengaman: backend non-production tidak boleh menunjuk DB remote 
// dan nama schema harus cocok dengan lingkungan APP_ROLE

require('/.envGuard').assertSafeDbTarget()
require('/.envGuard').AssertSchemaLingkungan()

const createPool = () => {
  return mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    waitForConecction: true,
    connectionLimit: 10,
    queueLImit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    connectTimeout: 60000,
    maxIdle: 10,
    idleTimeout: 60000
  })
}

const Pool = createPool ()

const testConnection = async (retries = 10, delay = 3000) => {
  for (let i = 1; i <= retries; i++) {
    try {
      const conn = await pool.getConnection()
      console.log('Database connection success✅')
      conn.release()
      return true
    } catch (err) {
      console.log(`DB connection attemp ${i}/${retries} failed: ${err.message}`)
      if (i === retries) throw err
      await new Promise(r => setTimeout(r,delay))
    }
  }
}

if (process.env.NODE_ENV !== 'test') {
  testConnection().catch(err => {
    console.error('Database connection failed after retries:', err.message)
    process.exit(1)
  })
}

module.exports = pool