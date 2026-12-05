import type { UserRole, UserStatus } from '@prisma/client';

export interface AuthContextUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  role: UserRole;
  status: UserStatus;
}

export interface RequestMetadata {
  ipAddress: string | null;
  userAgent: string | null;
}

declare module 'express-serve-static-core' {
  interface Request {
    authUser?: AuthContextUser;
    sessionId?: string;
  }
}
