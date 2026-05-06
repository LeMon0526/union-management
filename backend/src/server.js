import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { closeDatabase, createDatabase } from './db/sqlite.js';

const env = getEnv();
const db = createDatabase({ dbPath: env.sqliteDbPath });
const app = createApp({ db, env });

const server = app.listen(env.port, () => {
  console.log(
    `[server] ${env.serviceName} listening on http://localhost:${env.port}`
  );
});

function shutdown(signal) {
  console.log(`[server] received ${signal}, shutting down`);

  server.close(() => {
    closeDatabase(db);
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
