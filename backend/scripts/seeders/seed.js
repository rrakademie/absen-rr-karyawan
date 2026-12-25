const bcrypt = require('bcryptjs')
const pool = require('../../src/config/db')
const { runMigrations } = require('../migrations/db_branches')

const BRANCHES = [
  {
    code: 'BDG',
    name: 'Bandung',
    address: 'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
    timezone: 'Asia/Jakarta',
  },
  {
    code: 'BDL',
    name: 'Bandar Lampung',
    address: 'Cabang Bandar Lampung',
    timezone: 'Asia/Jakarta',
  },
  {
    code: 'KRW',
    name: 'Karawang',
    address: 'Cabang Karawang',
    timezone: 'Asia/Jakarta',
  },
  {
    code: 'YOG',
    name: 'Yogyakarta',
    address: 'Cabang Yogyakarta',
    timezone: 'Asia/Jakarta',
  },
  {
    code: 'DPS',
    name: 'Bali',
    address: 'Cabang Denpasar, Bali',
    timezone: 'Asia/Makassar',
  },
]

const EMPLOYEES_SEED = [
  // Karyawan (7 role + beberapa sampel lintas cabang agar >10 data untuk pagination)
  {
    branchCode: 'BDG',
    fullName: 'Nadia Putri, S.Pd',
    email: 'guru@rra.co.id',
    role: 'guru',
    position: 'Pengajar Bahasa Jerman B1',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'DPS',
    fullName: 'Made Aditya, S.Pd',
    email: 'made.guru@rra.co.id',
    role: 'guru',
    position: 'Pengajar A2 Bali',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDL',
    fullName: 'Siti Aisyah, S.S',
    email: 'siti.guru@rra.co.id',
    role: 'guru',
    position: 'Pengajar Persiapan',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'Clara Salsabila',
    email: 'fo@rra.co.id',
    role: 'fo',
    position: 'Front Office Pusat',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'DPS',
    fullName: 'Kadek Lestari',
    email: 'kadek.fo@rra.co.id',
    role: 'fo',
    position: 'Front Office Bali',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'Azizan Artiandi',
    email: 'it_dev@rra.co.id',
    role: 'it_dev',
    position: 'Software Engineer & Network Admin',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'HYBRID',
    wfhDays: [2, 4],
  },
  {
    branchCode: 'YOG',
    fullName: 'Dimas Prakoso',
    email: 'media@rra.co.id',
    role: 'media',
    position: 'Social Media & Content',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFH',
    wfhDays: [],
  },
  {
    branchCode: 'KRW',
    fullName: 'Rendi Saputra',
    email: 'rendi.media@rra.co.id',
    role: 'media',
    position: 'Video Editor Karawang',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'HYBRID',
    wfhDays: [3, 5],
  },
  {
    branchCode: 'BDG',
    fullName: 'Raka Pratama',
    email: 'marketing@rra.co.id',
    role: 'marketing',
    position: 'Field Marketing & Partnership',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFA',
    wfhDays: [],
  },
  {
    branchCode: 'DPS',
    fullName: 'Bella Aurelia',
    email: 'international@rra.co.id',
    role: 'international',
    position: 'International Program Officer',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'YOG',
    fullName: 'Hendra Wijaya',
    email: 'sarana@rra.co.id',
    role: 'sarana',
    position: 'Sarana & Prasarana Cabang',
    employmentStatus: 'PEGAWAI KONTRAK',
    workMode: 'WFO',
    wfhDays: [],
  },
  // 7 Role Pemantau / Atasan / Pimpinan
  {
    branchCode: 'BDG',
    fullName: 'Koordinator Pengajar',
    email: 'mstr-guru@rra.co.id',
    role: 'mstr-guru',
    position: 'Master Guru',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'Koordinator Operasional',
    email: 'mstr-aff-fo@rra.co.id',
    role: 'mstr-aff-fo',
    position: 'Master Aff-FO',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'Kepala Divisi International',
    email: 'mstr-inter@rra.co.id',
    role: 'mstr-inter',
    position: 'Master International',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'Kepala Divisi Sarana',
    email: 'mstr-sarana@rra.co.id',
    role: 'mstr-sarana',
    position: 'Master Sarana',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'Irene Ardianti',
    email: 'finance@rra.co.id',
    role: 'finance',
    position: 'Finance Pusat',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'General Manager',
    email: 'gen-man@rra.co.id',
    role: 'gen-man',
    position: 'General Manager',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'WFO',
    wfhDays: [],
  },
  {
    branchCode: 'BDG',
    fullName: 'Direktur Utama',
    email: 'direktur@rra.co.id',
    role: 'direktur',
    position: 'Direktur Utama',
    employmentStatus: 'PEGAWAI TETAP',
    workMode: 'WFO',
    wfhDays: [],
  },
]

