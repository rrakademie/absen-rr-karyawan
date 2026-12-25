# Setup & System Design — Absensi Karyawan RRA (`absensi-rra`)

Dokumen ini menjadi panduan utama arsitektur, alur bisnis, matriks hak akses (RBAC), skema database, daftar API, serta langkah setup untuk membangun sistem absensi karyawan **RRA** secara mandiri (*standalone*), terpisah dari proyek `rudi-russel-v2`.

---

## 1. Gambaran Umum & Tech Stack

Aplikasi dibangun dengan arsitektur **Client–Server (REST API)** yang ringan dan *mobile-first* agar cepat diakses karyawan dari HP maupun desktop.

### Frontend (`c:\React-Project\absensi-rra`)
| Package | Fungsi |
| :--- | :--- |
| `react`, `react-dom` (v19) | Core UI library |
| `react-router-dom` | Routing halaman karyawan, `it_dev`, `mstr-*`, `finance`, `gen-man`, `direktur` |
| `tailwindcss`, `@tailwindcss/vite` | Styling UI modern & responsif (Tailwind v4) |
| `axios` | HTTP client ke Backend API + interceptor JWT |
| `react-icons` | Ikon UI |
| `react-quill-new` | Rich text editor (untuk textarea alasan / laporan kerja WFH) |
| `dompurify` | Sanitasi HTML hasil `react-quill-new` sebelum dirender agar aman dari XSS |
| `sweetalert2` | Popup alert & konfirmasi yang rapi (error WiFi, approve/reject, dll.) |
| `jspdf`, `jspdf-autotable` | Export laporan absensi ke format **PDF** |

### Backend (`c:\React-Project\absensi-rra\backend`)
| Package | Fungsi |
| :--- | :--- |
| `express` | Web framework REST API |
| `mysql2` | Driver & connection pool ke database MySQL `` `rra-karyawan-absen` `` |
| `dotenv` | Membaca konfigurasi sensitif dari `.env` (`DB_*`, `JWT_SECRET`, `TRUST_PROXY`) |
| `bcryptjs` | Hashing password saat seeding, ganti password, dan reset password |
| `jsonwebtoken` | Autentikasi berbasis JWT Token |
| `cors`, `helmet` | Pengaturan CORS & security HTTP headers |
| `express-rate-limit` | Pembatasan jumlah request (mencegah brute-force login) |
| `multer` | Upload multi-file (`PDF`, `PNG`, `JPG/JPEG`, maks **3 MB/file**) |
| `exceljs` | Generate file export laporan **Excel (`.xlsx`)** di server |
| `nodemon` *(dev)* | Auto-restart server saat pengembangan |

---

## 2. Daftar Role, Hak Akses (RBAC), Cabang, & Zona Waktu

### A. Daftar Role & Matriks Hak Akses

Aplikasi memakai **1 UI Dashboard Terpadu** yang isi & datanya otomatis disesuaikan berdasarkan `ROLE_SCOPE_MAP` di backend (tidak perlu menduplikasi banyak dashboard terpisah):

**1. Role Karyawan (Melakukan Absen Harian):**
- **`guru`** → data absen & pengajuan masuk ke **`mstr-guru`** (+ `finance`, `gen-man`, `direktur`). **Full WFO (wajib WiFi kantor, tidak ada WFH/Hybrid).**
- **`fo`** *(Front Office)*, **`media`** → data absen & pengajuan masuk ke **`mstr-aff-fo`** (+ `finance`, `gen-man`, `direktur`).
- **`marketing`** → data absen & pengajuan masuk ke **`mstr-aff-fo`** (+ `finance`, `gen-man`, `direktur`). **Status kerja WFA (*Work From Anywhere*)** karena langsung kerja di lapangan tanpa ke kantor.
- **`it_dev`** → data absen & pengajuan masuk ke **`mstr-aff-fo`** (+ `finance`, `gen-man`, `direktur`), **sekaligus menjadi satu-satunya role yang dapat mengatur IP WiFi cabang**.
- **`international`** → data absen & pengajuan masuk ke **`mstr-inter`** (+ `finance`, `gen-man`, `direktur`).
- **`sarana`** → data absen & pengajuan masuk ke **`mstr-sarana`** (+ `finance`, `gen-man`, `direktur`).

**2. Role Pemantau / Atasan (TIDAK Melakukan Absen — Hanya Pantau & Kelola):**
- **`mstr-guru`** → memantau & mengelola khusus role **`guru`** lintas semua cabang (dengan filter cabang).
- **`mstr-aff-fo`** → memantau & mengelola role **`it_dev`**, **`fo`**, **`media`**, dan **`marketing`** lintas semua cabang (dengan filter cabang).
- **`mstr-inter`** → memantau & mengelola khusus role **`international`** lintas semua cabang (dengan filter cabang).
- **`mstr-sarana`** → memantau & mengelola khusus role **`sarana`** lintas semua cabang (dengan filter cabang).
- **`finance`** *(1 akun khusus, tanpa bawahan)* → **Full Akses** memantau absensi & export laporan **seluruh karyawan** lintas role & lintas cabang, serta mengelola **Slip Gaji & Bonus** (tanpa menu Kelola Karyawan / akun).
- **`gen-man`** *(General Manager)* → **Full Akses** memantau & mengelola **seluruh karyawan** lintas role & lintas cabang.
- **`direktur`** *(CEO / Direktur)* → **Full Akses** memantau & mengelola **seluruh karyawan** lintas role & lintas cabang.

