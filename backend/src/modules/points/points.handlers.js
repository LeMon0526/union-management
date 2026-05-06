import {
  getMemberPointsAccount,
  getMemberPointsLedger
} from './points.service.js';

export function createGetMemberPointsAccountHandler() {
  return (req, res, next) => {
    try {
      const payload = getMemberPointsAccount(req.app.locals.db, req.user.id);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}

export function createGetMemberPointsLedgerHandler() {
  return (req, res, next) => {
    try {
      const payload = getMemberPointsLedger(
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
