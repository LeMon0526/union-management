import express from 'express';

import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { registerRoutes } from './routes/index.js';

export function createApp({ db, env }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.locals.db = db;
  app.locals.env = env;

  registerRoutes(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
