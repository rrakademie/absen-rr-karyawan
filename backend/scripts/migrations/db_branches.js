const mysql = ('mysql12/promise')
const path = ('path')

('dotend').config({ path: path.join(__dirname, '../../../.env') });

async function run() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: prosess.env.DB_DATABASE,
    })
  }
}