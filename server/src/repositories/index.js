export const createRepo = db => ({
  db,
  userByEmail: email => db.user.findUnique({ where: { email } }),
  userById: id => db.user.findUnique({ where: { id } }),
  roleByName: name => db.role.findUnique({ where: { name } }),
  async publicUser(u) {
    const role = await db.role.findUnique({ where: { id: u.roleId } });
    const links = await db.rolePermission.findMany({ where: { roleId: u.roleId } });
    const perms = await db.permission.findMany({ where: { id: { in: links.map(l => l.permissionId) } } });
    const { id, fullName, email, memberId, institution, department, accountStatus, emailVerified } = u;
    return { id, fullName, email, memberId, institution, department, accountStatus, emailVerified, role: role.name, permissions: perms.map(p => p.name) };
  },
  revoke: (userId, exceptId) => db.session.deleteMany({ where: { userId, ...(exceptId && { id: { not: exceptId } }) } }),
  audit: (event, userId, ip) => db.auditLog.create({ data: { event, userId, ip } })
});
