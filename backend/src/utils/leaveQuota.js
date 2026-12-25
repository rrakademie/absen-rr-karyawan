const ANNUAL_LIMIT = 10
const MONTHLY_LIMIT = 5

const stripHtml = (html = '') =>
  String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim()

const isRichTextEmpty = (html = '') => stripHtml(html).length === 0

async function computeLeaveQuota(connOrPool, employeeId, yearStr, monthStr) {
  const [rows] = await connOrPool.query(
    `SELECT DATE_FORMAT(d.leave_date, '%Y-%m-%d') AS leave_date
     FROM leave_request_dates d
     INNER JOIN leave_requests r ON r.id = d.leave_request_id
     WHERE r.employee_id = ? AND r.leave_type = 'cuti' AND r.status != 'rejected'
       AND DATE_FORMAT(d.leave_date, '%Y') = ?`,
    [employeeId, yearStr]
  )

  const dates = rows.map((r) => r.leave_date)
  const usedThisYear = dates.length
  const usedThisMonth = dates.filter((d) => d.startsWith(monthStr)).length
  const remainingAnnual = Math.max(0, ANNUAL_LIMIT - usedThisYear)
  const remainingMonthlyRaw = Math.max(0, MONTHLY_LIMIT - usedThisMonth)
  const effectiveMonthlyMax = Math.min(remainingMonthlyRaw, remainingAnnual)

  return {
    annualLimit: ANNUAL_LIMIT,
    monthlyLimit: MONTHLY_LIMIT,
    usedThisYear,
    usedThisMonth,
    remainingAnnual,
    remainingMonthlyRaw,
    effectiveMonthlyMax,
    canRequestCuti: effectiveMonthlyMax >= 2,
  }
}

module.exports = {
  ANNUAL_LIMIT,
  MONTHLY_LIMIT,
  stripHtml,
  isRichTextEmpty,
  computeLeaveQuota,
}

