import { useOutletContext } from 'react-router-dom'
import PayslipBonusPanel from '@/components/ui/PayslipBonusPanel'

export default function ManagementMyPayroll() {
  const { roleConfig, employees, payslips, bonuses, setBonuses } =
    useOutletContext()

  const currentUser = {
    id: roleConfig.sampleUser.id,
    name: roleConfig.sampleUser.name,
    role: roleConfig.key,
    kind: roleConfig.kind,
    branchCode: 'BDG',
    branchName: 'Bandung',
  }

  // mstr-* dapat menginput bonus untuk dirinya maupun karyawan di bawah scope-nya
  const canInputForTeam = roleConfig.key.startsWith('mstr-')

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
      teamRecipients={canInputForTeam ? employees : []}
      canInputForTeam={canInputForTeam}
    />
  )
}

