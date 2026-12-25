const mysql = require('mysql2/promise')
const { loadEnv, assertSafeDbTarget, getDbConfig } = require('../../src/config/envGuard')

loadEnv()
assertSafeDbTarget()

const dbCfg = getDbConfig()

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS branches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    address VARCHAR(255) NOT NULL DEFAULT 'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
    timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Jakarta',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS office_networks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    label VARCHAR(100) NOT NULL,
    ip_address VARCHAR(64) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    updated_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_network_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(40) NOT NULL DEFAULT 'guru',
    position VARCHAR(80) NULL,
    employment_status VARCHAR(60) NOT NULL DEFAULT 'PEGAWAI KONTRAK',
    work_mode ENUM('WFO', 'WFH', 'HYBRID', 'WFA') NOT NULL DEFAULT 'WFO',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_employee_branch FOREIGN KEY (branch_id) REFERENCES branches(id)
  )`,

  `CREATE TABLE IF NOT EXISTS employee_wfh_days (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    day_of_week TINYINT NOT NULL COMMENT '1=Senin..7=Minggu',
    UNIQUE KEY uq_emp_day (employee_id, day_of_week),
    CONSTRAINT fk_wfh_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS attendances (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    branch_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    work_type ENUM('WFO', 'WFH', 'WFA') NOT NULL,
    check_in_at DATETIME NULL,
    check_out_at DATETIME NULL,
    check_in_ip VARCHAR(64) NULL,
    check_out_ip VARCHAR(64) NULL,
    wfh_report TEXT NULL,
    wfh_approval_status ENUM('not_applicable', 'pending', 'approved', 'rejected') NOT NULL DEFAULT 'not_applicable',
    wfh_reviewed_by INT NULL,
    wfh_reviewed_at DATETIME NULL,
    wfh_review_note TEXT NULL,
    timezone_snapshot VARCHAR(50) NOT NULL,
    manual_checkout_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_attendance_emp_date (employee_id, attendance_date),
    CONSTRAINT fk_att_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
    CONSTRAINT fk_att_branch FOREIGN KEY (branch_id) REFERENCES branches(id)
  )`,

  `CREATE TABLE IF NOT EXISTS attendance_attachments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attendance_id INT NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_att_file FOREIGN KEY (attendance_id) REFERENCES attendances(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS leave_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_type ENUM('sakit', 'izin', 'cuti') NOT NULL,
    reason TEXT NULL,
    status ENUM('recorded', 'pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,
    review_note TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_leave_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
  )`,

  `CREATE TABLE IF NOT EXISTS leave_request_dates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    leave_request_id INT NOT NULL,
    leave_date DATE NOT NULL,
    UNIQUE KEY uq_req_date (leave_request_id, leave_date),
    CONSTRAINT fk_leave_date_req FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS leave_attachments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    leave_request_id INT NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_leave_file FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS employee_bonuses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_id INT NOT NULL,
    period_month CHAR(7) NOT NULL,
    note TEXT NULL,
    head_note TEXT NULL,
    finance_note TEXT NULL,
    submitted_by INT NOT NULL,
    submitted_by_role VARCHAR(40) NOT NULL,
    status ENUM('pending_head', 'pending_finance', 'approved', 'rejected') NOT NULL DEFAULT 'pending_head',
    priced_by_head INT NULL,
    updated_by_finance INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_bonus_recipient FOREIGN KEY (recipient_id) REFERENCES employees(id),
    CONSTRAINT fk_bonus_submitter FOREIGN KEY (submitted_by) REFERENCES employees(id)
  )`,

  `CREATE TABLE IF NOT EXISTS employee_bonus_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bonus_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    amount DECIMAL(14, 2) NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bonus_item_parent FOREIGN KEY (bonus_id) REFERENCES employee_bonuses(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS payslips (
    id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_id INT NOT NULL,
    period_month CHAR(7) NOT NULL,
    slip_date_label VARCHAR(50) NOT NULL,
    job_title VARCHAR(100) NOT NULL,
    employment_status VARCHAR(60) NOT NULL DEFAULT 'PEGAWAI KONTRAK',
    branch_address VARCHAR(255) NOT NULL DEFAULT 'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
    base_salary DECIMAL(14, 2) NOT NULL DEFAULT 0,
    housing_transport_allowance DECIMAL(14, 2) NOT NULL DEFAULT 0,
    bpjs_allowance DECIMAL(14, 2) NOT NULL DEFAULT 0,
    bonus_amount DECIMAL(14, 2) NULL DEFAULT NULL,
    deduction_izin DECIMAL(14, 2) NOT NULL DEFAULT 0,
    finance_signer_name VARCHAR(100) NOT NULL DEFAULT 'Irene Ardianti',
    note TEXT NULL,
    attachment_path VARCHAR(255) NULL,
    attachment_name VARCHAR(255) NULL,
    status ENUM('draft', 'sent') NOT NULL DEFAULT 'sent',
    created_by INT NOT NULL,
    sent_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_payslip_emp_period (recipient_id, period_month),
    CONSTRAINT fk_payslip_recipient FOREIGN KEY (recipient_id) REFERENCES employees(id),
    CONSTRAINT fk_payslip_creator FOREIGN KEY (created_by) REFERENCES employees(id)
  )`,
]

async function runMigrations() {
  const conn = await mysql.createConnection({
    host: dbCfg.host,
    port: dbCfg.port,
    user: dbCfg.user,
    password: dbCfg.password,
    multipleStatements: false,
  })

  try {
    const safeDb = dbCfg.database.replace(/`/g, '')
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${safeDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    )
    await conn.changeUser({ database: dbCfg.database })

    for (const sql of SCHEMA_STATEMENTS) {
      await conn.query(sql)
    }
    console.log(`Migrations complete on database "${dbCfg.database}" (${SCHEMA_STATEMENTS.length} tables ensured).`)
  } finally {
    await conn.end()
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err.message)
      process.exit(1)
    })
}

module.exports = { runMigrations }
