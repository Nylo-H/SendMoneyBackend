// src/common/interfaces/request-with-user.interface.ts
import type { Request } from 'express';

export interface UserPayload {
  id: string;
  email?: string;
  
}

export interface RequestWithUser extends Request {
  user: UserPayload;
  auditIp?: string;
}
