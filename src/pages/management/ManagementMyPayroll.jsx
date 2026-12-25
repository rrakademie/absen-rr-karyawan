import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import PayslipBonusPanel from '@/components/ui/PayslipBonusPanel'
import api from '@/utils/axios'

export default function ManagementMyPayroll() {
  const { roleConfig, currentUserProfile, employees } = useOutletContext()
  const [payslips, setPayslips] = useState([])
  const [bonuses, setBonuses] = useState([])

  const reloadPayroll = useCallback(async () => {
    try {
      const [slipRes, bonusRes] = await Promise.all([
        api.get('/payroll/my-payslips'),
        api.get('/payroll/bonuses'),
      ])
      setPayslips(slipRes.data?.payslips || [])
      setBonuses(bonusRes.data?.bonuses || [])
    } catch {
      // Handled by interceptor
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([api.get('/payroll/my-payslips'), api.get('/payroll/bonuses')])
      .then(([slipRes, bonusRes]) => {
        if (!active) return
        setPayslips(slipRes.data?.payslips || [])
        setBonuses(bonusRes.data?.bonuses || [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const currentUser = {
    id: currentUserProfile?.id || roleConfig.sampleUser.id,
    name: currentUserProfile?.fullName || roleConfig.sampleUser.name,
    role: roleConfig.key,
    kind: roleConfig.kind,
    branchCode: currentUserProfile?.branchCode || 'BDG',
    branchName: currentUserProfile?.branchName || 'Bandung',
  }

  const canInputForTeam = roleConfig.key.startsWith('mstr-')

  return (
    <PayslipBonusPanel
      currentUser={currentUser}
      payslips={payslips}
      bonuses={bonuses}
      onAddBonus={async (payload) => {
        await api.post('/payroll/bonuses', payload)
        await reloadPayroll()
      }}
      onUpdateBonus={async (updatedBonus) => {
        await api.patch(`/payroll/bonuses/${updatedBonus.id}/head-submit`, {
          items: updatedBonus.items,
          headNote: updatedBonus.headNote,
        })
        await reloadPayroll()
      }}
      teamRecipients={canInputForTeam ? employees : []}
      canInputForTeam={canInputForTeam}
    />
  )
}
