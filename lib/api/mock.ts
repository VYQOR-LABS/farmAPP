import { calculateSplit } from '../split';
import type * as T from '../types';
import type { FarmApiClient } from './client';

const delay = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));

const rateCard: T.RateCard = {
  acresRate: 3500,
  ownerPerAcre: 3100,
  driverPerAcre: 200,
  saccoPerAcre: 100,
  aggregatorPerAcre: 50,
  payAssurePerAcre: 50,
};

const saccos: T.Sacco[] = [
  { id: 'sacco-1', name: 'Nakuru Farmers Circle', registrationNumber: 'SAC-00421', contactPerson: 'Mary Wanjiku', phone: '254712111221', payoutNumber: '254712111221' },
  { id: 'sacco-2', name: 'Rift Valley Growers', registrationNumber: 'SAC-00816', contactPerson: 'Peter Kiprono', phone: '254722333441', payoutNumber: '254722333441' },
];

const firstNames = ['Mary','John','Grace','Peter','Jane','David','Esther','Joseph','Mercy','Samuel','Faith','Daniel','Lucy','James','Ruth','Simon','Anne','Paul','Alice','Michael','Susan','Brian','Linet','Isaac'];
const lastNames = ['Wanjiku','Kamau','Njeri','Kiptoo','Otieno','Mwangi','Achieng','Kibet','Chebet','Mugo','Mutua','Nyambura','Kariuki','Korir','Wambui','Maina'];
const farmers: T.Farmer[] = Array.from({ length: 24 }, (_, i) => ({
  id: `farmer-${i + 1}`, saccoId: i < 12 ? 'sacco-1' : 'sacco-2', name: `${firstNames[i]} ${lastNames[i % lastNames.length]}`,
  phone: `2547${String(10000000 + i * 137).slice(-8)}`, location: ['Ol Kalou','Nakuru','Naivasha','Gilgil','Molo','Kapsabet'][i % 6], active: i !== 23,
}));

const owners: T.Owner[] = [
  { id: 'owner-1', name: 'James Mwangi', phone: '254711222333', nationalId: '30012345', payoutNumber: '254711222333', saccoId: 'sacco-1', status: 'APPROVED', accountStatus: 'ACTIVE' },
  { id: 'owner-2', name: 'Sarah Njeri', phone: '254722444555', nationalId: '30123456', payoutNumber: '254722444555', saccoId: 'sacco-1', status: 'APPROVED', accountStatus: 'ACTIVE' },
  { id: 'owner-3', name: 'Peter Otieno', phone: '254733555666', nationalId: '30234567', payoutNumber: '254733555666', saccoId: 'sacco-2', status: 'PENDING', accountStatus: 'PENDING' },
];

const tractors: T.Tractor[] = [
  { id: 'tractor-1', ownerId: 'owner-1', registrationPlate: 'KDC 123A', make: 'Mahindra', model: '575 DI', year: 2022, nickname: 'Green Scout', active: true },
  { id: 'tractor-2', ownerId: 'owner-1', registrationPlate: 'KDD 456B', make: 'New Holland', model: 'TT75', year: 2021, nickname: 'Valley Worker', active: true },
  { id: 'tractor-3', ownerId: 'owner-2', registrationPlate: 'KDE 789C', make: 'Kubota', model: 'M6040', year: 2023, nickname: 'Red Ox', active: true },
  { id: 'tractor-4', ownerId: 'owner-2', registrationPlate: 'KDF 012D', make: 'Massey Ferguson', model: 'MF 240', year: 2020, nickname: 'Old Faithful', active: true },
];

