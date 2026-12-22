import { Repository } from './base.ts';
import { view } from '../../config/experiments.ts';
export class ExperimentRepository extends Repository {
  constructor(db: any) { super(db, 'experiment'); }
  // Built-in definitions, overlaid with the text an administrator has edited.
  async details(id: string) { return { ...view(id), ...(await this.one({ id }))?.content }; }
  async save(id: string, changes: object) {
    const content = { ...(await this.one({ id }))?.content, ...changes };
    await this.run('upsert', { where: { id }, update: { content }, create: { id, content } });
    return this.details(id);
  }
}
