import jsPDF from 'jspdf'

const INDONESIAN_MONTHS_UPPER = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
]

export function formatPeriodToUpperDate(period = '2026-12') {
  const [yearStr, monthStr] = String(period).split('-')
  const monthIdx = Math.max(0, Math.min(11, (Number(monthStr) || 1) - 1))
  return `25 ${INDONESIAN_MONTHS_UPPER[monthIdx]} ${yearStr || '2026'}`
}

export function formatRupiah(amount) {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatNominalId(amount) {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(num)
}

function terbilangSegment(n) {
  const units = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ]

  if (n < 12) return units[n]
  if (n < 20) return `${terbilangSegment(n - 10)} Belas`
  if (n < 100) {
    return `${terbilangSegment(Math.floor(n / 10))} Puluh ${terbilangSegment(n % 10)}`.trim()
  }
  if (n < 200) return `Seratus ${terbilangSegment(n - 100)}`.trim()
  if (n < 1000) {
    return `${terbilangSegment(Math.floor(n / 100))} Ratus ${terbilangSegment(n % 100)}`.trim()
  }
  if (n < 2000) return `Seribu ${terbilangSegment(n - 1000)}`.trim()
  if (n < 1000000) {
    return `${terbilangSegment(Math.floor(n / 1000))} Ribu ${terbilangSegment(n % 1000)}`.trim()
  }
  if (n < 1000000000) {
    return `${terbilangSegment(Math.floor(n / 1000000))} Juta ${terbilangSegment(n % 1000000)}`.trim()
  }
  return `${terbilangSegment(Math.floor(n / 1000000000))} Miliar ${terbilangSegment(n % 1000000000)}`.trim()
}

export function numberToTerbilang(amount) {
  const num = Math.max(0, Math.round(Number(amount) || 0))
  if (num === 0) return 'Nol Rupiah'
  return `${terbilangSegment(num).replace(/\s+/g, ' ').trim()} Rupiah`
}

export function normalizePayslip(slip = {}) {
  const bonusRaw = slip.bonusAmount
  const bonusAmount =
    bonusRaw === null || bonusRaw === undefined || bonusRaw === ''
      ? null
      : Number(bonusRaw) || 0

  return {
    ...slip,
    slipDate: slip.slipDate || formatPeriodToUpperDate(slip.period),
    jobTitle: (slip.jobTitle || slip.recipientRole || 'KARYAWAN').toUpperCase(),
    employmentStatus: (slip.employmentStatus || 'PEGAWAI KONTRAK').toUpperCase(),
    branchAddress:
      slip.branchAddress || 'Jl. Tubagus Ismail No. 40, Gd. Non Stop Lt. 3',
    branchName: slip.branchName || 'Bandung',
    baseSalary: Number(slip.baseSalary || 0),
    housingTransportAllowance: Number(slip.housingTransportAllowance || 0),
    bpjsAllowance: Number(slip.bpjsAllowance || 0),
    bonusAmount,
    deductionIzin: Number(slip.deductionIzin ?? slip.deductionAmount ?? 0),
    financeSignerName: slip.financeSignerName || 'Irene Ardianti',
  }
}

export function calculatePayslipTotals(slip) {
  const normalized = normalizePayslip(slip)
  const totalIncome =
    normalized.baseSalary +
    normalized.housingTransportAllowance +
    normalized.bpjsAllowance +
    (normalized.bonusAmount ?? 0)
  const totalDeduction = normalized.deductionIzin
  const takeHomePay = Math.max(0, totalIncome - totalDeduction)

  return {
    normalized,
    totalIncome,
    totalDeduction,
    takeHomePay,
    terbilang: numberToTerbilang(takeHomePay),
  }
}

function drawRraCrest(doc, x, y, scale = 1) {
  // Perisai emas + kotak merah tua RЯ mengikuti logo resmi RRA
  doc.setFillColor(184, 148, 46)
  doc.roundedRect(x + 2 * scale, y, 20 * scale, 22 * scale, 2 * scale, 2 * scale, 'F')

  doc.setFillColor(153, 27, 27)
  doc.rect(x + 5 * scale, y + 4 * scale, 14 * scale, 11 * scale, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12 * scale)
  doc.text('RR', x + 12 * scale, y + 11.5 * scale, { align: 'center' })

  doc.setFillColor(184, 148, 46)
  doc.rect(x + 1 * scale, y + 16 * scale, 22 * scale, 4.5 * scale, 'F')
  doc.setTextColor(30, 30, 30)
  doc.setFontSize(4.5 * scale)
  doc.text('RUDI RUSSEL AKADEMIE', x + 12 * scale, y + 19.2 * scale, {
    align: 'center',
  })
}