| Role | Absen Harian? | Cakupan Data Karyawan | Approve / Reject (`Cuti`, `WFH/WFA`, `Hybrid`) | Kelola Karyawan & Export | Setting IP WiFi Cabang |
| :--- | :---: | :--- | :---: | :---: | :---: |
| **`guru`** | ✅ Ya (WFO saja) | Pribadi | ❌ | ❌ | ❌ |
| **`fo`**, **`media`**, **`international`**, **`sarana`** | ✅ Ya | Pribadi | ❌ | ❌ | ❌ |
| **`marketing`** | ✅ Ya (Full WFA) | Pribadi | ❌ | ❌ | ❌ |
| **`it_dev`** | ✅ Ya | Pribadi | ❌ | ❌ | ✅ **Eksklusif** |
| **`mstr-guru`** | ❌ Tidak | Semua cabang — khusus `guru` | ✅ Khusus `guru` (`Cuti` saja) | ✅ Khusus `guru` | ❌ |
| **`mstr-aff-fo`** | ❌ Tidak | Semua cabang — `it_dev`, `fo`, `media`, `marketing` | ✅ Khusus scope | ✅ Khusus scope | ❌ |
| **`mstr-inter`** | ❌ Tidak | Semua cabang — khusus `international` | ✅ Khusus `international` | ✅ Khusus `international` | ❌ |
| **`mstr-sarana`** | ❌ Tidak | Semua cabang — khusus `sarana` | ✅ Khusus `sarana` | ✅ Khusus `sarana` | ❌ |
| **`finance`** | ❌ Tidak | Semua cabang — **Semua Role** | ✅ Full Akses | ✅ Export Laporan & Payroll (tanpa Kelola Karyawan) | ❌ |
| **`gen-man`** | ❌ Tidak | Semua cabang — **Semua Role** | ✅ Full Akses | ✅ Full Akses | ❌ |
| **`direktur`** | ❌ Tidak | Semua cabang — **Semua Role** | ✅ Full Akses | ✅ Full Akses | ❌ |

**Mapping Scope di Backend (`ROLE_SCOPE_MAP`):**
```js
const ROLE_SCOPE_MAP = {
  'mstr-guru': ['guru'],
  'mstr-aff-fo': ['it_dev', 'fo', 'media', 'marketing'],
  'mstr-inter': ['international'],
  'mstr-sarana': ['sarana'],
  'finance': 'ALL',
  'gen-man': 'ALL',
  'direktur': 'ALL',
}
```

### B. 5 Cabang Awal & Timezone
| Cabang | Kode | Zona Waktu | IANA Timezone |
| :--- | :--- | :--- | :--- |
| **Bandung** | `BDG` | WIB (UTC+7) | `Asia/Jakarta` |
| **Bandar Lampung** | `BDL` | WIB (UTC+7) | `Asia/Jakarta` |
| **Karawang** | `KRW` | WIB (UTC+7) | `Asia/Jakarta` |
| **Yogyakarta** | `YOG` | WIB (UTC+7) | `Asia/Jakarta` |
| **Bali** | `DPS` | WITA (UTC+8) | `Asia/Makassar` |

### C. Aturan Pengolahan Waktu (Multi-Timezone)
1. **Jangan hardcode `Asia/Jakarta`** di logika aplikasi.
2. **Simpan seluruh timestamp di MySQL dalam UTC** (`DATETIME` UTC) menggunakan waktu server, bukan jam HP user.
3. **Konversi berdasarkan `branches.timezone` milik karyawan** saat:
   - Menentukan tanggal absen hari ini (`YYYY-MM-DD`), terutama saat mendekati tengah malam (misal 23:30 WIB = 00:30 WITA hari berikutnya di Bali).
   - Menentukan hari dalam seminggu (`day_of_week`) untuk jadwal karyawan `Hybrid`.
   - Menampilkan jam absen di UI karyawan, dashboard pemantau, maupun file export PDF/Excel (misal karyawan Bali tetap tampil dengan label **WITA** meskipun dipantau dari Bandung).

---

## 3. Proses Bisnis & Aturan Validasi

### A. Autentikasi & Akun
- Login menggunakan **Email + Password**.
- Akun yang dinonaktifkan (`is_active = 0`) oleh atasan/pemantau ditolak saat login dan token lamanya tidak dapat mengakses endpoint terproteksi.
- Akun awal dibuat melalui **file seeder** yang *idempotent* (aman dijalankan ulang tanpa menduplikasi data).
- Karyawan memiliki menu **Ganti Password** mandiri; atasan (`mstr-*` sesuai scope, `finance`, `gen-man`, `direktur`) memiliki tombol **Reset Password** dan **Nonaktifkan / Aktifkan Akun**.

### B. Validasi WiFi Kantor (Khusus WFO & Dikelola Eksklusif oleh `it_dev`)
- Validasi menggunakan **IP Publik** yang terbaca oleh backend (disimpan di tabel **`office_networks`** agar dapat diubah dari UI tanpa edit `.env` atau restart server).
- **Hanya role `it_dev`** yang dapat melihat, menambah, mengubah, atau menghapus daftar IP WiFi cabang (termasuk tombol *"Deteksi & Gunakan IP Saat Ini"*).
- Backend wajib mengatur `app.set('trust proxy', ...)` sesuai konfigurasi server (Nginx/Cloudflare) agar header client tidak dapat dipalsukan.
- Endpoint `GET /api/network/status` hanya mengembalikan boolean (`isOfficeWifi: true/false`), **tidak membocorkan daftar IP kantor** ke user.
- **Pengecekan WiFi hanya berlaku untuk absensi WFO.** Login, pengajuan Sakit/Izin/Cuti, pengajuan & absen WFH, serta dashboard pemantau dapat diakses dari luar WiFi kantor.

