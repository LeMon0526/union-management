import { Router } from 'express';

import { memberAuthContext } from '../../middlewares/auth-context.js';
import { createUploadCommonFileHandler } from './uploads.handlers.js';

export function createUploadsRouter() {
  const router = Router();

  router.use(memberAuthContext);
  router.post('/uploads', createUploadCommonFileHandler());

  return router;
}
