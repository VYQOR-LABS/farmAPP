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

describe('SACCO farmer management', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('supports scoped farmer CRUD, status changes, and inactive listing', async () => {
    vi.useFakeTimers();
    const api = new MockFarmApiClient();
    const created = await settle(api.registerFarmer({
      saccoId: 'sacco-2',
      name: 'Test Farmer',
      phone: '0700000200',
      location: 'Nakuru',
      nationalId: 'TEST-FARMER-001',
    }));

    expect(created.active).toBe(true);
    expect(created.phone).toBe('254700000200');
    await settle(api.updateFarmer('sacco-2', created.id, { phone: '0700000201', location: null, nationalId: null }));
    await settle(api.setFarmerStatus('sacco-2', created.id, false));

    const activeFarmers = await settle(api.listSaccoFarmers('sacco-2'));
    const allFarmers = await settle(api.listSaccoFarmers('sacco-2', '', true));
    expect(activeFarmers.some((farmer) => farmer.id === created.id)).toBe(false);
    expect(allFarmers.find((farmer) => farmer.id === created.id)).toMatchObject({
      phone: '254700000201',
      active: false,
    });
    expect(allFarmers.find((farmer) => farmer.id === created.id)?.location).toBeUndefined();
    expect(allFarmers.find((farmer) => farmer.id === created.id)?.nationalId).toBeUndefined();

    await expectStatus(api.updateFarmer('sacco-1', created.id, { name: 'Wrong SACCO' }), 404);
    await expectStatus(api.deleteFarmer('sacco-1', 'farmer-1'), 409);

    await settle(api.setFarmerStatus('sacco-2', created.id, true));
    await expect(settle(api.deleteFarmer('sacco-2', created.id))).resolves.toEqual({ deleted: true, id: created.id });
  });
});