### C. Mode Kerja & Alur Absensi Harian (WFO, WFH, & Hybrid dengan Dual Approval)
Tidak ada setting jam kerja (tidak di-hardcode), tidak ada status *terlambat*, *shift*, atau *lembur*.

#### 1. Mode `WFO`
- Wajib terhubung ke WiFi kantor yang terdaftar. Jika tidak, server menolak (`403 Forbidden`) dengan pesan profesional agar menghubungkan perangkat ke WiFi kantor dan menonaktifkan VPN/Private Relay.
- Alur 2 langkah:
  - Klik **Absen Datang** → status hari ini menjadi **`Absen Datang`**.
  - Klik **Absen Pulang** → status menjadi **`Absen Pulang`**.
- **Lupa Checkout:** Jika `check_out_at` masih `NULL` hingga berganti hari (sesuai timezone cabang), status record hari tersebut otomatis tampil sebagai **`Belum Absen Pulang`**. Hari berikutnya karyawan tetap bisa klik **Absen Datang** seperti biasa. Di dashboard atasan tersedia tombol opsional untuk melengkapi jam pulang secara manual jika diperlukan.

#### 2. Aturan `WFH`, `Hybrid`, & `WFA` (Selain Role `guru` — Langsung Tanpa Persetujuan Master)
- Role **`guru` tidak memiliki opsi WFH maupun Hybrid** (guru wajib hadir WFO menggunakan WiFi kantor).
- Role **`marketing`** beroperasi dalam mode **`WFA` (*Work From Anywhere*)** karena langsung terjun ke lapangan tanpa harus ke kantor.
- Role karyawan lainnya (**`fo`, `it_dev`, `media`, `international`, `sarana`**) **dapat langsung melakukan absen WFH tanpa persetujuan master**, serta **dapat langsung mengatur sendiri mode kerja (`WFO` / `WFH` / `HYBRID`) dan hari WFH `Hybrid` (maks 3 hari/minggu) dari dashboard karyawan**:
  - **Settingan di Master Tetap Ada:** Kepala divisi (`mstr-*`) dan atasan (`gen-man`, `direktur`) tetap memiliki pengaturan `WFO` / `WFH` / `HYBRID` (+ maks 3 hari) di menu **Kelola Karyawan** untuk keperluan penjadwalan tim bila diperlukan.
  - **Bebas Jaringan & Tanpa Approval Master:** Saat berada di hari WFH/Hybrid (atau mode `WFA`), karyawan langsung menekan **Mulai Kerja** lalu mengirim laporan aktivitas + lampiran opsional (`PDF/PNG/JPG` maks 3 MB/file) sehingga langsung tercatat sebagai **`WFH`** / **`WFA`** untuk dipantau atasan (tanpa menunggu Approve/Reject).

#### 3. Alur Eksekusi WFH / WFA (`fo`, `it_dev`, `media`, `marketing`, `international`, `sarana`)
- Bebas jaringan (tidak perlu WiFi kantor).
- Alur 2 langkah (tanpa tombol Absen Pulang):
  1. **Absen Masuk WFH/WFA:** Karyawan menekan tombol **Mulai Kerja** → mencatat `check_in_at` (status **`WFH (Sedang Bekerja)`** / **`WFA (Sedang Bekerja)`**).
  2. **Submit Laporan Kerja (Pengganti Absen Pulang):** Setelah selesai bekerja, karyawan mengisi form **WFH/WFA** (`react-quill-new` textarea **wajib**, upload file **opsional** `PDF/PNG/JPG` maks **3 MB/file**, multi-file) → klik **Submit / Kirim** → mencatat `check_out_at` dan status langsung tercatat **`WFH`** / **`WFA`** agar dapat dipantau oleh atasan.

### D. Pengajuan Sakit, Izin, & Cuti (Bebas Jaringan)
- **Sakit & Izin TIDAK memerlukan Approve / Reject:** begitu disubmit oleh karyawan, status langsung tercatat (`recorded`) dan otomatis tampil di rekap absensi pada tanggal tersebut agar atasan tinggal memantau dan melihat buktinya.
- **Cuti WAJIB melalui Approve / Reject** oleh atasan (`mstr-*` sesuai scope, `finance`, `gen-man`, `direktur`).

| Jenis | Tanggal | Alasan (Teks) | Upload File (PDF, PNG, JPG/JPEG, maks 3 MB/file, >1 file) | Approval Atasan? |
| :--- | :--- | :--- | :--- | :---: |
| **Sakit** | Pilih 1 atau beberapa tanggal | Opsional | **Wajib** (Surat Dokter, min. 1 file) | ❌ Langsung tercatat (`Sakit`) |
| **Izin** | Pilih 1 atau beberapa tanggal | **Wajib** | Opsional | ❌ Langsung tercatat (`Izin`) |
| **Cuti** | Pilih bebas (berderet / loncat-loncat) | **Pilih salah satu wajib**: isi teks **ATAU** upload file | **Pilih salah satu wajib** | ✅ Wajib **Approve / Reject** |

