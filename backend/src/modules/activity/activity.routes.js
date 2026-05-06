import { Router } from 'express';

import { memberAuthContext } from '../../middlewares/auth-context.js';
import {
  createCancelMemberActivityRegistrationHandler,
  createGetMemberActivityDetailHandler,
  createGetMemberActivityFeedbackHandler,
  createListMemberActivitiesHandler,
  createListMyActivitiesHandler,
  createRegisterMemberActivityHandler,
  createResubmitMemberActivityFeedbackHandler,
  createSigninMemberActivityHandler,
  createSubmitMemberActivityFeedbackHandler
} from './activity.handlers.js';

export function createActivityRouter() {
  const router = Router();

  router.use(memberAuthContext);

  router.get('/activities', createListMemberActivitiesHandler());
  router.get('/activities/:activityId', createGetMemberActivityDetailHandler());
  router.get('/activities/:activityId/feedback', createGetMemberActivityFeedbackHandler());
  router.post('/activities/:activityId/registrations', createRegisterMemberActivityHandler());
  router.delete(
    '/activities/:activityId/registrations',
    createCancelMemberActivityRegistrationHandler()
  );
  router.post('/activities/:activityId/signins', createSigninMemberActivityHandler());
  router.post('/activities/:activityId/feedback', createSubmitMemberActivityFeedbackHandler());
  router.post('/activities/:activityId/feedback/resubmit', createResubmitMemberActivityFeedbackHandler());
  router.get('/my-activities', createListMyActivitiesHandler());

  return router;
}
