import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import LeaveRequestManager from '@/components/ui/LeaveRequestManager'
import api from '@/utils/axios'
import { getLocalIsoDate } from '@/utils/timezone'

export default function AttendancePengajuan() {
  const { branch, roleConfig, leaveQuota, refreshContext } = useOutletContext()
  const todayIso = getLocalIsoDate(new Date(), branch.timezone)
  const [requests, setRequests] = useState([])
  const [quota, setQuota] = useState(leaveQuota)

  const reloadLeaves = useCallback(async () => {
    try {
      const [listRes, quotaRes] = await Promise.all([
        api.get('/leaves/my'),
        api.get('/leaves/quota'),
      ])
      setRequests(listRes.data?.requests || [])
      if (quotaRes.data) setQuota(quotaRes.data)
      await refreshContext?.()
    } catch {
      // Handled by interceptor
    }
  }, [refreshContext])

  useEffect(() => {
    let active = true
    Promise.all([api.get('/leaves/my'), api.get('/leaves/quota')])
      .then(([listRes, quotaRes]) => {
        if (!active) return
        setRequests(listRes.data?.requests || [])
        if (quotaRes.data) setQuota(quotaRes.data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleSubmitLeave = async ({ leaveType, dates, reasonHtml, files }) => {
    const formData = new FormData()
    formData.append('leaveType', leaveType)
    formData.append('dates', JSON.stringify(dates))
    formData.append('reasonHtml', reasonHtml || '')
    files.forEach((f) => formData.append('files', f))

    const { data } = await api.post('/leaves', formData)
    await reloadLeaves()
    return data
  }

  return (
    <LeaveRequestManager
      todayIso={todayIso}
      approverLabel={roleConfig.supervisorLabel}
      requests={requests}
      quota={quota}
      onSubmitLeave={handleSubmitLeave}
    />
  )
}