**Aturan Khusus Kuota Cuti (Patokan Utama = Jatah Tahunan):**
1. **Batas Tahunan (Patokan Utama):** Maksimal **10 hari per tahun** kalender.
2. **Batas Bulanan (Efektif):** Maksimal **5 hari per bulan** kalender, namun selalu dibatasi oleh sisa kuota tahunan dengan rumus:
   - `sisa_tahunan = max(0, 10 - terpakai_tahun_ini)`
   - `sisa_bulanan_raw = max(0, 5 - terpakai_bulan_ini)`
   - `maks_cuti_bulan_ini = min(sisa_bulanan_raw, sisa_tahunan)`
   - *Contoh 1:* Jika jatah **10 hari/tahun sudah habis** (`sisa_tahunan = 0`), maka di bulan baru sekalipun **`maks_cuti_bulan_ini` ikut menjadi `0`** (bukan reset jadi 5).
   - *Contoh 2:* Jika sisa cuti tahunan tinggal **3 hari**, maka di UI ditampilkan maksimal cuti bulan ini adalah **3 hari** (mengikuti sisa tahunan, bukan 5).
3. **Minimal Pengajuan:** Minimal **2 hari** per satu kali submit (boleh tanggal berderet maupun loncat-loncat).
   - *Contoh:* Jika sisa kuota efektif bulan ini tinggal **1 hari** (entah karena bulan ini sudah terpakai 4 hari, atau sisa tahunan tinggal 1 hari), karyawan **tidak bisa mengajukan cuti** (`maks_cuti_bulan_ini < 2`).
4. **Perhitungan Kuota:** Tanggal cuti dengan status `pending` dan `approved` dihitung sebagai kuota terpakai. Jika atasan melakukan `reject`, kuota otomatis kembali.
5. **Dampak Approval:** Saat atasan menyetujui pengajuan Cuti (`approved`), sistem otomatis mengisi status absensi pada tanggal-tanggal terkait sebagai **`Cuti`**.

### E. Slip Gaji & Bonus (`finance`, `mstr-*`, `gen-man`, & Karyawan — Terpisah)
- **Pemisahan Slip Gaji & Bonus:** Modul **Slip Gaji** dan modul **Klaim Bonus** berjalan terpisah.
- **Pengirim & Pengelola Slip Gaji (Eksklusif `finance`):**
  - `finance` dapat menginput dan mengirim **Slip Gaji Resmi Rudi Rüssel Akademie** secara langsung meliputi `slip_date_label` (misal `25 JULI 2026`), `job_title`, `employment_status` (`PEGAWAI KONTRAK`/`PEGAWAI TETAP`), `branch_address`, `base_salary` (Gaji Pokok), `housing_transport_allowance` (Tunjangan Tempat Tinggal & Transport), `bpjs_allowance` (Tunjangan BPJS), `bonus_amount` (**opsional / boleh `NULL`**, default `NULL` karena bonus punya alur terpisah), `deduction_izin` (Potongan Izin), `finance_signer_name` (default `Irene Ardianti`), `note`, serta lampiran opsional kepada seluruh karyawan (`guru`, `fo`, `it_dev`, `media`) **termasuk `mstr-guru`, `mstr-aff-fo`, dan `gen-man`**.
- **Penerimaan Slip Gaji:**
  - Karyawan, `mstr-*`, dan `gen-man` memiliki tab **Slip Gaji Saya** untuk mempreview format slip resmi (`Take Home Pay` & `Terbilang`) dan mengunduh Slip Gaji dalam format PDF (`A4 Landscape`) yang sesuai template resmi RRA.
- **Alur Klaim & Nominal Bonus (3 Tahap):**
  1. **Karyawan (`guru`, `fo`, `it_dev`, `media`)** mengajukan klaim bonus dengan mengisi **daftar judul/keterangan bonus (> 1 item, bisa tambah/hapus) tanpa input nominal Rp** (`status = 'pending_head'`).
  2. **Kepala Divisi (`mstr-guru`, `mstr-aff-fo`)** melihat klaim bawahan di divisinya, **mengisi nominal Rp untuk setiap item klaim**, lalu mengirimnya ke `finance` (`status = 'pending_finance'`). Kepala Divisi (`mstr-*`) dan `gen-man` juga dapat mengajukan usulan bonus pribadi ke `finance`.
  3. **`finance`** memeriksa klaim yang masuk, dapat **mengedit nominal per item** maupun menambah bonus langsung, lalu menekan **Setujui & Kirim Balik ke Penerima** (`status = 'approved'`) agar karyawan bawahan menerima hasil & nominal finalnya.

---

## 4. Desain Database MySQL (`` `rra-karyawan-absen` ``)

> **Catatan:** Karena nama database mengandung karakter `-`, pastikan selalu membungkus nama database dengan backtick `` `rra-karyawan-absen` `` saat menjalankan query langsung.

