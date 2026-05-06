import { Router } from 'express';

import { memberAuthContext } from '../../middlewares/auth-context.js';
import {
  createCreateRewardRedemptionHandler,
  createGetRewardDetailHandler,
  createGetRewardRedemptionDetailHandler,
  createListRewardRedemptionsHandler,
  createListRewardsHandler
} from './rewards.handlers.js';

export function createRewardsRouter() {
  const router = Router();

  router.use(memberAuthContext);

  router.get('/rewards', createListRewardsHandler());
  router.get('/rewards/:rewardId', createGetRewardDetailHandler());
  router.post('/reward-redemptions', createCreateRewardRedemptionHandler());
  router.get('/reward-redemptions', createListRewardRedemptionsHandler());
  router.get('/reward-redemptions/:id', createGetRewardRedemptionDetailHandler());

  return router;
}
