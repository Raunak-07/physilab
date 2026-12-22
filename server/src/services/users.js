import { hashPassword, newToken } from '../utils/crypto.js';
import { fail } from '../utils/errors.js';
export function createUserService(repo, auth) {
  const { db } = repo;
  const find = async id => await repo.userById(id) ?? fail(404, 'User not found');
  const assigned = async facultyId => (await db.facultyStudent.findMany({ where: { facultyId } })).map(a => a.studentId);
  const notSelf = (actor, id) => { if (actor.id === id) fail(400, 'You cannot change your own access'); };
  return {
    async list(actor) {
      const where = actor.permissions.includes('users:read') ? {} : { id: { in: await assigned(actor.id) } };
      return Promise.all((await db.user.findMany({ where })).map(repo.publicUser));
    },
    async get(actor, id) {
      const allowed = actor.id === id || actor.permissions.includes('users:read') ||
        (actor.permissions.includes('students:read:assigned') && (await assigned(actor.id)).includes(id));
      if (!allowed) fail(403, 'Forbidden');
      return repo.publicUser(await find(id));
    },
    async create({ role, ...d }) {
      if (await repo.userByEmail(d.email)) fail(409, 'Email already in use');
      const u = await db.user.create({ data: { ...d, roleId: (await repo.roleByName(role)).id, passwordHash: await hashPassword(newToken()), accountStatus: 'ACTIVE', emailVerified: true } });
      await auth.issueLink(u, 'passwordResetToken', 'reset', 86_400_000, 'Set your password');
      return repo.publicUser(u);
    },
    async setRole(actor, id, { role }) {
      notSelf(actor, id); await find(id);
      const u = await db.user.update({ where: { id }, data: { roleId: (await repo.roleByName(role)).id } });
      await db.facultyStudent.deleteMany({ where: { facultyId: id } });
      await db.facultyStudent.deleteMany({ where: { studentId: id } });
      await repo.revoke(id);
      return repo.publicUser(u);
    },
    async setStatus(actor, id, { status }) {
      notSelf(actor, id);
      const u = await find(id);
      if (status === 'ACTIVE' && !u.emailVerified) fail(400, 'Email is not verified');
      const next = await db.user.update({ where: { id }, data: { accountStatus: status } });
      if (status !== 'ACTIVE') await repo.revoke(id);
      return repo.publicUser(next);
    },
    async assign(studentId, { facultyId }) {
      const [s, f] = await Promise.all([find(studentId), find(facultyId)].map(p => p.then(repo.publicUser)));
      if (s.role !== 'STUDENT' || f.role !== 'FACULTY') fail(400, 'Assign a student to a faculty member');
      if (!(await assigned(facultyId)).includes(studentId)) await db.facultyStudent.create({ data: { facultyId, studentId } });
    },
    async setPermissions(name, { permissions }) {
      if (name === 'ADMIN') fail(400, 'Admin permissions are fixed');
      const role = await repo.roleByName(name) ?? fail(404, 'Role not found');
      const found = await db.permission.findMany({ where: { name: { in: permissions } } });
      const reserved = ['users:read', 'users:manage', 'roles:manage', 'audit:read'];
      if (found.length !== new Set(permissions).size || permissions.some(p => reserved.includes(p))) fail(400, 'Permission not allowed');
      await db.rolePermission.deleteMany({ where: { roleId: role.id } });
      for (const p of found) await db.rolePermission.create({ data: { roleId: role.id, permissionId: p.id } });
    },
    audit: () => db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
  };
}