async function seed() {
  await runMigrations()
  const conn = await pool.getConnection()

  try {
    await conn.beginTransaction()

    const branchMap = {}
    for (const b of BRANCHES) {
      await conn.query(
        `INSERT INTO branches (code, name, address, timezone)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), address = VALUES(address), timezone = VALUES(timezone)`,
        [b.code, b.name, b.address, b.timezone]
      )
      const [rows] = await conn.query('SELECT id FROM branches WHERE code = ?', [b.code])
      branchMap[b.code] = rows[0].id
    }

    // Seed WiFi networks (termasuk IP localhost ::1 & 127.0.0.1 untuk pengujian lokal)
    const [existingNets] = await conn.query('SELECT COUNT(*) AS cnt FROM office_networks')
    if (existingNets[0].cnt === 0) {
      const seedNets = [
        [branchMap.BDG, 'WiFi Kantor Pusat BDG (Localhost IPv4)', '127.0.0.1'],
        [branchMap.BDG, 'WiFi Kantor Pusat BDG (Localhost IPv6)', '::1'],
        [branchMap.BDL, 'WiFi Cabang Lampung', '114.122.19.77'],
        [branchMap.KRW, 'WiFi Cabang Karawang', '125.164.30.18'],
        [branchMap.YOG, 'WiFi Cabang Jogja', '118.97.44.52'],
        [branchMap.DPS, 'WiFi Cabang Denpasar (Localhost)', '127.0.0.1'],
      ]
      for (const [branchId, label, ip] of seedNets) {
        await conn.query(
          'INSERT INTO office_networks (branch_id, label, ip_address, is_active) VALUES (?, ?, ?, 1)',
          [branchId, label, ip]
        )
      }
    }

    const passwordHash = await bcrypt.hash('password123', 10)
    const empByEmail = {}

    for (const emp of EMPLOYEES_SEED) {
      const branchId = branchMap[emp.branchCode]
      await conn.query(
        `INSERT INTO employees (branch_id, full_name, email, password_hash, role, position, employment_status, work_mode, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           full_name = VALUES(full_name),
           role = VALUES(role),
           position = VALUES(position),
           employment_status = VALUES(employment_status)`,
        [
          branchId,
          emp.fullName,
          emp.email,
          passwordHash,
          emp.role,
          emp.position,
          emp.employmentStatus,
          emp.workMode,
        ]
      )
      const [rows] = await conn.query('SELECT id FROM employees WHERE email = ?', [emp.email])
      const empId = rows[0].id
      empByEmail[emp.email] = empId

      if (emp.workMode === 'HYBRID' && emp.wfhDays.length > 0) {
        const [dayCnt] = await conn.query(
          'SELECT COUNT(*) AS cnt FROM employee_wfh_days WHERE employee_id = ?',
          [empId]
        )
        if (dayCnt[0].cnt === 0) {
          for (const d of emp.wfhDays) {
            await conn.query(
              'INSERT IGNORE INTO employee_wfh_days (employee_id, day_of_week) VALUES (?, ?)',
              [empId, d]
            )
          }
        }
      }
    }

    // Seed sample payslips (bonus_amount NULL, terpisah dari klaim bonus)
    const [slipCnt] = await conn.query('SELECT COUNT(*) AS cnt FROM payslips')
    if (slipCnt[0].cnt === 0) {
      const financeId = empByEmail['finance@rra.co.id']
      const sampleSlips = [
        [
          empByEmail['guru@rra.co.id'],
          '2026-11',
          '25 NOVEMBER 2026',
          'GURU',
          'PEGAWAI KONTRAK',
          'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
          4500000,
          650000,
          350000,
          null,
          0,
          'Irene Ardianti',
          'Slip gaji November 2026 (terpisah dari klaim bonus)',
          '2026-11-25 10:00:00',
        ],
        [
          empByEmail['mstr-guru@rra.co.id'],
          '2026-11',
          '25 NOVEMBER 2026',
          'MASTER GURU',
          'PEGAWAI TETAP',
          'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
          7000000,
          1000000,
          500000,
          null,
          0,
          'Irene Ardianti',
          'Slip gaji Koordinator Pengajar November 2026',
          '2026-11-25 10:00:00',
        ],
        [
          empByEmail['gen-man@rra.co.id'],
          '2026-11',
          '25 NOVEMBER 2026',
          'GENERAL MANAGER',
          'PEGAWAI TETAP',
          'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
          11500000,
          1750000,
          750000,
          null,
          0,
          'Irene Ardianti',
          'Slip gaji General Manager November 2026',
          '2026-11-25 10:00:00',
        ],
      ]

      for (const s of sampleSlips) {
        await conn.query(
          `INSERT IGNORE INTO payslips (
             recipient_id, period_month, slip_date_label, job_title, employment_status,
             branch_address, base_salary, housing_transport_allowance, bpjs_allowance,
             bonus_amount, deduction_izin, finance_signer_name, note, status, created_by, sent_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sent', ?, ?)`,
          [...s.slice(0, 13), financeId, s[13]]
        )
      }
    }

    // Seed sample 3-stage bonus claims
    const [bonusCnt] = await conn.query('SELECT COUNT(*) AS cnt FROM employee_bonuses')
    if (bonusCnt[0].cnt === 0) {
      const [b1] = await conn.query(
        `INSERT INTO employee_bonuses (recipient_id, period_month, note, submitted_by, submitted_by_role, status)
         VALUES (?, '2026-12', 'Pengajuan 2 item kelas tambahan bulan Desember', ?, 'guru', 'pending_head')`,
        [empByEmail['guru@rra.co.id'], empByEmail['guru@rra.co.id']]
      )
      await conn.query(
        `INSERT INTO employee_bonus_items (bonus_id, title, amount) VALUES
         (?, 'Kelas Persiapan Intensif B1 (Sore)', NULL),
         (?, 'Pendampingan Simulasi Ujian Goethe', NULL)`,
        [b1.insertId, b1.insertId]
      )

      const [b2] = await conn.query(
        `INSERT INTO employee_bonuses (recipient_id, period_month, note, head_note, submitted_by, submitted_by_role, status, priced_by_head)
         VALUES (?, '2026-12', 'Klaim penyelesaian modul absensi', 'Target rilis tercapai tepat waktu', ?, 'it_dev', 'pending_finance', ?)`,
        [empByEmail['it_dev@rra.co.id'], empByEmail['it_dev@rra.co.id'], empByEmail['mstr-aff-fo@rra.co.id']]
      )
      await conn.query(
        `INSERT INTO employee_bonus_items (bonus_id, title, amount) VALUES
         (?, 'Deployment Sistem Absensi & Payroll RRA', 750000),
         (?, 'Integrasi Multi-Timezone Cabang Bali', 250000)`,
        [b2.insertId, b2.insertId]
      )

      const [b3] = await conn.query(
        `INSERT INTO employee_bonuses (recipient_id, period_month, note, head_note, finance_note, submitted_by, submitted_by_role, status, priced_by_head, updated_by_finance)
         VALUES (?, '2026-11', 'Bonus periode November', 'Disetujui koordinator pengajar', 'Sudah ditransfer & dikembalikan ke karyawan', ?, 'guru', 'approved', ?, ?)`,
        [
          empByEmail['guru@rra.co.id'],
          empByEmail['guru@rra.co.id'],
          empByEmail['mstr-guru@rra.co.id'],
          empByEmail['finance@rra.co.id'],
        ]
      )
      await conn.query(
        `INSERT INTO employee_bonus_items (bonus_id, title, amount) VALUES (?, 'Bonus Kelulusan Batch A2 November', 350000)`,
        [b3.insertId]
      )
    }

    // Seed sample attendances & leaves
    const [attCnt] = await conn.query('SELECT COUNT(*) AS cnt FROM attendances')
    if (attCnt[0].cnt === 0) {
      await conn.query(
        `INSERT INTO attendances (employee_id, branch_id, attendance_date, work_type, check_in_at, check_out_at, wfh_approval_status, timezone_snapshot)
         VALUES
         (?, ?, '2026-12-21', 'WFO', '2026-12-21 01:06:00', NULL, 'not_applicable', 'Asia/Jakarta'),
         (?, ?, '2026-12-19', 'WFO', '2026-12-19 01:02:00', NULL, 'not_applicable', 'Asia/Jakarta'),
         (?, ?, '2026-12-21', 'WFO', '2026-12-21 00:15:00', '2026-12-21 08:30:00', 'not_applicable', 'Asia/Makassar'),
         (?, ?, '2026-12-21', 'WFH', '2026-12-21 01:30:00', '2026-12-21 10:12:00', 'approved', 'Asia/Jakarta'),
         (?, ?, '2026-12-21', 'WFA', '2026-12-21 02:05:00', '2026-12-21 10:20:00', 'approved', 'Asia/Jakarta')`,
        [
          empByEmail['guru@rra.co.id'],
          branchMap.BDG,
          empByEmail['guru@rra.co.id'],
          branchMap.BDG,
          empByEmail['made.guru@rra.co.id'],
          branchMap.DPS,
          empByEmail['it_dev@rra.co.id'],
          branchMap.BDG,
          empByEmail['marketing@rra.co.id'],
          branchMap.BDG,
        ]
      )
    }

    const [leaveCnt] = await conn.query('SELECT COUNT(*) AS cnt FROM leave_requests')
    if (leaveCnt[0].cnt === 0) {
      const [lr1] = await conn.query(
        `INSERT INTO leave_requests (employee_id, leave_type, reason, status)
         VALUES (?, 'cuti', '<p>Mengikuti upacara adat keluarga di Gianyar (tanggal loncat).</p>', 'pending')`,
        [empByEmail['made.guru@rra.co.id']]
      )
      await conn.query(
        `INSERT INTO leave_request_dates (leave_request_id, leave_date) VALUES (?, '2026-12-26'), (?, '2026-12-29')`,
        [lr1.insertId, lr1.insertId]
      )

      const [lr2] = await conn.query(
        `INSERT INTO leave_requests (employee_id, leave_type, reason, status, review_note)
         VALUES (?, 'izin', '<p>Perpanjangan SIM di Satpas.</p>', 'recorded', 'Otomatis tercatat tanpa approval')`,
        [empByEmail['fo@rra.co.id']]
      )
      await conn.query(
        `INSERT INTO leave_request_dates (leave_request_id, leave_date) VALUES (?, '2026-12-12')`,
        [lr2.insertId]
      )
    }

    await conn.commit()
    console.log('Seed complete! Default password for demo accounts: password123')
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err.message)
      process.exit(1)
    })
}

module.exports = { seed }

