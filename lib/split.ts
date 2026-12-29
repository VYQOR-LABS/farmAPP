import type { JobSplit, RateCard } from './types';

export interface SplitResult extends JobSplit { total: number }

export function calculateSplit(acres: number, rateCard: RateCard): SplitResult {
  if (!Number.isFinite(acres) || acres < 0) throw new Error('Acres must be a positive number');

  const total = Math.round(acres * rateCard.acresRate);
  const owner = Math.round(acres * rateCard.ownerPerAcre);
  const driver = Math.round(acres * rateCard.driverPerAcre);
  const sacco = Math.round(acres * rateCard.saccoPerAcre);
  const aggregator = Math.round(acres * rateCard.aggregatorPerAcre);
  const payAssure = Math.round(acres * rateCard.payAssurePerAcre);
  const ownerWithRounding = owner + total - (owner + driver + sacco + aggregator + payAssure);

  return { total, tractorOwner: ownerWithRounding, driver, sacco, aggregator, payAssure };
}

export function formatMoney(amount: number): string {
  return `KSh ${amount.toLocaleString('en-KE')}`;
}
