import request from 'supertest';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { createApp } from '../src/app.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('common uploads api', () => {
  let app;
  let db;

  beforeEach(() => {
    db = createSeededTestDatabase();
    app = createApp({
      db,
      env: {
        nodeEnv: 'test',
        serviceName: 'union-management-backend'
      }
    });
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('uploads a feedback image and creates a file asset', async () => {
    const response = await request(app)
      .post('/api/common/uploads')
      .set('x-user-id', '4')
      .send({
        bizType: 'feedback_image',
        fileName: '现场照片.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1024,
        dataUrl: 'data:image/jpeg;base64,aW1hZ2U='
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      fileName: '现场照片.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      url: 'data:image/jpeg;base64,aW1hZ2U='
    });
    expect(response.body.fileId).toEqual(expect.any(Number));

    const asset = db
      .prepare(
        `
          SELECT object_key, mime_type, file_size, uploaded_by
          FROM file_asset
          WHERE id = ?
        `
      )
      .get(response.body.fileId);

    expect(asset).toMatchObject({
      mime_type: 'image/jpeg',
      file_size: 1024,
      uploaded_by: 4
    });
    expect(asset.object_key).toContain('feedback_image/');
  });

  test('rejects an oversized feedback image', async () => {
    const response = await request(app)
      .post('/api/common/uploads')
      .set('x-user-id', '4')
      .send({
        bizType: 'feedback_image',
        fileName: 'too-large.jpg',
        mimeType: 'image/jpeg',
        fileSize: 5 * 1024 * 1024 + 1,
        dataUrl: 'data:image/jpeg;base64,aW1hZ2U='
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Feedback image must be 5MB or smaller');
  });

  test('rejects non-image uploads for feedback images', async () => {
    const response = await request(app)
      .post('/api/common/uploads')
      .set('x-user-id', '4')
      .send({
        bizType: 'feedback_image',
        fileName: 'clip.mp4',
        mimeType: 'video/mp4',
        fileSize: 1024,
        dataUrl: 'data:video/mp4;base64,dmldGVv'
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Feedback upload only supports images for now');
  });
});