```sql
CREATE DATABASE IF NOT EXISTS `rra-karyawan-absen`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `rra-karyawan-absen`;

-- 1. Cabang & Zona Waktu
CREATE TABLE branches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Jakarta',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Daftar IP WiFi Kantor per Cabang (Dikelola eksklusif oleh it_dev)
CREATE TABLE office_networks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  label VARCHAR(100) NOT NULL,
  ip_address VARCHAR(64) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_network_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
);

-- 3. Karyawan & Akun Login
CREATE TABLE employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'guru'
    COMMENT 'Absen: guru, it_dev, fo, media, marketing, international, sarana | Pemantau: mstr-guru, mstr-aff-fo, mstr-inter, mstr-sarana, finance, gen-man, direktur',
  position VARCHAR(80) NULL,
  work_mode ENUM('WFO', 'WFH', 'HYBRID', 'WFA') NOT NULL DEFAULT 'WFO',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_employee_branch FOREIGN KEY (branch_id) REFERENCES branches(id)
);

-- 4. Jadwal Hari WFH Tetap untuk Karyawan Mode HYBRID (maks 3 hari; 1=Senin .. 7=Minggu)
CREATE TABLE employee_wfh_days (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  day_of_week TINYINT NOT NULL COMMENT '1=Senin, 2=Selasa, ..., 7=Minggu',
  UNIQUE KEY uq_emp_day (employee_id, day_of_week),
  CONSTRAINT fk_wfh_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- 5. Pengajuan Permohonan WFH / Hybrid (Layer 1 Approval — khusus it_dev, fo, media)
CREATE TABLE wfh_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  request_type ENUM('WFH', 'HYBRID') NOT NULL,
  reason TEXT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  reviewed_by INT NULL,
  reviewed_at DATETIME NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_wfh_req_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 6. Tanggal Pengajuan WFH / Hybrid
CREATE TABLE wfh_request_dates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wfh_request_id INT NOT NULL,
  work_date DATE NOT NULL,
  UNIQUE KEY uq_wfh_req_date (wfh_request_id, work_date),
  CONSTRAINT fk_wfh_date_req FOREIGN KEY (wfh_request_id) REFERENCES wfh_requests(id) ON DELETE CASCADE
);

-- 7. Lampiran Pengajuan WFH / Hybrid (Opsional, maks 3 MB)
CREATE TABLE wfh_request_attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wfh_request_id INT NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_wfh_req_file FOREIGN KEY (wfh_request_id) REFERENCES wfh_requests(id) ON DELETE CASCADE
);

-- 8. Log Absensi Harian
CREATE TABLE attendances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  branch_id INT NOT NULL,
  attendance_date DATE NOT NULL COMMENT 'Tanggal lokal sesuai timezone cabang saat absen',
  work_type ENUM('WFO', 'WFH', 'WFA') NOT NULL,
  check_in_at DATETIME NULL COMMENT 'Disimpan dalam UTC',
  check_out_at DATETIME NULL COMMENT 'Disimpan dalam UTC; waktu pulang WFO atau waktu submit laporan WFH',
  check_in_ip VARCHAR(64) NULL,
  check_out_ip VARCHAR(64) NULL,
  wfh_report TEXT NULL COMMENT 'HTML/teks laporan kerja WFH',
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
);

-- 9. Lampiran Multi-File Report WFH
CREATE TABLE attendance_attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  attendance_id INT NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_file FOREIGN KEY (attendance_id) REFERENCES attendances(id) ON DELETE CASCADE
);

-- 10. Pengajuan Sakit, Izin, & Cuti
CREATE TABLE leave_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  leave_type ENUM('sakit', 'izin', 'cuti') NOT NULL,
  reason TEXT NULL,
  status ENUM('recorded', 'pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending'
    COMMENT 'sakit & izin langsung recorded tanpa approval; cuti mulai dari pending',
  reviewed_by INT NULL,
  reviewed_at DATETIME NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_leave_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 11. Tanggal Pengajuan (Mendukung Tanggal Berderet maupun Loncat-Loncat)
CREATE TABLE leave_request_dates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  leave_request_id INT NOT NULL,
  leave_date DATE NOT NULL,
  UNIQUE KEY uq_req_date (leave_request_id, leave_date),
  CONSTRAINT fk_leave_date_req FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE
);

-- 12. Lampiran Multi-File Pengajuan (Surat Dokter / Izin / Alasan Cuti)
CREATE TABLE leave_attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  leave_request_id INT NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_leave_file FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE
);

-- 13. Header Pengajuan Bonus (Terpisah dari Slip Gaji: Karyawan -> Kepala Divisi -> Finance -> Karyawan)
CREATE TABLE employee_bonuses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recipient_id INT NOT NULL,
  period_month CHAR(7) NOT NULL COMMENT 'Format YYYY-MM',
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
);

-- 13b. Item Keterangan & Nominal Bonus (Karyawan isi title, Kadiv/Finance isi amount)
CREATE TABLE employee_bonus_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bonus_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  amount DECIMAL(14, 2) NULL DEFAULT NULL COMMENT 'NULL saat diajukan karyawan; diisi Kadiv lalu bisa diedit Finance',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bonus_item_parent FOREIGN KEY (bonus_id) REFERENCES employee_bonuses(id) ON DELETE CASCADE
);

-- 14. Slip Gaji Bulanan (Format Resmi RRA, Dikirim Finance ke Karyawan, mstr-*, & gen-man)
CREATE TABLE payslips (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recipient_id INT NOT NULL,
  period_month CHAR(7) NOT NULL COMMENT 'Format YYYY-MM',
  slip_date_label VARCHAR(50) NOT NULL COMMENT 'Contoh: 25 JULI 2026',
  job_title VARCHAR(100) NOT NULL COMMENT 'Jabatan yang tercetak di slip',
  employment_status VARCHAR(60) NOT NULL DEFAULT 'PEGAWAI KONTRAK',
  branch_address VARCHAR(255) NOT NULL DEFAULT 'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
  base_salary DECIMAL(14, 2) NOT NULL DEFAULT 0 COMMENT 'Gaji Pokok',
  housing_transport_allowance DECIMAL(14, 2) NOT NULL DEFAULT 0 COMMENT 'Tunjangan Tempat Tinggal & Transport',
  bpjs_allowance DECIMAL(14, 2) NOT NULL DEFAULT 0 COMMENT 'Tunjangan BPJS',
  bonus_amount DECIMAL(14, 2) NULL DEFAULT NULL COMMENT 'Nullable: boleh NULL jika tidak ada bonus',
  deduction_izin DECIMAL(14, 2) NOT NULL DEFAULT 0 COMMENT 'Potongan Izin',
  finance_signer_name VARCHAR(100) NOT NULL DEFAULT 'Irene Ardianti',
  note TEXT NULL,
  attachment_path VARCHAR(255) NULL,
  status ENUM('draft', 'sent') NOT NULL DEFAULT 'sent',
  created_by INT NOT NULL,
  sent_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_payslip_emp_period (recipient_id, period_month),
  CONSTRAINT fk_payslip_recipient FOREIGN KEY (recipient_id) REFERENCES employees(id),
  CONSTRAINT fk_payslip_creator FOREIGN KEY (created_by) REFERENCES employees(id)
);
```

