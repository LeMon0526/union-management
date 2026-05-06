import { createHealthRouter } from './health.routes.js';
import { createActivityRouter } from '../modules/activity/activity.routes.js';
import { createPointsRouter } from '../modules/points/points.routes.js';
import { createRewardsRouter } from '../modules/rewards/rewards.routes.js';
import { createAdminRouter } from '../modules/admin/admin.routes.js';

export function registerRoutes(app) {
  app.use('/api', createHealthRouter());
  app.use('/api/member', createActivityRouter());
  app.use('/api/member', createPointsRouter());
  app.use('/api/member', createRewardsRouter());
  app.use('/api/admin', createAdminRouter());
}
