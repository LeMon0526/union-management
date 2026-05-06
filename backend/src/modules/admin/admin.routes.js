import { Router } from 'express';

import { adminAuthContext } from '../../middlewares/auth-context.js';
import {
  createApproveRewardRedemptionHandler,
  createApproveActivityFeedbackHandler,
  createCreateAdminActivityHandler,
  createCreateAdminRewardHandler,
  createExportAdminActivityRegistrationsHandler,
  createGetAdminActivityDetailHandler,
  createGetAdminActivityPointsRulesHandler,
  createGetAdminActivityFeedbacksHandler,
  createGetAdminActivityRegistrationsHandler,
  createGetAdminActivitySigninsHandler,
  createGetAdminFeedbackDetailHandler,
  createGetAdminRewardDetailHandler,
  createListAdminOperationLogsHandler,
  createGetAdminPointsLedgerHandler,
  createGetAdminPointsRulesHandler,
  createGetAdminRewardRedemptionDetailHandler,
  createListAdminRewardsHandler,
  createListAdminRewardRedemptionsHandler,
  createListAdminActivitiesHandler,
  createRejectActivityFeedbackHandler,
  createRejectRewardRedemptionHandler,
  createShipRewardRedemptionHandler,
  createUpdateAdminActivityHandler,
  createUpdateAdminRewardHandler,
  createUpdateAdminActivityPointsRuleHandler,
  createUpdateAdminPointsRuleHandler
} from './admin.handlers.js';

export function createAdminRouter() {
  const router = Router();

  router.use(adminAuthContext);

  router.get('/activities', createListAdminActivitiesHandler());
  router.get('/operation-logs', createListAdminOperationLogsHandler());
  router.post('/activities', createCreateAdminActivityHandler());
  router.get('/activities/:activityId', createGetAdminActivityDetailHandler());
  router.put('/activities/:activityId', createUpdateAdminActivityHandler());
  router.get(
    '/activities/:activityId/registrations/export',
    createExportAdminActivityRegistrationsHandler()
  );
  router.get('/activities/:activityId/registrations', createGetAdminActivityRegistrationsHandler());
  router.get('/activities/:activityId/signins', createGetAdminActivitySigninsHandler());
  router.get('/activities/:activityId/feedbacks', createGetAdminActivityFeedbacksHandler());
  router.get('/feedbacks/:feedbackId', createGetAdminFeedbackDetailHandler());
  router.post('/feedbacks/:feedbackId/approve', createApproveActivityFeedbackHandler());
  router.post('/feedbacks/:feedbackId/reject', createRejectActivityFeedbackHandler());
  router.get('/reward-redemptions', createListAdminRewardRedemptionsHandler());
  router.get('/reward-redemptions/:id', createGetAdminRewardRedemptionDetailHandler());
  router.post('/reward-redemptions/:id/approve', createApproveRewardRedemptionHandler());
  router.post('/reward-redemptions/:id/ship', createShipRewardRedemptionHandler());
  router.post('/reward-redemptions/:id/reject', createRejectRewardRedemptionHandler());
  router.get('/points/rules', createGetAdminPointsRulesHandler());
  router.put('/points/rules/:ruleCode', createUpdateAdminPointsRuleHandler());
  router.get('/activities/:activityId/points-rules', createGetAdminActivityPointsRulesHandler());
  router.put(
    '/activities/:activityId/points-rules/:ruleCode',
    createUpdateAdminActivityPointsRuleHandler()
  );
  router.get('/points/ledger', createGetAdminPointsLedgerHandler());
  router.get('/rewards', createListAdminRewardsHandler());
  router.post('/rewards', createCreateAdminRewardHandler());
  router.get('/rewards/:rewardId', createGetAdminRewardDetailHandler());
  router.put('/rewards/:rewardId', createUpdateAdminRewardHandler());

  return router;
}
