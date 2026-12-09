# Setup & System Design — Absensi Karyawan RRA (`absensi-rra`)

Dokumen ini menjadi panduan utama arsitektur, alur bisnis, skema database, daftar API, serta langkah setup untuk membangun sistem absensi karyawan **RRA** secara mandiri (*standalone*), terpisah dari proyek `rudi-russel-v2`.

---

## 1. Gambaran Umum & Tech Stack

Aplikasi dibangun dengan arsitektur **Client–Server (REST API)** yang ringan dan *mobile-first* agar cepat diakses karyawan dari HP maupun desktop.

### Frontend (`c:\React-Project\absensi-rra`)
| Package | Fungsi |
| :--- | :--- |
| `react`, `react-dom` (v19) | Core UI library |
| `react-router-dom` | Routing halaman karyawan & `master` |
| `tailwindcss`, `@tailwindcss/vite` | Styling UI modern & responsif (Tailwind v4) |
| `axios` | HTTP client ke Backend API + interceptor JWT |
| `react-icons` | Ikon UI |
| `react-quill-new` | Rich text editor (untuk textarea laporan WFH / alasan pengajuan) |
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
| `multer` | Upload multi-file (PDF, PNG, JPG/JPEG maks 3 MB/file) |
| `exceljs` | Generate file export laporan **Excel (`.xlsx`)** di server |
| `nodemon` *(dev)* | Auto-restart server saat pengembangan |

---

## 2. Daftar Cabang, Role, & Aturan Zona Waktu

### Role Pengguna
1. **`karyawan`**: Absen harian (`WFO` / `WFH` / `Hybrid`), lihat riwayat pribadi, ajukan `Sakit` / `Izin` / `Cuti`, ganti password sendiri.
2. **`master`**: Pengelolaan penuh (monitoring harian semua cabang, approval pengajuan, setting mode kerja & hari `Hybrid`, kelola cabang & IP WiFi kantor, nonaktifkan/aktifkan akun, reset password karyawan, lengkapi jam pulang manual opsional, serta export Excel & PDF).

### 5 Cabang Awal & Timezone
| Cabang | Kode | Zona Waktu | IANA Timezone |
| :--- | :--- | :--- | :--- |
| **Bandung** | `BDG` | WIB (UTC+7) | `Asia/Jakarta` |
| **Bandar Lampung** | `BDL` | WIB (UTC+7) | `Asia/Jakarta` |
| **Karawang** | `KRW` | WIB (UTC+7) | `Asia/Jakarta` |
| **Yogyakarta** | `YOG` | WIB (UTC+7) | `Asia/Jakarta` |
| **Bali** | `DPS` | WITA (UTC+8) | `Asia/Makassar` |

### Aturan Pengolahan Waktu (Multi-Timezone)
1. **Jangan hardcode `Asia/Jakarta`** di logika aplikasi.
2. **Simpan seluruh timestamp di MySQL dalam UTC** (`TIMESTAMP` / `DATETIME` UTC) menggunakan waktu server, bukan jam HP user.
3. **Konversi berdasarkan `branches.timezone` milik karyawan** saat:
   - Menentukan tanggal absen hari ini (`YYYY-MM-DD`), terutama saat mendekati tengah malam (misal 23:30 WIB = 00:30 WITA hari berikutnya di Bali).
   - Menentukan hari dalam seminggu (`day_of_week`) untuk jadwal karyawan `Hybrid`.
   - Menampilkan jam absen di UI karyawan, dashboard `master`, maupun file export PDF/Excel (misal karyawan Bali tetap tampil dengan label **WITA** meskipun `master` membuka dashboard dari Bandung/Jakarta).

---

## 3. Proses Bisnis & Aturan Validasi

### A. Autentikasi & Akun
- Login menggunakan **Email + Password**.
- Akun yang dinonaktifkan (`is_active = 0`) oleh `master` ditolak saat login dan token lamanya tidak dapat mengakses endpoint terproteksi.
- Akun awal dibuat melalui **file seeder** yang *idempotent* (aman dijalankan ulang tanpa menduplikasi data).
- Karyawan memiliki menu **Ganti Password** mandiri; `master` memiliki tombol **Reset Password** dan **Nonaktifkan / Aktifkan Akun**.

