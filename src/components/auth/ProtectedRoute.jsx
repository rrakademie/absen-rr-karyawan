import { Navigate } from 'react-router-dom'
import { ROLE_CONFIG } from '@/data/rolesConfig'
import { getAuthToken, getStoredUser } from '@/utils/auth'

export default function ProtectedRoute({ roleKey, children }) {
  const token = getAuthToken()
  const user = getStoredUser()

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (roleKey && user.role !== roleKey) {
    const targetPath = ROLE_CONFIG[user.role]?.basePath || '/login'
    return <Navigate to={targetPath} replace />
  }

  return children
}

