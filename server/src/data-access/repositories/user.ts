import { Repository } from './base.ts';
export class UserRepository extends Repository {
  constructor(db: any) { super(db, 'user'); }
  byId(id: string) { return this.one({ id }); }
  byEmail(email: string) { return this.one({ email: email.toLowerCase() }); }
  byRole(roleId: number, page = 1) { return this.list({ roleId }, { page, size: 50, orderBy: { createdAt: 'desc' } }); }
  updateProfile(id: string, data: { fullName?: string; department?: string; institution?: string; memberId?: string }) { return this.run('update', { where: { id }, data }); }
  setStatus(id: string, accountStatus: 'ACTIVE' | 'DEACTIVATED') { return this.change({ id }, { accountStatus }); }
}
