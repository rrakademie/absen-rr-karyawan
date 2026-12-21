import { useOutletContext } from 'react-router-dom'
import LeaveRequestManager from '@/components/ui/LeaveRequestManager'
import { INITIAL_LEAVE_REQUESTS } from '@/data/demoData'
import { getLocalIsoDate } from '@/utils/timezone'

export default function AttendancePengajuan() {
  const { branch, roleConfig } = useOutletContext()
  const todayIso = getLocalIsoDate(new Date(), branch.timezone)

  const initialRequests = INITIAL_LEAVE_REQUESTS.filter(
    (item) => item.role === roleConfig.key
  ).map((item) => ({
    id: item.id,
    type: item.leaveType,
    dates: item.dates,
    reasonHtml: item.reasonHtml,
    files: item.files,
    status: item.status,
    note: item.reviewNote,
  }))

  return (
    <LeaveRequestManager
      todayIso={todayIso}
      approverLabel={roleConfig.supervisorLabel}
      initialRequests={initialRequests}
    />
  )
}

