export const DEFAULTS = {
  STUDENT: ['profile:read', 'experiments:perform', 'submissions:create', 'results:read:own'],
  FACULTY: ['profile:read', 'students:read:assigned', 'progress:read', 'submissions:review', 'reports:read', 'assessments:manage'],
  ADMIN: ['profile:read', 'users:read', 'users:manage', 'roles:manage', 'audit:read']
};
