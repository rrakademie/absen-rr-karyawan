# Agent Guidelines — `absensi-rra`

## 1. Identitas Visual & Tema Wajib (Dark Obsidian & Champagne Gold)
Seluruh halaman UI di proyek `absensi-rra` **wajib** konsisten menggunakan tema gelap elegan yang sama dengan halaman [Login.jsx](file:///c:/React-Project/absensi-rra/src/pages/Login.jsx):

- **Background Utama:** `#0a0a0c` (`bg-[#0a0a0c]`) dengan ambient radial glow halus `#c9a96e/10` dan optional hairline grid `opacity-[0.035]`.
- **Permukaan Kartu / Panel / Sidebar:** `#121216` atau `#0f0f13` (`bg-[#121216]/90`, `backdrop-blur-xl`) dengan border halus `border-white/[0.08]` atau `border-[#c9a96e]/20`.
- **Warna Aksen Utama (Champagne Gold):**
  - Gold utama: `#c9a96e`
  - Gold terang (highlight / heading aksen): `#e3c998`
  - Tombol CTA utama: `bg-gradient-to-r from-[#c9a96e] to-[#dfbe84] text-[#0a0a0c] font-semibold`
- **Tipografi:**
  - Heading / Display Serif: `font-serif` (`Cormorant Garamond`)
  - Body / UI Controls: `font-sans` (`Plus Jakarta Sans`)
  - Jam / Kode / Angka Timer: `font-mono`
- **Teks & Kontras:**
  - Heading utama: `text-white`
  - Body teks: `text-zinc-200` / `text-zinc-300`
  - Keterangan sekunder: `text-zinc-400` / `text-zinc-500`
- **Semantic Status Badges (Dark Mode Translucent):**
  - Sukses / Aktif / WiFi Terhubung / Approved: `border-emerald-500/30 bg-emerald-500/10 text-emerald-300`
  - Peringatan / Pending / Belum Pulang: `border-amber-500/30 bg-amber-500/10 text-amber-300`
  - Info / WFH / Cuti: `border-sky-500/30 bg-sky-500/10 text-sky-300`
  - Bahaya / Ditolak / Di Luar WiFi: `border-rose-500/30 bg-rose-500/10 text-rose-300`
- **SweetAlert2:** Selalu gunakan `background: '#141418'`, `color: '#f4f4f5'`, `confirmButtonColor: '#c9a96e'`.
- **Rich Text Editor (`react-quill-new`):** Wajib memakai styling dark mode agar toolbar, border, dan area teks menyatu dengan `#121216` / `bg-white/[0.04]`, serta hasil HTML disanitasi dengan `DOMPurify` sebelum dirender.

## 2. Prinsip Responsive Design (Wajib Mobile-First)
- Gunakan `min-h-dvh` dan `overflow-x-hidden` pada wrapper utama (hindari `overflow-hidden` yang memotong scroll vertikal di HP/laptop pendek).
- Ukuran input minimal `text-base sm:text-sm` agar iOS/Safari tidak auto-zoom saat fokus.
- Sidebar responsif: drawer slide-over dengan backdrop gelap di `< lg`, collapsible sidebar di `lg+` yang **tetap diam (sticky/fixed `h-dvh`) tidak ikut ter-scroll** saat konten utama di-scroll (`lg:h-dvh lg:overflow-hidden` pada shell dan `lg:overflow-y-auto` pada area konten kanan).
- Tabel data di desktop otomatis memiliki tampilan kartu ringkas atau `overflow-x-auto` yang nyaman di mobile.

## 3. Struktur Folder & Referensi Arsitektur
- Ikuti struktur folder `C:/react-project/rudi-russel-v2` (`src/components/auth`, `src/components/layouts`, `src/components/ui`, `src/pages/*`, `src/utils`, `src/hooks`, `src/data`, dan `backend/scripts/`, `backend/src/controllers|middleware|routes|utils|config`).
- Ikuti aturan bisnis, RBAC, multi-timezone (`Asia/Jakarta` WIB & `Asia/Makassar` WITA), dan skema database di [SETUP_AND_SYSTEM_DESIGN.md](file:///c:/React-Project/absensi-rra/SETUP_AND_SYSTEM_DESIGN.md).

