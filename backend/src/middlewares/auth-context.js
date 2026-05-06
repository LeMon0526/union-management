function parseUserId(req) {
  const rawUserId = req.get('x-user-id');
  const userId = Number.parseInt(rawUserId ?? '', 10);

  if (Number.isNaN(userId) || userId <= 0) {
    return null;
  }

  return userId;
}

export function memberAuthContext(req, res, next) {
  const userId = parseUserId(req);

  if (!userId) {
    res.status(401).json({
      message: 'Missing or invalid x-user-id header'
    });
    return;
  }

  req.user = {
    id: userId
  };

  next();
}

export function adminAuthContext(req, res, next) {
  const userId = parseUserId(req);

  if (!userId) {
    res.status(401).json({
      message: 'Missing or invalid x-user-id header'
    });
    return;
  }

  const db = req.app?.locals?.db;
  const roleRow = db
    ?.prepare(
      `
        SELECT r.code
        FROM user_role ur
        INNER JOIN role r
          ON r.id = ur.role_id
        WHERE ur.user_id = ?
        ORDER BY ur.id ASC
        LIMIT 1
      `
    )
    .get(userId);

  if (roleRow?.code !== 'admin') {
    res.status(403).json({
      message: 'Admin access required'
    });
    return;
  }

  req.user = {
    id: userId,
    role: 'admin'
  };

  next();
}
