export const PERMISSIONS = {
  ROLE: ['create', 'update', 'delete'],
  USER: ['create', 'read', 'update', 'delete'],
  SUBSCRIPTION: [
    'create',
    'read',
    'update',
    'delete',
    'activate',
    'deactivate',
  ],
  SEMI_SUBSCRIPTION: [
    'create',
    'read',
    'update',
    'delete',
    'activate',
    'deactivate',
  ],
  DEPARTMENT: ['create', 'read', 'update', 'delete', 'activate', 'deactivate'],
  PROMOTION: ['create', 'read', 'update', 'delete', 'activate', 'deactivate'],
  ADMIN: [
    'create',
    'read',
    'update',
    'delete',
    'activate',
    'deactivate',
    'validatestatusKYC',
  ],
} as const;

// Génération automatique d’un tableau plat
export const ALL_PERMISSIONS = Object.entries(PERMISSIONS).flatMap(
  ([ressource, actions]) =>
    actions.map((action) => ({ resource: ressource.toLowerCase(), action })),
);
