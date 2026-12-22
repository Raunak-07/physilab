import { DEFAULTS } from '../utils/permissions.js';
import { hashPassword } from '../utils/crypto.js';
import { password } from '../validators/index.js';

export async function seed(db, env) {
  for (const [name, list] of Object.entries(DEFAULTS)) {
    let role = await db.role.findUnique({ where: { name } });
    const fresh = !role;
    role ??= await db.role.create({ data: { name, description: name.toLowerCase() } });
    for (const p of list) {
      const perm = await db.permission.upsert({ where: { name: p }, update: {}, create: { name: p, description: p } });
      if (fresh) await db.rolePermission.create({ data: { roleId: role.id, permissionId: perm.id } });
    }
  }
  const email = env.ADMIN_EMAIL?.toLowerCase();
  if (!email || await db.user.findUnique({ where: { email } })) return;
  password.parse(env.ADMIN_PASSWORD);
  const role = await db.role.findUnique({ where: { name: 'ADMIN' } });
  await db.user.create({ data: { email, fullName: 'Administrator', passwordHash: await hashPassword(env.ADMIN_PASSWORD), roleId: role.id, accountStatus: 'ACTIVE', emailVerified: true, memberId: 'ADMIN', institution: '-', department: '-' } });
}
