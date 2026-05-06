import {
  createRewardRedemptionRequest,
  getRewardRedemptionDetail,
  getRewardDetail,
  listRewardRedemptions,
  listRewards
} from './rewards.service.js';

export function createListRewardsHandler() {
  return (req, res, next) => {
    try {
      const payload = listRewards(req.app.locals.db, req.user.id, req.query, {
        now: req.app.locals.env.now
      });
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetRewardDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getRewardDetail(
        req.app.locals.db,
        req.user.id,
        req.params.rewardId,
        { now: req.app.locals.env.now }
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createCreateRewardRedemptionHandler() {
  return (req, res, next) => {
    try {
      const payload = createRewardRedemptionRequest(
        req.app.locals.db,
        req.user.id,
        req.body,
        { now: req.app.locals.env.now }
      );
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createListRewardRedemptionsHandler() {
  return (req, res, next) => {
    try {
      const payload = listRewardRedemptions(
        req.app.locals.db,
        req.user.id,
        req.query
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetRewardRedemptionDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getRewardRedemptionDetail(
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