### B. Validasi WiFi Kantor (Khusus WFO)
- Browser tidak dapat membaca nama WiFi (SSID), sehingga validasi dilakukan lewat **IP Publik** yang diterima backend.
- Daftar IP WiFi tiap cabang disimpan di tabel database **`office_networks`** (bukan di `.env`) agar `master` bisa mengubah IP dari UI (misal melalui tombol *"Deteksi & Gunakan IP Saat Ini"*) tanpa edit kode atau restart server.
- Backend wajib mengatur `app.set('trust proxy', ...)` sesuai konfigurasi server (Nginx/Cloudflare) agar IP tidak bisa dipalsukan oleh header client.
- Endpoint pengecekan status (`GET /api/network/status`) hanya mengembalikan boolean (`isOfficeWifi: true/false`), **tidak membocorkan daftar IP kantor** ke user biasa.
- **Pengecekan WiFi hanya berlaku untuk absensi WFO**. Halaman login, riwayat, dashboard `master`, dan pengajuan Sakit/Izin/Cuti dapat diakses dari luar WiFi kantor.

### C. Mode Kerja & Alur Absensi Harian
Tidak ada setting jam kerja (tidak di-hardcode), tidak ada status *terlambat*, *shift*, atau *lembur*.

1. **Mode `WFO`:**
   - Wajib terhubung ke WiFi kantor yang terdaftar. Jika tidak, server menolak (`403 Forbidden`) dengan pesan profesional agar menghubungkan ke WiFi kantor dan mematikan VPN/Private Relay.
   - Alur 2 langkah:
     - Klik **Absen Datang** → status hari ini menjadi **`Absen Datang`**.
     - Klik **Absen Pulang** → status menjadi **`Absen Pulang`**.
   - **Lupa Checkout:** Jika `check_out_at` masih `NULL` hingga berganti hari (sesuai timezone cabang), status record hari tersebut otomatis tampil sebagai **`Belum Absen Pulang`**. Hari berikutnya karyawan tetap bisa klik **Absen Datang** seperti biasa. Di dashboard `master` tersedia tombol opsional untuk melengkapi jam pulang secara manual jika diperlukan.

2. **Mode `WFH`:**
   - Bebas jaringan (tidak wajib WiFi kantor).
   - Tidak ada tombol Absen Pulang.
   - Karyawan mengisi form **WFH**:
     - **Kolom Laporan / Textarea (`react-quill-new`)**: **Wajib (Required)**
     - **Upload File**: **Opsional** (`PDF`, `JPG/JPEG`, `PNG`, maks **3 MB/file**, bisa lebih dari 1 file)
   - Klik **Submit / Kirim** (maksimal **1x per hari**). Status pada dashboard karyawan & `master` langsung tercatat **`WFH`** beserta waktu kirimnya.

3. **Mode `Hybrid`:**
   - Di dashboard `master`, saat mode `Hybrid` dipilih untuk karyawan tertentu, muncul pilihan hari kerja di rumah (checklist hari Senin–Minggu, **maksimal 3 hari**).
   - Pada hari yang termasuk jadwal WFH-nya (mengikuti hari lokal timezone cabangnya), tampilan otomatis berupa **form WFH** (meski karyawan tersebut kebetulan datang ke kantor pada hari itu).
   - Pada hari di luar jadwal WFH-nya, berlaku alur **WFO** penuh (wajib WiFi kantor, Absen Datang & Absen Pulang).

### D. Pengajuan Sakit, Izin, & Cuti (Bebas Jaringan)
Seluruh format file yang diizinkan seragam: **`PDF`, `PNG`, `JPG/JPEG`**, ukuran maksimal **3 MB per file**, mendukung **multi-file upload**.

