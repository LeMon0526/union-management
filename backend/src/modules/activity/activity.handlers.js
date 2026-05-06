import {
  cancelMemberActivityRegistration,
  getMemberActivityFeedback,
  getMemberActivityDetail,
  listMemberActivities,
  listMyActivities,
  registerMemberActivity,
  resubmitMemberActivityFeedback,
  signinMemberActivity,
  submitMemberActivityFeedback
} from './activity.service.js';

export function createListMemberActivitiesHandler() {
  return (req, res, next) => {
    try {
      const payload = listMemberActivities(req.app.locals.db, req.user.id, req.query);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createListMyActivitiesHandler() {
  return (req, res, next) => {
    try {
      const payload = listMyActivities(req.app.locals.db, req.user.id, req.query);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetMemberActivityDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getMemberActivityDetail(
        req.app.locals.db,
        req.user.id,
        req.params.activityId,
        { now: req.app.locals.env.now }
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createRegisterMemberActivityHandler() {
  return (req, res, next) => {
    try {
      const payload = registerMemberActivity(
        req.app.locals.db,
        req.user.id,
        req.params.activityId
      );
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createCancelMemberActivityRegistrationHandler() {
  return (req, res, next) => {
    try {
      const payload = cancelMemberActivityRegistration(
        req.app.locals.db,
        req.user.id,
        req.params.activityId
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createSigninMemberActivityHandler() {
  return (req, res, next) => {
    try {
      const payload = signinMemberActivity(
        req.app.locals.db,
        req.user.id,
        req.params.activityId,
        req.body,
        { now: req.app.locals.env.now }
      );
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createSubmitMemberActivityFeedbackHandler() {
  return (req, res, next) => {
    try {
      const payload = submitMemberActivityFeedback(
        req.app.locals.db,
        req.user.id,
        req.params.activityId,
        req.body
      );
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetMemberActivityFeedbackHandler() {
  return (req, res, next) => {
    try {
      const payload = getMemberActivityFeedback(
        req.app.locals.db,
        req.user.id,
        req.params.activityId
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createResubmitMemberActivityFeedbackHandler() {
  return (req, res, next) => {
    try {
      const payload = resubmitMemberActivityFeedback(
        req.app.locals.db,
        req.user.id,
        req.params.activityId,
        req.body
      );
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}