const drivers: T.Driver[] = [
  { id: 'driver-1', ownerId: 'owner-1', name: 'David Kiptoo', phone: '254700111222', nationalId: '32012345', licenceNumber: 'DL-44521', payoutNumber: '254700111222', tractorId: 'tractor-1', active: true, mustChangePassword: true },
  { id: 'driver-2', ownerId: 'owner-1', name: 'Amina Hassan', phone: '254701333444', nationalId: '32123456', licenceNumber: 'DL-44522', payoutNumber: '254701333444', tractorId: 'tractor-2', active: true, mustChangePassword: false },
  { id: 'driver-3', ownerId: 'owner-1', name: 'George Mutua', phone: '254702555666', nationalId: '32234567', licenceNumber: 'DL-44523', payoutNumber: '254702555666', active: true, mustChangePassword: false },
  { id: 'driver-4', ownerId: 'owner-2', name: 'Faith Chebet', phone: '254703777888', nationalId: '32345678', licenceNumber: 'DL-44524', payoutNumber: '254703777888', tractorId: 'tractor-3', active: true, mustChangePassword: false },
  { id: 'driver-5', ownerId: 'owner-2', name: 'Brian Otieno', phone: '254704999000', nationalId: '32456789', licenceNumber: 'DL-44525', payoutNumber: '254704999000', tractorId: 'tractor-4', active: true, mustChangePassword: false },
];

const statuses: T.JobStatus[] = ['SPLIT_COMPLETED','PAID','WAITING','FAILED','SPLIT_COMPLETED','PAID','SPLIT_COMPLETED','WAITING','SPLIT_COMPLETED','FAILED','PAID','SPLIT_COMPLETED','SPLIT_COMPLETED','WAITING','SPLIT_COMPLETED'];
const jobs: T.Job[] = Array.from({ length: 15 }, (_, i) => {
  const acres = [2, 3.5, 1.5, 4, 2.5, 5, 3, 1, 6, 2.5, 4.5, 3, 2, 7, 1.5][i];
  const split = calculateSplit(acres, rateCard);
  const tractor = tractors[i % tractors.length];
  const farmer = farmers[i % 12];
  const driver = drivers.find((d) => d.ownerId === tractor.ownerId)!;
  const date = new Date(); date.setDate(date.getDate() - i);
  return { id: `job-${i + 1}`, farmerId: farmer.id, farmerName: farmer.name, saccoId: farmer.saccoId, ownerId: tractor.ownerId,
    driverId: driver.id, tractorId: tractor.id, acres, remarks: i % 3 === 0 ? 'North field, dry soil' : undefined,
    status: statuses[i], total: split.total, split: { tractorOwner: split.tractorOwner, driver: split.driver, sacco: split.sacco, aggregator: split.aggregator, payAssure: split.payAssure }, createdAt: date.toISOString() };
});

let currentUser: T.User | null = {
  id: 'driver-1', role: 'DRIVER', name: 'David Kiptoo', phone: '254700111222', mustChangePassword: true, ownerId: 'owner-1', saccoId: 'sacco-1',
};