> **Penentuan Status Tampilan (Computed Status):**
> - Jika tanggal tersebut memiliki `leave_requests`:
>   - `leave_type = 'sakit'` & `status = 'recorded'` → **`Sakit`**
>   - `leave_type = 'izin'` & `status = 'recorded'` → **`Izin`**
>   - `leave_type = 'cuti'` & `status = 'approved'` → **`Cuti`**
> - Jika tidak, cek `attendances`:
>   - `work_type = 'WFH'` atau `'WFA'`:
>     - Jika `check_out_at IS NULL` → **`WFH (Sedang Bekerja)`** / **`WFA (Sedang Bekerja)`**
>     - Jika `check_out_at IS NOT NULL` → langsung tercatat **`WFH`** / **`WFA`** (tanpa menunggu approval master)
>   - `work_type = 'WFO'` dan `check_out_at IS NOT NULL` → **`Absen Pulang`**
>   - `work_type = 'WFO'` dan `check_out_at IS NULL`:
>     - Jika `attendance_date == hari ini (timezone cabang)` → **`Absen Datang`**
>     - Jika `attendance_date < hari ini (timezone cabang)` → **`Belum Absen Pulang`**

---

## 5. Rancangan REST API Endpoints

### Auth & Profil
- `POST /api/auth/login` — Login pakai email & password, mengembalikan JWT + profil user + info cabang/timezone
- `GET /api/auth/me` — Data user aktif + mode kerja efektif hari ini
- `PUT /api/auth/change-password` — Ganti password sendiri

### Jaringan & Absensi Karyawan (`guru`, `fo`, `it_dev`, `media`, `marketing`, `international`, `sarana`)
- `GET /api/network/status` — Mengecek apakah IP saat ini cocok dengan WiFi kantor + mengembalikan `effective_mode_today` (`WFO`, `WFH`, atau `WFA`)
- `PUT /api/attendance/my-work-mode` — *(Khusus role selain `guru` & `marketing`)* Karyawan mengatur langsung mode `WFO` / `WFH` / `HYBRID` dan `wfh_days` (maks 3 hari) tanpa persetujuan master
- `GET /api/attendance/today` — Status absensi hari ini (sesuai timezone cabang)
- `GET /api/attendance/history` — Riwayat absensi pribadi (filter bulan & tahun)
- `POST /api/attendance/check-in` — *(Middleware: `requireOfficeWifi`)* Catat Absen Datang WFO
- `POST /api/attendance/check-out` — *(Middleware: `requireOfficeWifi`)* Catat Absen Pulang WFO
- `POST /api/attendance/wfh/start` — *(khusus selain `guru`)* Catat absen masuk WFH/WFA (**Mulai Kerja**, bebas jaringan)
- `POST /api/attendance/wfh/submit` — *(Multipart form, khusus selain `guru`)* Submit laporan akhir WFH/WFA (textarea wajib + multi-file opsional maks 3MB) → langsung tercatat sebagai **`WFH`** / **`WFA`** tanpa approval master

### Sakit, Izin, & Cuti (Bebas Jaringan)
- `GET /api/leaves/quota` — Info sisa cuti tahunan (`X/10`) & sisa cuti efektif bulan berjalan (`Y/5`, mengikuti `min(sisa_bulanan_raw, sisa_tahunan)`)
- `GET /api/leaves/my` — Daftar pengajuan pribadi beserta statusnya
- `POST /api/leaves` — *(Multipart form)*
  - `sakit`: wajib upload surat dokter (maks 3MB), langsung berstatus `recorded`
  - `izin`: wajib isi alasan, file opsional (maks 3MB), langsung berstatus `recorded`
  - `cuti`: validasi kuota & minimal 2 tanggal, wajib alasan (teks atau file maks 3MB), berstatus `pending`

### Proteksi File Lampiran
- `GET /api/files/attendance/:attachmentId` — Preview/download lampiran WFH/WFA (hanya pemilik atau atasan yang sesuai scope)
- `GET /api/files/leave/:attachmentId` — Preview/download surat dokter / lampiran cuti/izin (pemilik atau atasan sesuai scope)

