import { describe, expect, it } from 'vitest';
import { calculateSplit } from './split';

const rateCard = {
  acresRate: 3500,
  ownerPerAcre: 3100,
  driverPerAcre: 200,
  saccoPerAcre: 100,
  aggregatorPerAcre: 50,
  payAssurePerAcre: 50,
};

describe('calculateSplit', () => {
  it('calculates the exact three-acre split', () => {
    expect(calculateSplit(3, rateCard)).toEqual({
      total: 10500,
      tractorOwner: 9300,
      driver: 600,
      sacco: 300,
      aggregator: 150,
      payAssure: 150,
    });
  });

  it('assigns fractional rounding differences to the owner', () => {
    const result = calculateSplit(2.5, rateCard);
    expect(result.total).toBe(8750);
    expect(result.tractorOwner + result.driver + result.sacco + result.aggregator + result.payAssure).toBe(result.total);
  });
});
