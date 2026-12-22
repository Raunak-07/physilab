export function authController(auth, repo, secure) {
  const base = { httpOnly: true, sameSite: 'strict', secure };
  const set = (res, t) => {
    res.cookie('access', t.access, { ...base, path: '/api', maxAge: 15 * 60_000 });
    res.cookie('refresh', t.refresh, { ...base, path: '/api/auth', ...(t.remember && { maxAge: 30 * 86_400_000 }) });
  };
  const clear = res => { res.clearCookie('access', { ...base, path: '/api' }); res.clearCookie('refresh', { ...base, path: '/api/auth' }); };
  const msg = (res, message, code = 200) => res.status(code).json({ message });
  return {
    register: async (q, r) => { await auth.register(q.body, q.ip); msg(r, 'Check your email to continue', 202); },
    login: async (q, r) => { const t = await auth.login(q.body, q.ip); set(r, t); r.json({ user: t.user }); },
    refresh: async (q, r) => { set(r, await auth.refresh(q.cookies.refresh, q.ip)); msg(r, 'Refreshed'); },
    logout: async (q, r) => { await repo.db.session.deleteMany({ where: { id: q.sessionId } }); await repo.audit('LOGOUT', q.user.id, q.ip); clear(r); msg(r, 'Signed out'); },
    logoutAll: async (q, r) => { await repo.revoke(q.user.id); await repo.audit('LOGOUT_ALL', q.user.id, q.ip); clear(r); msg(r, 'Signed out everywhere'); },
    forgot: async (q, r) => { await auth.forgot(q.body, q.ip); msg(r, 'If the account exists, a link has been sent', 202); },
    resend: async (q, r) => { await auth.resend(q.body); msg(r, 'If verification is pending, a link has been sent', 202); },
    reset: async (q, r) => { await auth.reset(q.body, q.ip); clear(r); msg(r, 'Password updated. Sign in.'); },
    verify: async (q, r) => { await auth.verify(q.body, q.ip); msg(r, 'Email verified'); },
    change: async (q, r) => { await auth.change(q.account, q.sessionId, q.body, q.ip); msg(r, 'Password changed'); },
    me: (q, r) => r.json({ user: q.user })
  };
}
