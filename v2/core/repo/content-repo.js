/*
 * ContentRepository: the shared curriculum and app-wide rules. Every user reads the same object.
 * Learners can only read. Writing (drafts, approval, app settings) is for admins and is not
 * available in local file mode yet.
 */
import { buildCatalog, sourceFrom } from '../content.js';

export function createFileContentRepo({ globals, config, overlay = {} }) {
  const catalog = buildCatalog(sourceFrom(globals), overlay);
  Object.freeze(catalog);
  const settings = Object.freeze({ exam: config['jlpt-n4-exam'], status: config.status, planner: config.planner });
  const adminOnly = name => async user => {
    if (!user || user.role !== 'admin') throw new Error(`${name}: admin only`);
    throw new Error(`${name}: content editing is not available in local file mode yet`);
  };
  return {
    mode: 'files',
    getCatalog: () => catalog,
    getAppSettings: () => settings,
    saveDraft: adminOnly('saveDraft'),
    approve: adminOnly('approve'),
    saveAppSettings: adminOnly('saveAppSettings')
  };
}
