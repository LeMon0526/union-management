import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as XLSX from 'xlsx';

import { createExportAdminActivityRegistrationsHandler } from '../src/modules/admin/admin.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('admin registration export handler', () => {
  let db;

  beforeEach(() => {
    db = createSeededTestDatabase();
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('exports filtered activity registrations as an xlsx attachment', () => {
    const handler = createExportAdminActivityRegistrationsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '1'
      },
      query: {
        keyword: '张三'
      },
      app: {
        locals: {
          db,
          env: {
            now: '2026-04-01T10:11:12+08:00'
          }
        }
      }
    });

    handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.headers['Content-Type']).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    expect(response.headers['Content-Disposition']).toContain(
      encodeURIComponent('春季健步行-报名名单-202604011011.xlsx')
    );
    expect(response.body).toBeInstanceOf(Buffer);
    const workbook = XLSX.read(response.body);
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets['报名名单']);

    expect(rows).toEqual([
      expect.objectContaining({
        姓名: '张三',
        电话: '13900000002',
        身份证: '310101199001010022'
      })
    ]);
  });
});

function createAdminRequest(overrides = {}) {
  return {
    params: {},
    query: {},
    body: {},
    user: {
      id: 1,
      role: 'admin'
    },
    app: {
      locals: {}
    },
    ...overrides
  };
}

function createMockResponse() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    }
  };
}
