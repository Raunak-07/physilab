import { guard } from '../errors.ts';
export type Page = { page?: number; size?: number; orderBy?: object };
export class Repository {
  protected db: any;
  protected model: string;
  constructor(db: any, model: string) { this.db = db; this.model = model; }
  protected run<T = any>(method: string, args: object): Promise<T> { return guard(() => this.db[this.model][method](args)); }
  one(where: object) { return this.run('findFirst', { where }); }
  list(where: object = {}, { page, size, orderBy }: Page = {}) {
    const take = size && Math.min(Math.max(size, 1), 100);
    return this.run<any[]>('findMany', { where, ...(orderBy && { orderBy }), ...(take && { take, skip: (Math.max(page ?? 1, 1) - 1) * take }) });
  }
  add(data: object) { return this.run('create', { data }); }
  async change(where: object, data: object) { return (await this.run('updateMany', { where, data })).count as number; }
  remove(where: object) { return this.run('deleteMany', { where }); }
}
