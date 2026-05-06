import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createHealthHandler } from '../src/routes/health.routes.js';
import { createDatabase, closeDatabase } from '../src/db/sqlite.js';

describe('health handler', () => {
  let db;
  let env;

  beforeEach(() => {
    db = createDatabase({ dbPath: ':memory:' });
    env = {
      nodeEnv: 'test',
      port: 0,
      serviceName: 'union-management-backend',
      sqliteDbPath: ':memory:'
    };
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('returns service status when database is reachable', async () => {
    const handler = createHealthHandler();
    const next = vi.fn();
    const response = createMockResponse();
    const request = {
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('union-management-backend');
    expect(response.body.database).toBe('up');
    expect(response.body.environment).toBe('test');
    expect(typeof response.body.timestamp).toBe('string');
  });
});

function createMockResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}
