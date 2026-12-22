import { hashPassword, verifyPassword, newToken, sha } from '../utils/crypto.js';
import { fail } from '../utils/errors.js';
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const after = ms => new Date(Date.now() + ms);

export function createAuthService(repo, mail, origin) {
  const { db } = repo;
  const dummy = hashPassword(newToken());
  const send = (to, subject, text) => { mail(to, subject, text).catch(e => console.error('mail failed', e.message)); };

  async function issueLink(user, table, path, ttl, subject) {
    const token = newToken();
    await db[table].deleteMany({ where: { userId: user.id } });
    await db[table].create({ data: { userId: user.id, tokenHash: sha(token), expiresAt: after(ttl) } });
    send(user.email, subject, `${origin}/${path}#token=${token}`);
  }
  async function consume(table, token) {
    const where = { tokenHash: sha(token), usedAt: null, expiresAt: { gt: new Date() } };
    const row = await db[table].findFirst({ where });
    if (!row || !(await db[table].updateMany({ where, data: { usedAt: new Date() } })).count) fail(400, 'This link is invalid or has expired');
    return repo.userById(row.userId);
  }
  const tokens = () => {
    const access = newToken(), refresh = newToken();
    return { access, refresh, data: { tokenHash: sha(access), refreshHash: sha(refresh), expiresAt: after(15 * MIN) } };
  };

  return {
    issueLink,
    async register({ password, confirmPassword, role, ...d }, ip) {
      const passwordHash = await hashPassword(password);
      if (await repo.userByEmail(d.email)) return send(d.email, 'Account already exists', `Sign in or reset your password at ${origin}/login`);
      let user;
      try {
        user = await db.user.create({ data: { ...d, passwordHash, roleId: (await repo.roleByName(role)).id, accountStatus: 'PENDING_VERIFICATION' } });
      } catch (e) { if (e.code === 'P2002') return; throw e; }
      await repo.audit('REGISTER', user.id, ip);
      await issueLink(user, 'verificationToken', 'verify', DAY, 'Verify your email');
    },
    async resend({ email }) {
      const u = await repo.userByEmail(email);
      if (u && !u.emailVerified) await issueLink(u, 'verificationToken', 'verify', DAY, 'Verify your email');
    },
    async verify({ token }, ip) {
      const u = await consume('verificationToken', token);
      const role = await db.role.findUnique({ where: { id: u.roleId } });
      // Faculty need admin approval, so nobody can grant themselves faculty access.
      const accountStatus = u.accountStatus !== 'PENDING_VERIFICATION' ? u.accountStatus : role.name === 'FACULTY' ? 'PENDING_APPROVAL' : 'ACTIVE';
      await db.user.update({ where: { id: u.id }, data: { emailVerified: true, accountStatus } });
      await repo.audit('EMAIL_VERIFIED', u.id, ip);
    },
    async login({ email, password, remember }, ip) {
      const u = await repo.userByEmail(email);
      const locked = u?.lockedUntil > new Date();
      const ok = await verifyPassword(u && !locked ? u.passwordHash : await dummy, password);
      if (!u || locked || !ok) {
        if (u && !locked) {
          const n = (await db.user.update({ where: { id: u.id }, data: { failedLogins: { increment: 1 } } })).failedLogins;
          if (n >= 5) await db.user.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: after(15 * MIN) } });
        }
        await repo.audit('LOGIN_FAILED', u?.id, ip);
        fail(401, 'Invalid email or password, or the account is temporarily locked');
      }
      if (u.accountStatus !== 'ACTIVE') fail(403, { PENDING_VERIFICATION: 'Verify your email first', PENDING_APPROVAL: 'Awaiting administrator approval' }[u.accountStatus] ?? 'This account is deactivated');
      await db.user.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: null } });
      const t = tokens();
      await db.session.create({ data: { ...t.data, userId: u.id, remember, refreshUntil: after(remember ? 30 * DAY : 8 * HOUR) } });
      await repo.audit('LOGIN', u.id, ip);
      return { ...t, remember, user: await repo.publicUser(u) };
    },
    async refresh(token, ip) {
      if (!token) fail(401, 'Session expired');
      const hash = sha(token);
      const s = await db.session.findFirst({ where: { refreshHash: hash } });
      if (!s) {
        const reused = await db.session.findFirst({ where: { prevRefreshHash: hash } });
        if (reused) { await db.session.deleteMany({ where: { id: reused.id } }); await repo.audit('REFRESH_REUSE', reused.userId, ip); }
        fail(401, 'Session expired');
      }
      const u = await repo.userById(s.userId);
      if (s.refreshUntil < new Date() || u?.accountStatus !== 'ACTIVE') fail(401, 'Session expired');
      const t = tokens();
      const r = await db.session.updateMany({ where: { id: s.id, refreshHash: hash }, data: { ...t.data, prevRefreshHash: hash } });
      if (!r.count) fail(401, 'Session expired');
      return { ...t, remember: s.remember };
    },
    async forgot({ email }, ip) {
      const u = await repo.userByEmail(email);
      if (!u || u.accountStatus === 'DEACTIVATED') return;
      await issueLink(u, 'passwordResetToken', 'reset', HOUR, 'Reset your password');
      await repo.audit('RESET_REQUESTED', u.id, ip);
    },
    async reset({ token, password }, ip) {
      const u = await consume('passwordResetToken', token);
      await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null } });
      await repo.revoke(u.id);
      await repo.audit('PASSWORD_RESET', u.id, ip);
    },
    async change(user, sessionId, { currentPassword, password }, ip) {
      if (!await verifyPassword(user.passwordHash, currentPassword)) fail(400, 'Current password is incorrect');
      await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
      await repo.revoke(user.id, sessionId);
      await db.passwordResetToken.deleteMany({ where: { userId: user.id } });
      await repo.audit('PASSWORD_CHANGED', user.id, ip);
    }
  };
}
