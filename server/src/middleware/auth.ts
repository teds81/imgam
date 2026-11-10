import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
export interface AuthRequest extends Request {
  user?: { id: number; role: string; email: string };
}
export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Authentification requise.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'development-secret') as any;
    next();
  } catch {
    return res.status(401).json({ message: 'Session invalide ou expirée.' });
  }
}
export function allowRoles(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role))
      return res.status(403).json({ message: 'Accès non autorisé.' });
    next();
  };
}