export function downloadPayslipPdf(rawSlip) {
  const { normalized, totalIncome, totalDeduction, takeHomePay, terbilang } =
    calculatePayslipTotals(rawSlip)

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  })

  const left = 12
  const top = 12
  const width = 273
  const right = left + width

  // Outer Frame
  doc.setDrawColor(20, 20, 20)
  doc.setLineWidth(0.5)
  doc.rect(left, top, width, 168)

  // Header Left: SLIP GAJI + Blue Date Bar
  doc.setTextColor(15, 15, 15)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('SLIP GAJI', left + 4, top + 14)

  doc.setFillColor(37, 109, 178)
  doc.rect(left + 4, top + 18, 66, 8, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bolditalic')
  doc.setFontSize(11)
  doc.text(normalized.slipDate, left + 6, top + 23.5)

  // Header Center-Right: RUDI RÜSSEL AKADEMIE
  const infoRightX = right - 44
  doc.setTextColor(15, 15, 15)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  doc.text('RUDI RÜSSEL AKADEMIE', infoRightX, top + 11, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.text(normalized.branchAddress, infoRightX, top + 19, { align: 'right' })
  doc.text(normalized.branchName, infoRightX, top + 26, { align: 'right' })

  // Header Crest Right
  drawRraCrest(doc, right - 34, top + 4, 1.15)

  // Double Horizontal Line
  doc.setDrawColor(20, 20, 20)
  doc.setLineWidth(0.5)
  doc.line(left, top + 34, right, top + 34)
  doc.setLineWidth(0.25)
  doc.line(left, top + 35.4, right, top + 35.4)

  // Recipient Metadata
  doc.setTextColor(15, 15, 15)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)

  const metaY = top + 44
  const colonX = left + 56
  const valueX = left + 64
  const metaRows = [
    ['NAMA', String(normalized.recipientName || '').toUpperCase()],
    ['JABATAN', normalized.jobTitle],
    ['STATUS', normalized.employmentStatus],
  ]

  metaRows.forEach(([label, val], idx) => {
    const y = metaY + idx * 6.5
    doc.text(label, left + 4, y)
    doc.text(':', colonX, y)
    doc.text(val, valueX, y)
  })

  // Section Headers: PENDAPATAN BONUS | POTONGAN
  const secTop = top + 64
  doc.setLineWidth(0.4)
  doc.line(left, secTop, right, secTop)

  const midX = left + width / 2 + 4
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.text('PENDAPATAN BONUS', left + 4, secTop + 5.5)
  doc.text('POTONGAN', midX, secTop + 5.5)
  doc.line(left, secTop + 7.8, right, secTop + 7.8)

  // Income & Deduction Items
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)

  const drawDottedRow = (xStart, xEnd, y, label, valText, multilineLabel = null) => {
    if (multilineLabel) {
      doc.text(multilineLabel[0], xStart, y - 3.5)
      doc.text(multilineLabel[1], xStart, y + 1.5)
    } else {
      doc.text(label, xStart, y)
    }
    doc.text(':', xStart + 52, y)
    doc.text(valText, xStart + 58, y)
    doc.setLineDashPattern([1.2, 1.2], 0)
    doc.setLineWidth(0.25)
    doc.line(xStart, y + 2.6, xEnd, y + 2.6)
    doc.setLineDashPattern([], 0)
  }

  const leftColEnd = midX - 10
  drawDottedRow(
    left + 4,
    leftColEnd,
    secTop + 14,
    'Gaji Pokok',
    `Rp   ${formatNominalId(normalized.baseSalary)}`
  )
  drawDottedRow(
    left + 4,
    leftColEnd,
    secTop + 26,
    '',
    `Rp   ${formatNominalId(normalized.housingTransportAllowance)}`,
    ['Tunjangan Tempat Tinggal', '& Transport']
  )
  drawDottedRow(
    left + 4,
    leftColEnd,
    secTop + 34,
    'Tunjangan BPJS',
    `Rp   ${formatNominalId(normalized.bpjsAllowance)}`
  )
  drawDottedRow(
    left + 4,
    leftColEnd,
    secTop + 42,
    'Bonus',
    normalized.bonusAmount === null
      ? '- (null)'
      : `Rp   ${formatNominalId(normalized.bonusAmount)}`
  )

  drawDottedRow(
    midX,
    right - 4,
    secTop + 14,
    'Izin',
    totalDeduction > 0 ? `Rp   ${formatNominalId(totalDeduction)}` : '-'
  )

  // Summary Row
  const sumTop = secTop + 48
  doc.setLineWidth(0.4)
  doc.line(left, sumTop, right, sumTop)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)

  doc.text('Jumlah Pendapatan', left + 4, sumTop + 6)
  doc.text(':', left + 56, sumTop + 6)
  doc.text(`RP   ${formatNominalId(totalIncome)}`, left + 64, sumTop + 6)

  doc.text('Jumlah Potongan', midX, sumTop + 6)
  doc.text(':', midX + 52, sumTop + 6)
  doc.text(
    totalDeduction > 0 ? `Rp. ${formatNominalId(totalDeduction)}` : 'Rp. -',
    midX + 60,
    sumTop + 6
  )

  doc.line(left, sumTop + 8.5, right, sumTop + 8.5)

  // Take Home Pay + Terbilang
  const footerTop = sumTop + 15
  doc.setFillColor(37, 109, 178)
  doc.rect(left + 4, footerTop, 50, 8, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bolditalic')
  doc.setFontSize(11.5)
  doc.text('Take Home Pay', left + 7, footerTop + 5.6)

  doc.setTextColor(15, 15, 15)
  doc.setFont('helvetica', 'bold')
  doc.text(':', left + 57, footerTop + 5.6)

  doc.setLineWidth(0.35)
  doc.rect(left + 62, footerTop - 0.5, 52, 8.5)
  doc.setFontSize(11)
  doc.text(`Rp   ${formatNominalId(takeHomePay)}`, left + 65, footerTop + 5.4)

  // Terbilang Box
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(9.5)
  doc.text('Terbilang:', left + 62, footerTop + 13.5)
  doc.rect(left + 62, footerTop + 15.5, 134, 15)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  const wrappedTerbilang = doc.splitTextToSize(terbilang, 128)
  doc.text(wrappedTerbilang, left + 65, footerTop + 21.5)

  // Signature Right: Finance
  const signCenterX = right - 34
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.text('Finance', signCenterX, footerTop + 6, { align: 'center' })

  // Stamp emblem behind signature
  doc.setDrawColor(153, 27, 27)
  doc.setLineWidth(0.4)
  doc.rect(signCenterX - 11, footerTop + 8.5, 16, 13)
  doc.setTextColor(153, 27, 27)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text('RR', signCenterX - 3, footerTop + 17, { align: 'center' })

  doc.setDrawColor(20, 20, 20)
  doc.setLineWidth(0.35)
  doc.line(signCenterX - 14, footerTop + 26, signCenterX + 14, footerTop + 26)

  doc.setTextColor(15, 15, 15)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.text(normalized.financeSignerName, signCenterX, footerTop + 31.5, {
    align: 'center',
  })

  doc.save(`slip-gaji-${normalized.recipientRole}-${normalized.period}.pdf`)
}

export const BONUS_STATUS_META = {
  pending_head: {
    label: 'Menunggu Nominal Kepala Divisi',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  pending_finance: {
    label: 'Menunggu Review Finance',
    badgeClass: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  },
  approved: {
    label: 'Dikembalikan Finance · Diterima',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  rejected: {
    label: 'Ditolak',
    badgeClass: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  },
}

export function calculateBonusClaimTotal(bonus = {}) {
  const items = Array.isArray(bonus.items) ? bonus.items : []
  if (items.length === 0) {
    const legacyAmount =
      bonus.amount === null || bonus.amount === undefined || bonus.amount === ''
        ? null
        : Number(bonus.amount) || 0
    return {
      hasNominal: legacyAmount !== null,
      total: legacyAmount ?? 0,
    }
  }

  let hasNominal = false
  const total = items.reduce((sum, item) => {
    if (
      item.amount !== null &&
      item.amount !== undefined &&
      item.amount !== ''
    ) {
      hasNominal = true
      return sum + (Number(item.amount) || 0)
    }
    return sum
  }, 0)

  return { hasNominal, total }
}

