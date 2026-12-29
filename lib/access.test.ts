import { describe, expect, it } from 'vitest';
import { canAccessRole, ownerIsUsable, roleHome } from './access';
import type { User } from './types';

const driver = { id: '1', role: 'DRIVER', name: 'Amina', phone: '254700000001' } satisfies User;

describe('role access', () => {
  it('maps each role to its home', () => {
    expect(roleHome('DRIVER')).toBe('/driver');
    expect(roleHome('SACCO')).toBe('/sacco');
    expect(roleHome('OWNER')).toBe('/owner');
  });

  it('allows only the matching role', () => {
    expect(canAccessRole(driver, 'DRIVER')).toBe(true);
    expect(canAccessRole(driver, 'OWNER')).toBe(false);
  });

  it('blocks pending owners', () => {
    expect(ownerIsUsable({ ...driver, role: 'OWNER', ownerStatus: 'PENDING' })).toBe(false);
  });
});
