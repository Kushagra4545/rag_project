import jwt from 'jsonwebtoken';

export function requireAuth(secret) {
  return (req, res, next) => {
    const match = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '');
    if (match) {
      try {
        req.userId = jwt.verify(match[1], secret, { algorithms: ['HS256'] }).sub;
      } catch {
        return res.status(401).json({ error: 'Session expired or invalid.' });
      }
      if (req.userId) return next();
    }
    res.status(401).json({ error: 'Sign in to continue.' });
  };
}
