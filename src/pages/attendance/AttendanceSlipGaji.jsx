import { useOutletContext } from 'react-router-dom'
import PayslipBonusPanel from '@/components/ui/PayslipBonusPanel'

export default function AttendanceSlipGaji() {
  const { profile, roleConfig, payslips, bonuses, setBonuses } =
    useOutletContext()

  const currentUser = {
    id: profile.id,
    name: profile.name,
    role: roleConfig.key,
    kind: roleConfig.kind,
    branchCode: profile.branchCode,
    branchName: profile.branchName,
  }

  return (
    <PayslipBonusPanel
      currentUser={currentUser}
      payslips={payslips}
      bonuses={bonuses}
      onAddBonus={(newBonus) => setBonuses((prev) => [newBonus, ...prev])}
      onUpdateBonus={(updatedBonus) =>
        setBonuses((prev) =>
          prev.map((item) => (item.id === updatedBonus.id ? updatedBonus : item))
        )
      }
    />
  )
}

