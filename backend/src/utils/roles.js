const EMPLOYEE_ROLES = [
  'guru',
  'fo',
  'it_dev',
  'media',
  'marketing',
  'international',
  'sarana',
]

const MANAGEMENT_ROLES = [
  'mstr-guru',
  'mstr-aff-fo',
  'mstr-inter',
  'mstr-sarana',
  'finance',
  'gen-man',
  'direktur',
]

const ROLE_SCOPE_MAP = {
  'mstr-guru': ['guru'],
  'mstr-aff-fo': ['fo', 'it_dev', 'media', 'marketing'],
  'mstr-inter': ['international'],
  'mstr-sarana': ['sarana'],
  finance: 'ALL',
  'gen-man': 'ALL',
  direktur: 'ALL',
}

const isEmployeeRole = (role) => EMPLOYEE_ROLES.includes(role)
const isManagementRole = (role) => MANAGEMENT_ROLES.includes(role)
const supportsWfhForRole = (role) => role !== 'guru'
const isFullWfaRole = (role) => role === 'marketing'

const resolveScopedRoles = (role) => {
  const mapped = ROLE_SCOPE_MAP[role]
  if (!mapped) return []
  if (mapped === 'ALL') return [...EMPLOYEE_ROLES]
  return [...mapped]
}

const canAccessTargetRole = (actorRole, targetRole) => {
  if (actorRole === 'finance' || actorRole === 'gen-man' || actorRole === 'direktur') {
    return true
  }
  return resolveScopedRoles(actorRole).includes(targetRole)
}

module.exports = {
  EMPLOYEE_ROLES,
  MANAGEMENT_ROLES,
  ROLE_SCOPE_MAP,
  isEmployeeRole,
  isManagementRole,
  supportsWfhForRole,
  isFullWfaRole,
  resolveScopedRoles,
  canAccessTargetRole,
}