export class MockFarmApiClient implements FarmApiClient {
  async login(request: T.LoginRequest): Promise<T.AuthResult> {
    await delay();
    if (request.password !== 'Demo1234') throw new Error('Email or password is incorrect');
    const email = request.email.toLowerCase();
    if (email === 'driver1@payassure.farm') currentUser = { id: 'driver-1', role: 'DRIVER', name: 'David Kiptoo', phone: '254700111222', mustChangePassword: true, ownerId: 'owner-1' };
    else if (email === 'sacco@payassure.farm') currentUser = { id: 'sacco-1', role: 'SACCO', name: 'Nakuru Farmers Circle', phone: '254712111221', saccoId: 'sacco-1' };
    else if (email === 'owner@payassure.farm') currentUser = { id: 'owner-1', role: 'TRACTOR_OWNER', name: 'James Mwangi', phone: '254711222333', status: 'active', home: 'owner', ownerStatus: 'APPROVED', ownerId: 'owner-1', partyId: 'owner-1' };
    else throw new Error('Email or password is incorrect');
    return { user: currentUser, sessionToken: 'mock-session' };
  }
  async registerSacco(request: T.SaccoRegistration): Promise<T.AuthResult> { await delay(); const phone = normalizePhone(request.phone); const sacco = { id: `sacco-${saccos.length + 1}`, name: request.name, registrationNumber: request.registrationNumber, contactPerson: request.contactPerson, phone, payoutNumber: normalizePhone(request.payoutNumber) }; saccos.push(sacco); currentUser = { id: sacco.id, role: 'SACCO', name: sacco.name, phone, saccoId: sacco.id }; return { user: currentUser, sessionToken: 'mock-session' }; }
  async registerOwner(request: T.OwnerRegistration): Promise<T.AuthResult> { await delay(); const owner: T.Owner = { id: `owner-${owners.length + 1}`, name: request.name, phone: normalizePhone(request.phone), nationalId: request.nationalId, payoutNumber: normalizePhone(request.payoutNumber), saccoId: request.saccoId, status: 'PENDING', accountStatus: 'PENDING' }; owners.push(owner); currentUser = { id: owner.id, role: 'TRACTOR_OWNER', name: owner.name, phone: owner.phone, ownerStatus: 'PENDING', ownerId: owner.id }; return { user: currentUser, sessionToken: 'mock-session' }; }
  async sendOneTimeCode(): Promise<{ sent: boolean }> { await delay(250); return { sent: true }; }
  async verifyOneTimeCode(request: T.VerifyCodeRequest): Promise<{ verified: boolean }> { await delay(250); return { verified: request.code === '123456' }; }
  async forgotPassword(): Promise<{ message: string }> { await delay(); return { message: 'If the account exists, a password reset code has been sent.' }; }
  async resetPassword(): Promise<{ message: string }> { await delay(); return { message: 'Password reset successfully. Please log in with your new password.' }; }
  async changePassword(): Promise<{ changed: boolean; mustChangePassword: boolean }> { await delay(); if (currentUser) currentUser = { ...currentUser, mustChangePassword: false }; return { changed: true, mustChangePassword: false }; }
  async getCurrentUser(): Promise<T.User | null> { await delay(150); return currentUser; }
  async refreshSession(_refreshToken: string): Promise<T.AuthResult> { await delay(200); return { user: currentUser!, sessionToken: 'mock-session', accessToken: 'mock-session', refreshToken: 'mock-refresh', expiresIn: 900 }; }
  async logout(_refreshToken: string): Promise<{ loggedOut: boolean }> { currentUser = null; return { loggedOut: true }; }
  async listSaccoFarmers(saccoId: string, search = '', includeInactive = false): Promise<T.Farmer[]> {
    await delay();
    const query = search.trim().toLowerCase();
    return farmers.filter((farmer) => farmer.saccoId === saccoId && (includeInactive || farmer.active) && `${farmer.name} ${farmer.phone}`.toLowerCase().includes(query));
  }
  async registerFarmer(input: Omit<T.Farmer, 'id' | 'active'>): Promise<T.Farmer> {
    await delay();
    const phone = normalizePhone(input.phone);
    if (!input.name.trim()) throw mockApiError('Farmer name is required', 400);
    if (!/^254[17]\d{8}$/.test(phone)) throw mockApiError('Invalid phone number', 400);
    if (farmers.some((farmer) => farmer.phone === phone)) throw mockApiError('Mobile number already exists', 409);
    if (input.nationalId && farmers.some((farmer) => farmer.nationalId === input.nationalId)) {
      throw mockApiError('National ID already exists', 409);
    }
    let idNumber = farmers.length + 1;
    while (farmers.some((farmer) => farmer.id === `farmer-${idNumber}`)) idNumber += 1;
    const farmer: T.Farmer = { ...input, id: `farmer-${idNumber}`, phone, location: input.location ?? '', nationalId: input.nationalId ?? '', active: true };
    farmers.push(farmer);
    return farmer;
  }
  async updateFarmer(saccoId: string, id: string, input: T.FarmerUpdate): Promise<void> {
    await delay();
    const farmer = farmers.find((candidate) => candidate.id === id && candidate.saccoId === saccoId);
    if (!farmer) throw mockApiError('Farmer not found', 404);
    if (Object.keys(input).length === 0) throw mockApiError('No farmer fields were provided', 400);
    const phone = input.phone === undefined ? undefined : normalizePhone(input.phone);
    if (input.name !== undefined && !input.name.trim()) throw mockApiError('Farmer name is required', 400);
    if (phone !== undefined && !/^254[17]\d{8}$/.test(phone)) throw mockApiError('Invalid phone number', 400);
    if (phone && farmers.some((candidate) => candidate.id !== id && candidate.phone === phone)) {
      throw mockApiError('Mobile number already exists', 409);
    }
    if (input.nationalId && farmers.some((candidate) => candidate.id !== id && candidate.nationalId === input.nationalId)) {
      throw mockApiError('National ID already exists', 409);
    }
    if (input.name !== undefined) farmer.name = input.name;
    if (phone !== undefined) farmer.phone = phone;
    if (input.location !== undefined) {
      if (input.location === null) delete farmer.location;
      else farmer.location = input.location;
    }
    if (input.nationalId !== undefined) {
      if (input.nationalId === null) delete farmer.nationalId;
      else farmer.nationalId = input.nationalId;
    }
  }
  async setFarmerStatus(saccoId: string, id: string, active: boolean): Promise<void> {
    await delay();
    const farmer = farmers.find((candidate) => candidate.id === id && candidate.saccoId === saccoId);
    if (!farmer) throw mockApiError('Farmer not found', 404);
    farmer.active = active;
  }
  async deleteFarmer(saccoId: string, id: string): Promise<{ deleted: boolean; id: string }> {
    await delay();
    const index = farmers.findIndex((farmer) => farmer.id === id && farmer.saccoId === saccoId);
    if (index < 0) throw mockApiError('Farmer not found', 404);
    if (jobs.some((job) => job.farmerId === id)) {
      throw mockApiError('Farmer has job history and cannot be deleted; disable the farmer instead.', 409);
    }
    farmers.splice(index, 1);
    return { deleted: true, id };
  }
  async listSaccoOwners(saccoId: string): Promise<T.Owner[]> { await delay(); return owners.filter((owner) => owner.saccoId === saccoId); }
  async approveOwner(saccoId: string, id: string): Promise<T.Owner> {
    await delay();
    const owner = owners.find((candidate) => candidate.id === id && candidate.saccoId === saccoId);
    if (!owner) throw mockApiError('Tractor owner not found', 404);
    owner.status = 'APPROVED';
    owner.accountStatus = 'ACTIVE';
    return owner;
  }
  async rejectOwner(saccoId: string, id: string): Promise<T.Owner> {
    await delay();
    const owner = owners.find((candidate) => candidate.id === id && candidate.saccoId === saccoId);
    if (!owner) throw mockApiError('Tractor owner not found', 404);
    owner.status = 'REJECTED';
    owner.accountStatus = 'SUSPENDED';
    return owner;
  }
  async setOwnerStatus(saccoId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<T.Owner> {
    await delay();
    const owner = owners.find((candidate) => candidate.id === id && candidate.saccoId === saccoId);
    if (!owner) throw mockApiError('Tractor owner not found', 404);
    if (status === 'ACTIVE' && owner.status !== 'APPROVED') {
      throw mockApiError('Only approved owners can be enabled', 400);
    }
    owner.accountStatus = status;
    return owner;
  }
  async deleteSaccoOwner(saccoId: string, id: string): Promise<{ deleted: boolean; id: string }> {
    await delay();
    const index = owners.findIndex((owner) => owner.id === id && owner.saccoId === saccoId);
    if (index < 0) throw mockApiError('Tractor owner not found', 404);
    if (
      tractors.some((tractor) => tractor.ownerId === id)
      || drivers.some((driver) => driver.ownerId === id)
      || jobs.some((job) => job.ownerId === id)
      || currentUser?.ownerId === id
    ) {
      throw mockApiError('Owner has associated resources or history and cannot be deleted; disable the owner instead.', 409);
    }
    owners.splice(index, 1);
    return { deleted: true, id };
  }
  async listSaccoJobs(saccoId: string): Promise<T.Job[]> { await delay(); return jobs.filter((j) => j.saccoId === saccoId); }
  async getSaccoDashboard(saccoId: string): Promise<T.DashboardFigures> { await delay(); return { farmers: farmers.filter((f) => f.saccoId === saccoId && f.active).length, approvedOwners: owners.filter((o) => o.saccoId === saccoId && o.status === 'APPROVED').length, pendingOwners: owners.filter((o) => o.saccoId === saccoId && o.status === 'PENDING').length, jobsThisMonth: jobs.filter((j) => j.saccoId === saccoId).length, earningsThisMonth: jobs.filter((j) => j.saccoId === saccoId).reduce((sum, j) => sum + Math.round(j.acres * 100), 0) }; }
  async listOwnerTractors(ownerId: string): Promise<T.Tractor[]> { await delay(); return tractors.filter((t) => t.ownerId === ownerId); }
  async listDriverTractors(driverId: string): Promise<T.Tractor[]> { await delay(); const driver = drivers.find((d) => d.id === driverId); return tractors.filter((t) => t.id === driver?.tractorId && t.active); }
  async createTractor(input: Omit<T.Tractor, 'id' | 'active'>): Promise<T.Tractor> { await delay(); const tractor = { ...input, id: `tractor-${tractors.length + 1}`, active: true }; tractors.push(tractor); return tractor; }
  async updateTractor(ownerId: string, id: string, input: Partial<Omit<T.Tractor,'year'>> & {year?: number | null}): Promise<T.Tractor> { await delay(); const i = tractors.findIndex((t) => t.id === id && t.ownerId === ownerId); const { year, ...changes } = input; tractors[i] = { ...tractors[i], ...changes, year: year === undefined ? tractors[i].year : (year ?? 0) }; return tractors[i]; }
  async setTractorStatus(ownerId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<T.Tractor> { await delay(); const tractor = tractors.find((t) => t.id === id && t.ownerId === ownerId); if (tractor) tractor.active = status === 'ACTIVE'; return tractor!; }
  async deleteTractor(ownerId: string, id: string): Promise<{ deleted: boolean }> { await delay(); const index = tractors.findIndex((tractor) => tractor.id === id && tractor.ownerId === ownerId); if (index >= 0) tractors.splice(index, 1); return { deleted: index >= 0 }; }
  async listOwnerDrivers(ownerId: string): Promise<T.Driver[]> { await delay(); return drivers.filter((d) => d.ownerId === ownerId); }
  async createDriver(input: Omit<T.Driver, 'id' | 'active' | 'mustChangePassword'> & { email: string }): Promise<T.Driver> { await delay(); const driver = { ...input, phone: normalizePhone(input.phone), payoutNumber: normalizePhone(input.payoutNumber), id: `driver-${drivers.length + 1}`, active: true, mustChangePassword: true }; drivers.push(driver); return driver; }
  async updateDriver(ownerId: string, id: string, input: Partial<T.Driver>): Promise<T.Driver> { await delay(); const i = drivers.findIndex((d) => d.id === id && d.ownerId === ownerId); drivers[i] = { ...drivers[i], ...input }; return drivers[i]; }
  async deactivateDriver(ownerId: string, id: string): Promise<{ deactivated: boolean }> { await delay(); const driver = drivers.find((d) => d.id === id && d.ownerId === ownerId); if (driver) driver.active = false; return { deactivated: true }; }
  async setDriverStatus(ownerId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<T.Driver> { await delay(); const driver = drivers.find((d) => d.id === id && d.ownerId === ownerId); if (driver) driver.active = status === 'ACTIVE'; return driver!; }
  async deleteDriver(ownerId: string, id: string): Promise<{ deleted: boolean }> { await delay(); const index = drivers.findIndex((driver) => driver.id === id && driver.ownerId === ownerId); if (index >= 0) drivers.splice(index, 1); return { deleted: index >= 0 }; }
  async assignDriver(ownerId: string, driverId: string, tractorId: string): Promise<T.Driver> { await delay(); const driver = drivers.find((d) => d.id === driverId && d.ownerId === ownerId)!; driver.tractorId = tractorId; return driver; }
  async unassignDriver(ownerId: string, driverId: string, tractorId: string): Promise<T.Driver> { await delay(); const driver = drivers.find((d) => d.id === driverId && d.ownerId === ownerId)!; if (driver.tractorId === tractorId) delete driver.tractorId; return driver; }
  async listOwnerJobs(ownerId: string): Promise<T.Job[]> { await delay(); return jobs.filter((j) => j.ownerId === ownerId); }
  async getOwnerDashboard(ownerId: string): Promise<T.DashboardFigures> { await delay(); const ownerJobs = jobs.filter((j) => j.ownerId === ownerId); return { tractors: tractors.filter((t) => t.ownerId === ownerId && t.active).length, drivers: drivers.filter((d) => d.ownerId === ownerId && d.active).length, jobsThisMonth: ownerJobs.length, earningsThisMonth: ownerJobs.reduce((sum, j) => sum + Math.round(j.acres * 3100), 0) }; }
  async listAvailableFarmers(driverId: string, search = ''): Promise<T.Farmer[]> { await delay(); const driver = drivers.find((d) => d.id === driverId); const owner = owners.find((o) => o.id === driver?.ownerId); const saccoIds = owner ? owners.filter((o) => o.id === owner.id).map((o) => o.saccoId) : ['sacco-1']; return farmers.filter((f) => saccoIds.includes(f.saccoId) && f.active && `${f.name} ${f.phone}`.toLowerCase().includes(search.toLowerCase())); }
  async getRateCard(): Promise<T.RateCard> { await delay(200); return rateCard; }
  async createAndPromptJob(input: { driverId: string; tractorId: string; farmerPhone: string; acres: number }): Promise<T.CreateJobPaymentResult> { await delay(); const farmer = farmers.find((f) => f.phone === input.farmerPhone) || farmers[0]; const tractor = tractors.find((t) => t.id === input.tractorId)!; const driver = drivers.find((d) => d.tractorId === tractor.id) || drivers.find((d) => d.ownerId === tractor.ownerId)!; const split = calculateSplit(input.acres, rateCard); const job: T.Job = { id: `job-${jobs.length + 1}`, farmerId: farmer.id, farmerName: farmer.name, saccoId: farmer.saccoId, ownerId: tractor.ownerId, driverId: driver.id, tractorId: tractor.id, acres: input.acres, remarks: undefined, status: 'WAITING', total: split.total, split: { tractorOwner: split.tractorOwner, driver: split.driver, sacco: split.sacco, aggregator: split.aggregator, payAssure: split.payAssure }, createdAt: new Date().toISOString() }; jobs.unshift(job); setTimeout(() => { job.status = 'PAID'; setTimeout(() => { job.status = 'SPLIT_COMPLETED'; }, 3000); }, 3000); return { job, jobId: job.id, paymentId: `mock-payment-${job.id}`, total: job.total, status: 'INITIATING' }; }
  async getPaymentStatus(paymentId: string): Promise<T.PaymentStatusResult> { await delay(200); return { paymentId, status: 'SUCCESS', message: 'Payment successful.', failureReason: null, resultCode: 0, receiptNumber: 'MOCK', expiresAt: null, completedAt: new Date().toISOString(), final: true }; }
  async getPaymentEvents(paymentId: string): Promise<import('../payment-events').PaymentWebhookEvent[]> { await delay(200); return [{ eventId: `mock-${paymentId}`, eventType: 'payment.completed', paymentId, sequence: 1, status: 'COMPLETED', message: 'Payout completed successfully.', receiptNumber: 'MOCK', timestamp: new Date().toISOString() }]; }
  async getJobStatus(jobId: string): Promise<T.Job> { await delay(200); return jobs.find((j) => j.id === jobId)!; }
  async listTodayJobs(driverId: string): Promise<T.Job[]> { await delay(); const start = new Date(); start.setHours(0,0,0,0); return jobs.filter((j) => j.driverId === driverId && new Date(j.createdAt) >= start); }
  async getJobSplit(jobId: string): Promise<{ job: T.Job; split: T.Job['split'] }> { await delay(); const job = jobs.find((j) => j.id === jobId)!; return { job, split: job.split }; }
  async rePromptJob(jobId: string): Promise<T.Job> { await delay(); const job = jobs.find((j) => j.id === jobId)!; job.status = 'WAITING'; setTimeout(() => { job.status = 'PAID'; }, 3000); return job; }
  async listRegisteredSaccos(): Promise<T.Sacco[]> { await delay(); return saccos.map((s) => ({ ...s })); }
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('254') ? digits : `254${digits.startsWith('0') ? digits.slice(1) : digits}`;
}

function mockApiError(message: string, status: number): Error & { status: number } {
  return Object.assign(new Error(message), { status });
}
