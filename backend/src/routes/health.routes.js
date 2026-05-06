import { Router } from 'express';

import { pingDatabase } from '../db/sqlite.js';

export function createHealthHandler() {
  return (req, res, next) => {
    try {
      pingDatabase(req.app.locals.db);

      res.status(200).json({
        status: 'ok',
        service: req.app.locals.env.serviceName,
        database: 'up',
        environment: req.app.locals.env.nodeEnv,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };
}

export function createHealthRouter() {
  const router = Router();

  router.get('/health', createHealthHandler());

  return router;
}