### Khusus Pengaturan WiFi Cabang (Eksklusif Role `it_dev`)
- `GET /api/it/branches` — Daftar cabang & daftar IP WiFi per cabang
- `POST /api/it/branches/:id/networks` — Tambah IP WiFi cabang (bisa ambil dari `req.ip` lewat tombol *"Gunakan IP Saat Ini"*)
- `DELETE /api/it/networks/:networkId` — Hapus IP WiFi cabang

### Dashboard Pemantau & Atasan (`mstr-guru`, `mstr-aff-fo`, `mstr-inter`, `mstr-sarana`, `finance`, `gen-man`, `direktur`)
*(Seluruh endpoint berikut otomatis menyaring data sesuai `ROLE_SCOPE_MAP` & mendukung filter cabang)*
- `GET /api/management/dashboard` — Monitoring absensi harian (filter cabang, role, & tanggal; termasuk melihat detail laporan WFH/WFA)
- `PATCH /api/management/attendance/:id/checkout` — Tombol opsional melengkapi jam pulang karyawan yang `Belum Absen Pulang`
- `GET /api/management/leaves` — Daftar pengajuan Sakit/Izin (pantau saja) & Cuti (perlu review)
- `PATCH /api/management/leaves/:id/review` — **Approve / Reject** pengajuan **Cuti**
- `GET /api/management/employees` — Daftar karyawan sesuai scope role (filter cabang; tidak dipakai pada `finance`)
- `PATCH /api/management/employees/:id/work-mode` — Atasan tetap dapat mengubah `WFO` / `WFH` / `HYBRID` + set `wfh_days` (maks 3 hari)
- `PATCH /api/management/employees/:id/status` — Aktifkan / Nonaktifkan akun karyawan
- `POST /api/management/employees/:id/reset-password` — Reset password karyawan
- `GET /api/management/reports` — Data rekap laporan (filter tanggal, bulan, cabang, role)
- `GET /api/management/reports/export/excel` — Download rekap `.xlsx`

### Slip Gaji & Bonus (Payroll — Terpisah)
- `GET /api/payroll/my-payslips` — Daftar slip gaji yang diterima user aktif (`guru`, `fo`, `it_dev`, `media`, `mstr-guru`, `mstr-aff-fo`, `gen-man`)
- `GET /api/payroll/bonuses` — Daftar klaim bonus pribadi (atau bawahan divisi jika `mstr-*`)
- `POST /api/payroll/bonuses` — Karyawan ajukan klaim multi-item tanpa nominal (`pending_head`); `mstr-*`/`gen-man` ajukan usulan pribadi ke Finance (`pending_finance`)
- `PATCH /api/payroll/bonuses/:id/head-submit` — *(Khusus `mstr-*`)* Kepala divisi input nominal tiap item klaim bawahan & kirim ke Finance (`pending_finance`)
- `GET /api/finance/payslips` — *(Khusus `finance`)* Daftar seluruh slip gaji & penerima
- `POST /api/finance/payslips` — *(Khusus `finance`, multipart form)* Input & kirim slip gaji terpisah dari bonus (`bonus_amount` boleh `NULL`) ke karyawan / `mstr-*` / `gen-man`
- `GET /api/finance/bonuses` — *(Khusus `finance`)* Daftar seluruh klaim bonus divisi & pimpinan
- `POST /api/finance/bonuses` — *(Khusus `finance`)* Tambah bonus langsung (`approved`) ke penerima
- `PUT /api/finance/bonuses/:id` — *(Khusus `finance`)* Edit nominal per item klaim bonus & catatan Finance
- `PATCH /api/finance/bonuses/:id/approve` — *(Khusus `finance`)* Setujui & kirim balik hasil bonus beserta nominal final ke karyawan (`approved`)

*(Export PDF dapat di-generate di frontend menggunakan `jspdf` + `jspdf-autotable` dari data `GET /api/management/reports`)*

---

## 6. Struktur Folder Project (Mengikuti Pola `rudi-russel-v2`)

