import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import type { PublicUser, UserRecord } from './types.ts';

const RUNTIME_JWT_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : RUNTIME_JWT_SECRET;
}

export interface JwtClaims {
  sub: string;
  email: string;
  role: 'candidate' | 'admin';
  name: string;
}

export interface AuthenticatedRequest extends Request {
  auth?: JwtClaims;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signAuthToken(user: Pick<UserRecord, 'id' | 'email' | 'role' | 'name'>): string {
  const claims: JwtClaims = {
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  };
  return jwt.sign(claims, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): JwtClaims | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
    if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.email !== 'string') {
      return null;
    }
    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role === 'admin' ? 'admin' : 'candidate',
      name: typeof decoded.name === 'string' ? decoded.name : 'Candidate',
    };
  } catch {
    return null;
  }
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    targetRole: user.targetRole,
    university: user.university,
    graduationYear: user.graduationYear,
    skills: user.skills,
    createdAt: user.createdAt,
  };
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const claims = verifyAuthToken(token);
  if (!claims) {
    res.status(401).json({ error: 'Session token is invalid or expired. Please sign in again.' });
    return;
  }
  req.auth = claims;
  next();
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const claims = verifyAuthToken(token);
    if (claims) {
      req.auth = claims;
    }
  }
  next();
}
