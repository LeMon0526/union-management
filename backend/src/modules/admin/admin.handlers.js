import {
  approveActivityFeedback,
  approveRewardRedemption,
  createAdminActivityRecord,
  createAdminRewardRecord,
  exportAdminActivityRegistrations,
  getAdminActivityDetail,
  getAdminActivityPointsRules,
  getAdminActivityRegistrations,
  getAdminActivitySignins,
  getAdminRewardDetail,
  listAdminOperationLogs,
  getAdminRewardRedemptionDetail,
  getAdminActivityFeedbacks,
  getAdminFeedbackDetail,
  getAdminPointsLedger,
  getAdminPointsRules,
  listAdminActivities,
  listAdminRewards,
  listAdminRewardRedemptions,
  rejectActivityFeedback,
  rejectRewardRedemption,
  shipRewardRedemption,
  updateAdminActivityRecord,
  updateAdminRewardRecord,
  updateAdminActivityPointsRule,
  updateAdminPointsRule
} from './admin.service.js';

function encodeDownloadFilename(filename) {
  return `attachment; filename="registrations.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export function createListAdminActivitiesHandler() {
  return (req, res, next) => {
    try {
      const payload = listAdminActivities(req.app.locals.db, req.query);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createListAdminOperationLogsHandler() {
  return (req, res, next) => {
    try {
      const payload = listAdminOperationLogs(req.app.locals.db, req.query);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createCreateAdminActivityHandler() {
  return (req, res, next) => {
    try {
      const payload = createAdminActivityRecord(
        req.app.locals.db,
        req.user.id,
        req.body,
        req.app.locals.env
      );
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminActivityDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminActivityDetail(req.app.locals.db, req.params.activityId);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createUpdateAdminActivityHandler() {
  return (req, res, next) => {
    try {
      const payload = updateAdminActivityRecord(
        req.app.locals.db,
        req.user.id,
        req.params.activityId,
        req.body,
        req.app.locals.env
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminActivityFeedbacksHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminActivityFeedbacks(
        req.app.locals.db,
        req.params.activityId,
        req.query
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createListAdminRewardsHandler() {
  return (req, res, next) => {
    try {
      const payload = listAdminRewards(req.app.locals.db, req.query);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createCreateAdminRewardHandler() {
  return (req, res, next) => {
    try {
      const payload = createAdminRewardRecord(req.app.locals.db, req.user.id, req.body);
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminRewardDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminRewardDetail(req.app.locals.db, req.params.rewardId);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createUpdateAdminRewardHandler() {
  return (req, res, next) => {
    try {
      const payload = updateAdminRewardRecord(
        req.app.locals.db,
        req.user.id,
        req.params.rewardId,
        req.body
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminActivityRegistrationsHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminActivityRegistrations(
        req.app.locals.db,
        req.params.activityId,
        req.query
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createExportAdminActivityRegistrationsHandler() {
  return (req, res, next) => {
    try {
      const payload = exportAdminActivityRegistrations(
        req.app.locals.db,
        req.params.activityId,
        req.query,
        req.app.locals.env
      );

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', encodeDownloadFilename(payload.filename));
      res.status(200).send(payload.buffer);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminActivitySigninsHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminActivitySignins(
        req.app.locals.db,
        req.params.activityId,
        req.query
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminFeedbackDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminFeedbackDetail(req.app.locals.db, req.params.feedbackId);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createApproveActivityFeedbackHandler() {
  return (req, res, next) => {
    try {
      const payload = approveActivityFeedback(
        req.app.locals.db,
        req.user.id,
        req.params.feedbackId
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createRejectActivityFeedbackHandler() {
  return (req, res, next) => {
    try {
      const payload = rejectActivityFeedback(
        req.app.locals.db,
        req.user.id,
        req.params.feedbackId,
        req.body
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createListAdminRewardRedemptionsHandler() {
  return (req, res, next) => {
    try {
      const payload = listAdminRewardRedemptions(req.app.locals.db, req.query);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminRewardRedemptionDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminRewardRedemptionDetail(
        req.app.locals.db,
        req.params.id
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createApproveRewardRedemptionHandler() {
  return (req, res, next) => {
    try {
      const payload = approveRewardRedemption(
        req.app.locals.db,
        req.user.id,
        req.params.id
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createShipRewardRedemptionHandler() {
  return (req, res, next) => {
    try {
      const payload = shipRewardRedemption(
        req.app.locals.db,
        req.user.id,
        req.params.id,
        req.body
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createRejectRewardRedemptionHandler() {
  return (req, res, next) => {
    try {
      const payload = rejectRewardRedemption(
        req.app.locals.db,
        req.user.id,
        req.params.id,
        req.body
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminPointsRulesHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminPointsRules(req.app.locals.db);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createUpdateAdminPointsRuleHandler() {
  return (req, res, next) => {
    try {
      const payload = updateAdminPointsRule(
        req.app.locals.db,
        req.user.id,
        req.params.ruleCode,
        req.body
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminActivityPointsRulesHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminActivityPointsRules(
        req.app.locals.db,
        req.params.activityId
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createUpdateAdminActivityPointsRuleHandler() {
  return (req, res, next) => {
    try {
      const payload = updateAdminActivityPointsRule(
        req.app.locals.db,
        req.user.id,
        req.params.activityId,
        req.params.ruleCode,
        req.body
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetAdminPointsLedgerHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminPointsLedger(req.app.locals.db, req.query);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}
