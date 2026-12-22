import type { DataAccess, Notifier } from '../application/interfaces/index.ts';
export const createNotifier = (data: DataAccess, mail: (to: string, s: string, t: string) => Promise<unknown>): Notifier => ({
  async notify(userId, type, message) {
    // A failed notification must never undo the work that triggered it.
    try {
      await data.notification.add({ userId, type, message, createdAt: new Date() });
      const u = await data.user.one({ id: userId });
      if (u) void mail(u.email, 'Virtual Physics Lab', message).catch(() => console.error('notification mail failed'));
    } catch { console.error('notification failed'); }
  }
});