```text
absensi-rra/
├── backend/
│   ├── .env
│   ├── scripts/
│   │   ├── migrations/           # Skrip migrasi tabel MySQL (db_branches.js, dll.)
│   │   └── seeders/              # Seeder 5 cabang + akun awal semua role
│   ├── uploads/                  # Penyimpanan file lokal (jangan dijadikan public static!)
│   │   ├── wfh/
│   │   ├── wfh-requests/
│   │   └── leaves/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js             # Pool mysql2/promise
│   │   │   ├── envGuard.js       # Validasi env wajib saat startup
│   │   │   └── storage.js        # Konfigurasi folder uploads
│   │   ├── controllers/          # Handler logika bisnis per modul
│   │   ├── middleware/
│   │   │   ├── auth.js           # verifyToken, requireRole, requireManagementScope
│   │   │   ├── officeWifi.js     # Validasi IP terhadap tabel office_networks
│   │   │   └── upload.js         # Konfigurasi Multer (PDF/PNG/JPG, maks 3 MB/file)
│   │   ├── routes/               # Definisi endpoint Express
│   │   ├── utils/
│   │   │   ├── roles.js          # ROLE_SCOPE_MAP & daftar role karyawan vs pemantau
│   │   │   └── timezone.js       # Helper konversi UTC <-> Asia/Jakarta / Asia/Makassar
│   │   └── server.js
│   └── package.json
│
├── src/                          # Frontend React + Vite (pola folder rudi-russel-v2)
│   ├── assets/
│   ├── components/
│   │   ├── auth/
│   │   │   └── ProtectedRoute.jsx
│   │   ├── layouts/              # AttendanceLayout, AttendanceSidebar, ManagementLayout, ManagementSidebar, TopNavbar, ManagementNavbar
│   │   └── ui/                   # LeaveRequestManager, ProfilePasswordSection, PayslipBonusPanel, PayslipPreviewModal, HybridDaySelector, PaginationControls, FileUploadBox, RichTextEditor
│   ├── data/                     # rolesConfig.js (ROLE_CONFIG untuk 14 role) & demoData.js
│   ├── hooks/                    # usePagination.js
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── attendance/           # 1 set halaman DRY untuk guru, fo, it_dev, media, marketing, international, sarana (dibedakan via ROLE_CONFIG)
│   │   ├── it/                   # Menu eksklusif it_dev: Pengaturan IP WiFi Cabang
│   │   └── management/           # 1 set halaman DRY untuk mstr-guru, mstr-aff-fo, mstr-inter, mstr-sarana, finance, gen-man, direktur
│   ├── utils/                    # auth.js, axios.js, sanitizeHtml.js, toast.js, exportPdf.js, timezone.js
│   ├── App.jsx
│   └── index.css
├── vite.config.js
└── SETUP_AND_SYSTEM_DESIGN.md
```

---

## 7. Checklist Langkah Setup Awal (Untuk Mulai Ngoding)

### 1. Setup Tailwind CSS v4 & Proxy API di Frontend (`vite.config.js`)
Sudah dikonfigurasi dengan `@tailwindcss/vite`, alias `@` ke `./src`, dan proxy `/api` ke `http://localhost:5000`.
Di `src/index.css` sudah memakai `@import "tailwindcss";`.

### 2. Buat File `backend/.env`
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=rra-karyawan-absen
JWT_SECRET=ganti_dengan_secret_panjang_acak
JWT_EXPIRES_IN=7d
TRUST_PROXY=1
```

### 3. Urutan Belajar & Membangun yang Nyaman
1. **Jalankan SQL** di atas pada MySQL (atau lewat `backend/scripts/migrations/`) untuk membuat tabel-tabel utama di database `` `rra-karyawan-absen` `` (catatan: tabel `wfh_requests*` bersifat opsional/legacy karena WFH kini langsung aktif tanpa approval master).
2. **Buat `backend/src/utils/roles.js`** (`ROLE_SCOPE_MAP`) dan **`backend/scripts/seeders/seed.js`** untuk mengisi 5 cabang + akun contoh seluruh 14 role (`guru`, `fo`, `it_dev`, `media`, `marketing`, `international`, `sarana`, `mstr-guru`, `mstr-aff-fo`, `mstr-inter`, `mstr-sarana`, `finance`, `gen-man`, `direktur`).
3. **Buat `backend/src/utils/timezone.js`** (gunakan `Intl.DateTimeFormat` bawaan Node.js agar ringan tanpa library tambahan) untuk memastikan tanggal & jam mengikuti `Asia/Jakarta` / `Asia/Makassar`.
4. **Bangun Auth + Middleware `officeWifi.js` + Route Khusus `it_dev`** (di `controllers/`, `routes/`, `middleware/`) dan uji pakai Postman/Thunder Client.
5. **Bangun Fitur Absensi (`WFO`, `WFH`, `Hybrid`, `WFA`)** serta **Pengajuan Sakit, Izin, Cuti** (ingat: `guru` full WFO wajib WiFi kantor; `marketing` full WFA; role selain `guru` langsung WFH/Hybrid tanpa approval master; Sakit & Izin langsung `recorded` tanpa approval; **Cuti** & alur nominal **Bonus** memakai persetujuan).
6. **Bangun UI Frontend dengan pola `components/layouts`, `components/ui`, `components/auth`, `utils/`, dan `pages/`** untuk Karyawan + menu WiFi `it_dev`, lalu lanjut ke **Unified Management Dashboard (`mstr-*`, `finance`, `gen-man`, `direktur`)**, **Slip Gaji & Bonus**, serta **Export Excel/PDF**.

---

## 8. Catatan Penting Saat Implementasi
- **Localhost Development:** Saat testing di laptop (`localhost`), IP yang terbaca Express biasanya `::1` atau `127.0.0.1`. Kamu bisa memasukkan IP tersebut sementara di `office_networks` lewat akun `it_dev` untuk mengetes kondisi **"terhubung WiFi kantor"**, dan menghapusnya sementara untuk mengetes kondisi **"di luar WiFi kantor"**.
- **Sanitasi `react-quill-new`:** Karena `react-quill-new` menghasilkan string HTML (misal `<p>Sedang kurang sehat...</p>`), selalu bersihkan menggunakan `DOMPurify.sanitize(html)` sebelum menampilkannya dengan `dangerouslySetInnerHTML`, dan validasi teks murninya (buang tag HTML kosong seperti `<p><br></p>`) agar textarea wajib tidak bisa dikirim kosong.
- **Validasi Role Eksklusif `it_dev`:** Pastikan di backend route pengaturan WiFi cabang (`/api/it/...`) memakai middleware `requireRole('it_dev')` sehingga role lain termasuk `mstr-*` maupun `finance` tidak bisa mengubah IP WiFi kantor.
