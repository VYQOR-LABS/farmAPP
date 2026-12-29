import type { Role, User } from './types';

export function roleHome(role: Role): string {
  if (role === 'DRIVER') return '/driver';
  if (role === 'SACCO') return '/sacco';
  return '/owner';
}

export function canAccessRole(user: User | null, role: Role): boolean {
  return Boolean(user && user.role === role);
}

export function ownerIsUsable(user: User): boolean {
  const isOwner = user.role === 'TRACTOR_OWNER' || user.role === 'OWNER';
  return !isOwner || user.ownerStatus === 'APPROVED' || user.status === 'active';
}
