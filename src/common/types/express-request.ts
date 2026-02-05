import { Request } from 'express';

declare module 'express' {
  interface Request {
    user?: {
      id: string;
      email?: string;
      
      // ajoute ici d’autres champs si besoin
    };
    auditIp?: string;
  }
}
