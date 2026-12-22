import { z } from 'zod';
export const password = z.string().min(10, 'Use at least 10 characters').max(128)
  .regex(/[a-z]/, 'Add a lowercase letter').regex(/[A-Z]/, 'Add an uppercase letter').regex(/\d/, 'Add a number');
const email = z.string().trim().toLowerCase().email().max(254);
const text = z.string().trim().min(2).max(120);
const token = z.string().min(20).max(200);
const profile = { fullName: text, email, memberId: text, institution: text, department: text };
export const register = z.object({ ...profile, password, confirmPassword: z.string(), role: z.enum(['STUDENT', 'FACULTY']) })
  .refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match' });
export const login = z.object({ email, password: z.string().min(1).max(128), remember: z.boolean().default(false) });
export const emailOnly = z.object({ email });
export const tokenOnly = z.object({ token });
export const reset = z.object({ token, password });
export const change = z.object({ currentPassword: z.string().max(128), password });
export const createUser = z.object({ ...profile, role: z.enum(['STUDENT', 'FACULTY', 'ADMIN']) });
export const role = z.object({ role: z.enum(['STUDENT', 'FACULTY', 'ADMIN']) });
export const status = z.object({ status: z.enum(['ACTIVE', 'DEACTIVATED']) });
export const assign = z.object({ facultyId: z.string().uuid() });
export const permissions = z.object({ permissions: z.array(z.string().max(60)).max(50) });
