import type { FarmApiClient } from './client';
import { HttpFarmApiClient } from './http';
import { MockFarmApiClient } from './mock';

const useMock = (process.env.USE_MOCK_API ?? 'false').toLowerCase() !== 'false';

export const farmApi: FarmApiClient = useMock
  ? new MockFarmApiClient()
  : new HttpFarmApiClient();

export type { FarmApiClient };
