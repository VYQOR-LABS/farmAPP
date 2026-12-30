import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockFarmApiClient } from './mock';

async function settle<T>(operation: Promise<T>): Promise<T> {
  await vi.runAllTimersAsync();
  return operation;
}

async function expectStatus(operation: Promise<unknown>, status: number) {
  const assertion = expect(operation).rejects.toMatchObject({ status });
  await vi.runAllTimersAsync();
  await assertion;
}

describe('SACCO owner management', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('scopes owner actions and enforces approval, account status, and deletion rules', async () => {
    vi.useFakeTimers();
    const api = new MockFarmApiClient();
    const owners = await settle(api.listSaccoOwners('sacco-2'));

    expect(owners.map((owner) => owner.id)).toEqual(['owner-3']);
    await expectStatus(api.approveOwner('sacco-1', 'owner-3'), 404);
    await expectStatus(api.deleteSaccoOwner('sacco-1', 'owner-3'), 404);
    await expectStatus(api.deleteSaccoOwner('sacco-1', 'owner-1'), 409);

    const rejected = await settle(api.rejectOwner('sacco-2', 'owner-3'));
    expect(rejected).toMatchObject({ status: 'REJECTED', accountStatus: 'SUSPENDED' });
    await expectStatus(api.setOwnerStatus('sacco-2', 'owner-3', 'ACTIVE'), 400);

    const approved = await settle(api.approveOwner('sacco-2', 'owner-3'));
    expect(approved).toMatchObject({ status: 'APPROVED', accountStatus: 'ACTIVE' });
    await settle(api.setOwnerStatus('sacco-2', 'owner-3', 'SUSPENDED'));
    const enabled = await settle(api.setOwnerStatus('sacco-2', 'owner-3', 'ACTIVE'));
    expect(enabled.accountStatus).toBe('ACTIVE');

    await expect(settle(api.deleteSaccoOwner('sacco-2', 'owner-3'))).resolves.toEqual({
      deleted: true,
      id: 'owner-3',
    });
  });
});
