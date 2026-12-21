import { useOutletContext } from 'react-router-dom'
import ProfilePasswordSection from '@/components/ui/ProfilePasswordSection'

export default function AttendanceProfil() {
  const { profile, branch, roleConfig } = useOutletContext()

  return (
    <ProfilePasswordSection
      profile={profile}
      branchName={branch.name}
      zoneLabel={profile.zoneLabel}
      supervisorLabel={roleConfig.supervisorLabel}
    />
  )
}

