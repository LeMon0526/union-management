import { uploadCommonFile } from './uploads.service.js';

export function createUploadCommonFileHandler() {
  return (req, res, next) => {
    try {
      const payload = uploadCommonFile(req.app.locals.db, req.user.id, req.body);
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };
}