| Jenis | Tanggal | Alasan (Teks) | Upload File |
| :--- | :--- | :--- | :--- |
| **Sakit** | Bisa pilih 1 atau beberapa tanggal | Opsional | **Wajib** (Surat Dokter, min. 1 file) |
| **Izin** | Bisa pilih 1 atau beberapa tanggal | **Wajib** | Opsional |
| **Cuti** | Pilih bebas (berderet / loncat-loncat) | **Pilih salah satu wajib**: isi teks **ATAU** upload file | **Pilih salah satu wajib** (PDF/PNG/JPG) |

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
4. **Perhitungan Kuota:** Tanggal dengan status `pending` dan `approved` dihitung sebagai kuota terpakai. Jika `master` melakukan `reject`, kuota otomatis kembali.
5. **Dampak Approval:** Saat `master` menyetujui pengajuan (`approved`), sistem otomatis mengisi status absensi pada tanggal-tanggal terkait sebagai **`Sakit`**, **`Izin`**, atau **`Cuti`**.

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

-- 2. Daftar IP WiFi Kantor per Cabang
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
  role ENUM('master', 'karyawan') NOT NULL DEFAULT 'karyawan',
  division VARCHAR(80) NULL,
  position VARCHAR(80) NULL,
  work_mode ENUM('WFO', 'WFH', 'HYBRID') NOT NULL DEFAULT 'WFO',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_employee_branch FOREIGN KEY (branch_id) REFERENCES branches(id)
);

-- 4. Jadwal Hari WFH untuk Karyawan Mode HYBRID (maks 3 hari; 1=Senin .. 7=Minggu)
CREATE TABLE employee_wfh_days (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  day_of_week TINYINT NOT NULL COMMENT '1=Senin, 2=Selasa, ..., 7=Minggu',
  UNIQUE KEY uq_emp_day (employee_id, day_of_week),
  CONSTRAINT fk_wfh_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- 5. Log Absensi Harian
CREATE TABLE attendances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  branch_id INT NOT NULL,
  attendance_date DATE NOT NULL COMMENT 'Tanggal lokal sesuai timezone cabang saat absen',
  work_type ENUM('WFO', 'WFH') NOT NULL,
  check_in_at DATETIME NULL COMMENT 'Disimpan dalam UTC',
  check_out_at DATETIME NULL COMMENT 'Disimpan dalam UTC; NULL jika belum/lupa pulang atau WFH',
  check_in_ip VARCHAR(64) NULL,
  check_out_ip VARCHAR(64) NULL,
  wfh_report TEXT NULL COMMENT 'HTML/teks laporan kerja untuk WFH',
  timezone_snapshot VARCHAR(50) NOT NULL,
  manual_checkout_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_attendance_emp_date (employee_id, attendance_date),
  CONSTRAINT fk_att_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
  CONSTRAINT fk_att_branch FOREIGN KEY (branch_id) REFERENCES branches(id)
);

-- 6. Lampiran Multi-File Report WFH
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

-- 7. Pengajuan Sakit, Izin, & Cuti
CREATE TABLE leave_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  leave_type ENUM('sakit', 'izin', 'cuti') NOT NULL,
  reason TEXT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  reviewed_by INT NULL,
  reviewed_at DATETIME NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_leave_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 8. Tanggal Pengajuan (Mendukung Tanggal Berderet maupun Loncat-Loncat)
CREATE TABLE leave_request_dates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  leave_request_id INT NOT NULL,
  leave_date DATE NOT NULL,
  UNIQUE KEY uq_req_date (leave_request_id, leave_date),
  CONSTRAINT fk_leave_date_req FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE
);

