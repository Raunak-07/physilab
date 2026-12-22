import { Repository } from './base.ts';
export class RoleRepository extends Repository {
  constructor(db: any) { super(db, 'role'); }
  byName(name: string) { return this.one({ name }); }
}
export class NotificationRepository extends Repository {
  constructor(db: any) { super(db, 'notification'); }
  forUser(userId: string, page = 1) { return this.list({ userId }, { page, size: 30, orderBy: { createdAt: 'desc' } }); }
}
export class ActivityRepository extends Repository {
  constructor(db: any) { super(db, 'auditLog'); }
  forUser(userId: string, page = 1) { return this.list({ userId }, { page, size: 50, orderBy: { createdAt: 'desc' } }); }
}
