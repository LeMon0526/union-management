import { Router } from 'express';

import { memberAuthContext } from '../../middlewares/auth-context.js';
import {
  createGetMemberPointsAccountHandler,
  createGetMemberPointsLedgerHandler
} from './points.handlers.js';

export function createPointsRouter() {
  const router = Router();

  router.use(memberAuthContext);

  router.get('/points/account', createGetMemberPointsAccountHandler());
  router.get('/points/ledger', createGetMemberPointsLedgerHandler());

  return router;
}