-- 9. Lampiran Multi-File Pengajuan (Surat Dokter / Izin / Alasan Cuti)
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
```

> **Penentuan Status Tampilan (Computed Status):**
> - Jika tanggal tersebut memiliki `leave_requests` dengan `status = 'approved'` → **`Sakit` / `Izin` / `Cuti`**.
> - Jika tidak, cek `attendances`:
>   - `work_type = 'WFH'` → **`WFH`**
>   - `work_type = 'WFO'` dan `check_out_at IS NOT NULL` → **`Absen Pulang`**
>   - `work_type = 'WFO'` dan `check_out_at IS NULL`:
>     - Jika `attendance_date == hari ini (timezone cabang)` → **`Absen Datang`**
>     - Jika `attendance_date < hari ini (timezone cabang)` → **`Belum Absen Pulang`**

---

## 5. Rancangan REST API Endpoints

### Auth & Profil
- `POST /api/auth/login` — Login pakai email & password, mengembalikan JWT + profil user + info cabang/timezone
- `GET /api/auth/me` — Data user aktif + mode kerja efektif hari ini
- `PUT /api/auth/change-password` — Karyawan ganti password sendiri

### Jaringan & Absensi Karyawan
- `GET /api/network/status` — Mengecek apakah IP saat ini cocok dengan WiFi kantor + mengembalikan `effective_mode_today` (`WFO` atau `WFH`)
- `GET /api/attendance/today` — Status absensi hari ini (sesuai timezone cabang)
- `GET /api/attendance/history` — Riwayat absensi pribadi (filter bulan & tahun)
- `POST /api/attendance/check-in` — *(Middleware: `requireOfficeWifi`)* Catat Absen Datang WFO
- `POST /api/attendance/check-out` — *(Middleware: `requireOfficeWifi`)* Catat Absen Pulang WFO
- `POST /api/attendance/wfh` — *(Multipart form)* Submit laporan WFH (textarea wajib + multi-file opsional)

### Sakit, Izin, & Cuti
- `GET /api/leaves/quota` — Info sisa cuti tahunan (`X/10`) & sisa cuti bulan berjalan (`Y/5`)
- `GET /api/leaves/my` — Daftar pengajuan pribadi beserta statusnya
- `POST /api/leaves` — *(Multipart form)* Ajukan Sakit / Izin / Cuti beserta validasi aturan masing-masing

### Proteksi File Lampiran
- `GET /api/files/attendance/:attachmentId` — Download/preview lampiran WFH (hanya pemilik atau `master`)
- `GET /api/files/leave/:attachmentId` — Download/preview surat dokter / lampiran (hanya pemilik atau `master`)

### Khusus Role `master`
- `GET /api/master/dashboard` — Monitoring absensi harian (filter cabang & tanggal)
- `PATCH /api/master/attendance/:id/checkout` — Tombol opsional melengkapi jam pulang karyawan yang `Belum Absen Pulang`
- `GET /api/master/leaves` — Daftar pengajuan karyawan (filter status `pending`/`approved`/`rejected`, cabang)
- `PATCH /api/master/leaves/:id/review` — Approve atau Reject pengajuan beserta catatan
- `GET /api/master/employees` — Daftar karyawan semua cabang
- `PATCH /api/master/employees/:id/work-mode` — Ubah `WFO` / `WFH` / `HYBRID` + set `wfh_days` (maks 3 hari)
- `PATCH /api/master/employees/:id/status` — Aktifkan / Nonaktifkan akun karyawan
- `POST /api/master/employees/:id/reset-password` — Reset password karyawan
- `GET /api/master/branches` — Daftar cabang & daftar IP WiFi per cabang
- `POST /api/master/branches/:id/networks` — Tambah IP WiFi cabang (bisa ambil dari `req.ip` saat tombol *"Gunakan IP Saat Ini"* diklik)
- `DELETE /api/master/networks/:networkId` — Hapus IP WiFi cabang
- `GET /api/master/reports` — Data rekap laporan (filter tanggal, bulan, cabang)
- `GET /api/master/reports/export/excel` — Download rekap `.xlsx`

*(Export PDF dapat di-generate di frontend menggunakan `jspdf` + `jspdf-autotable` dari data `GET /api/master/reports`)*

---

## 6. Rekomendasi Struktur Folder Project

```text
absensi-rra/
├── backend/
│   ├── .env
│   ├── uploads/                  # Penyimpanan file lokal (jangan dijadikan public static!)
│   │   ├── wfh/
│   │   └── leaves/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js             # Pool mysql2/promise
│   │   ├── middleware/
│   │   │   ├── auth.js           # verifyToken & requireRole('master' | 'karyawan')
│   │   │   ├── officeWifi.js     # Validasi IP terhadap tabel office_networks
│   │   │   └── upload.js         # Konfigurasi Multer (PDF/PNG/JPG, max 3MB)
│   │   ├── utils/
│   │   │   └── timezone.js       # Helper konversi UTC <-> Asia/Jakarta / Asia/Makassar
│   │   ├── seeders/
│   │   │   └── seed.js           # Seeder 5 cabang + akun awal master & karyawan
│   │   ├── routes/
│   │   └── server.js
│   └── package.json
│
├── src/                          # Frontend React + Vite
│   ├── api/
│   │   └── axios.js              # Base instance + JWT header
│   ├── components/
│   │   ├── RichTextEditor.jsx    # Wrapper react-quill-new
│   │   └── SafeHtml.jsx          # Render HTML dengan DOMPurify
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── karyawan/             # Dashboard, Absensi WFO/WFH, Pengajuan, Riwayat, Ganti Password
│   │   └── master/               # Monitoring, Approval, Karyawan, Cabang & WiFi, Laporan Export
│   └── App.jsx
├── vite.config.js
└── SETUP_AND_SYSTEM_DESIGN.md
```

---

## 7. Checklist Langkah Setup Awal (Untuk Mulai Ngoding)

### 1. Setup Tailwind CSS v4 & Proxy API di Frontend (`vite.config.js`)
Tambahkan plugin `@tailwindcss/vite` dan proxy `/api` ke backend port `5000` di `vite.config.js`:
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
```
Lalu di `src/index.css` cukup isi:
```css
@import "tailwindcss";
```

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
1. **Jalankan SQL** di atas pada MySQL untuk membuat tabel di database `` `rra-karyawan-absen` ``.
2. **Buat `backend/src/config/db.js`** & **`backend/src/seeders/seed.js`** untuk mengisi 5 cabang + 1 akun `master` + beberapa akun `karyawan` contoh.
3. **Buat `backend/src/utils/timezone.js`** (gunakan `Intl.DateTimeFormat` bawaan Node.js agar ringan tanpa library tambahan) untuk memastikan tanggal & jam mengikuti `Asia/Jakarta` / `Asia/Makassar`.
4. **Bangun Auth + Middleware `officeWifi.js`** dan uji dengan Postman/Thunder Client (coba test header & IP lokal `127.0.0.1` / `::1` saat development di localhost).
5. **Bangun Fitur Absensi (`WFO` & `WFH`)** lalu **Pengajuan Sakit/Izin/Cuti** + validasi kuota cuti.
6. **Bangun UI Frontend Karyawan** dulu sampai alur absen & pengajuan berjalan lancar, baru lanjut ke **Dashboard `master`** dan **Export Excel/PDF**.

---

## 8. Catatan Penting Saat Implementasi
- **Localhost Development:** Saat testing di laptop (`localhost`), IP yang terbaca Express biasanya `::1` atau `127.0.0.1`. Kamu bisa memasukkan IP tersebut sementara di `office_networks` untuk mengetes kondisi **"terhubung WiFi kantor"**, dan menghapusnya sementara untuk mengetes kondisi **"di luar WiFi kantor"**.
- **Sanitasi `react-quill-new`:** Karena `react-quill-new` menghasilkan string HTML (misal `<p>Mengerjakan API...</p>`), selalu bersihkan menggunakan `DOMPurify.sanitize(html)` sebelum menampilkannya dengan `dangerouslySetInnerHTML` di dashboard `master`, dan cek juga agar isi teks murninya (tanpa tag HTML seperti `<p><br></p>`) tidak dianggap sudah terisi ketika masih kosong!

