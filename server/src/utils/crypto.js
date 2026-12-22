import argon2 from 'argon2';
import { randomBytes, createHash } from 'node:crypto';
export const hashPassword = p => argon2.hash(p, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const verifyPassword = (h, p) => argon2.verify(h, p);
export const newToken = () => randomBytes(32).toString('base64url');
export const sha = t => createHash('sha256').update(String(t)).digest('hex');
