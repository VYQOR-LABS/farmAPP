/* eslint-disable @typescript-eslint/no-unused-vars */
import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { requireKenyanPhoneNumber } from '../phone-number';
import type * as T from '../types';
import type { FarmApiClient } from './client';

const baseUrl = (
  process.env.FARM_API_BASE_URL
  || process.env.NEXT_PUBLIC_FARM_API_BASE_URL
  || process.env.NEXT_PUBLIC_PAYASSURE_API_URL
  || process.env.NEXT_PUBLIC_API_BASE_URL
  || 'http://localhost:3015'
).replace(/\/$/, '');

type ApiSaccoOwner = {
  id: string;
  saccoId: string;
  name: string;
  phone: string;
  nationalId?: string | null;
  payoutNumber?: string | null;
  status: T.OwnerApprovalStatus | T.OwnerAccountStatus;
  approvalStatus?: T.OwnerApprovalStatus;
  accountStatus?: T.OwnerAccountStatus;
};

function mapSaccoOwner(owner: ApiSaccoOwner): T.Owner {
  const approvalStatus = owner.approvalStatus
    ?? (owner.status === 'PENDING' || owner.status === 'APPROVED' || owner.status === 'REJECTED' ? owner.status : undefined);
  const accountStatus = owner.accountStatus
    ?? (owner.status === 'PENDING' || owner.status === 'ACTIVE' || owner.status === 'SUSPENDED' ? owner.status : undefined);
  if (!approvalStatus || !accountStatus) {
    throw new Error('SACCO owners API returned invalid approval or account status.');
  }
  return {
    id: owner.id,
    saccoId: owner.saccoId,
    name: owner.name,
    phone: owner.phone,
    nationalId: owner.nationalId ?? '',
    payoutNumber: owner.payoutNumber ?? '',
    status: approvalStatus,
    accountStatus,
  };
}

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const cookieStore = await cookies();
  const token = cookieStore.get('payassure-access-token')?.value;
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(`${baseUrl}${path}`, { ...init, headers, cache: 'no-store' });
}

export class ApiRequestError extends Error {
  constructor(message: string, public status: number, public errorCode?: string) {
    super(message);
  }
}

async function responseJson(response: Response): Promise<unknown> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = body as { message?: string; error?: string; errorCode?: string };
    throw new ApiRequestError(
      error.message || error.error || `API request failed (${response.status})`,
      response.status,
      error.errorCode,
    );
  }
  return body;
}

function decodeUser(accessToken: string, role: T.Role): T.User {
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64').toString('utf8')) as { sub?: string; email?: string; role?: string };
    return { id: payload.sub || 'api-user', role, name: payload.email || 'Mavuno user', phone: '' };
  } catch {
    return { id: 'api-user', role, name: 'Mavuno user', phone: '' };
  }
}

function unavailable(method: string): never {
  throw new Error(`The PayAssure API has not published a ${method} endpoint.`);
}

export class HttpFarmApiClient implements FarmApiClient {
  async login(request: T.LoginRequest): Promise<T.AuthResult> {
    const response = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email: request.email, password: request.password }) });
    const body = await responseJson(response) as {
      accessToken: string;
      refreshToken?: string;
      expiresIn?: number;
      refreshExpiresIn?: number;
      mustChangePassword?: boolean;
      user: { id: string; name: string; role: T.Role; status: string; partyId: string; ownerStatus?: T.OwnerStatus | null; home: T.User['home'] };
    };
    const linkedRole = body.user.role;
    const status = body.user.status.toLowerCase() as T.User['status'];
    const user: T.User = {
      id: body.user.id,
      name: body.user.name,
      phone: '',
      email: request.email,
      role: linkedRole,
      status,
      mustChangePassword: body.mustChangePassword,
      home: body.user.home,
      partyId: body.user.partyId,
      ownerId: linkedRole === 'TRACTOR_OWNER' ? body.user.partyId : undefined,
      saccoId: linkedRole === 'SACCO' ? body.user.partyId : undefined,
      ownerStatus: body.user.ownerStatus ?? undefined,
    };
    return { accessToken: body.accessToken, refreshToken: body.refreshToken, expiresIn: body.expiresIn, refreshExpiresIn: body.refreshExpiresIn, sessionToken: body.accessToken, user };
  }
  async refreshSession(refreshToken: string): Promise<T.AuthResult> {
    const response = await apiFetch('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) });
    const body = await responseJson(response) as { accessToken: string; refreshToken: string; expiresIn: number; refreshExpiresIn?: number; mustChangePassword: boolean; user: { id: string; name: string; role: 'DRIVER'|'SACCO'|'TRACTOR_OWNER'; status: 'pending'|'active'|'rejected'|'suspended'|'deactivated'; home: 'driver'|'sacco'|'owner'|'pending'|'not_allowed'; partyId?: string } };
    const user: T.User = { id: body.user.id, name: body.user.name, phone: '', role: body.user.role, status: body.user.status, home: body.user.home, partyId: body.user.partyId, mustChangePassword: body.mustChangePassword };
    return { accessToken: body.accessToken, refreshToken: body.refreshToken, expiresIn: body.expiresIn, refreshExpiresIn: body.refreshExpiresIn, sessionToken: body.accessToken, user };
  }
  async registerSacco(request: T.SaccoRegistration): Promise<T.AuthResult> {
    const phone = requireKenyanPhoneNumber(request.phone);
    requireKenyanPhoneNumber(request.payoutNumber);
    const response = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ username: request.contactPerson || request.name, email: request.email, password: request.password }) });
    const body = await responseJson(response) as { id: string; username: string; email: string; role: 'USER' };
    return { sessionToken: '', accessToken: '', refreshToken: '', expiresIn: 0, user: { id: body.id, role: 'SACCO', name: request.name, phone, status: 'active', home: 'sacco', partyId: body.id } };
  }
  async registerOwner(request: T.OwnerRegistration): Promise<T.AuthResult> {
    const phone = requireKenyanPhoneNumber(request.phone);
    const payoutNumber = requireKenyanPhoneNumber(request.payoutNumber);
    const authResponse = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ username: request.name, email: request.email, password: request.password }) });
    await responseJson(authResponse);
    const partyResponse = await apiFetch('/parties/owners', { method: 'POST', body: JSON.stringify({ name: request.name, phone, mpesaPayoutNumber: payoutNumber }) });
    const party = await responseJson(partyResponse) as { id: string; name: string; phone: string };
    return { sessionToken: '', accessToken: '', refreshToken: '', expiresIn: 0, user: { id: party.id, role: 'TRACTOR_OWNER', name: party.name, phone: party.phone, status: 'pending', home: 'pending', ownerStatus: 'PENDING', ownerId: party.id, partyId: party.id } };
  }
  async sendOneTimeCode(request: T.OneTimeCodeRequest): Promise<{ sent: boolean }> {
    const response = await apiFetch('/auth/otp/send', { method: 'POST', body: JSON.stringify(request) });
    await responseJson(response); return { sent: true };
  }
  async verifyOneTimeCode(request: T.VerifyCodeRequest): Promise<{ verified: boolean }> {
    const response = await apiFetch('/auth/otp/verify', { method: 'POST', body: JSON.stringify(request) });
    const body = await responseJson(response) as { verified: boolean }; return body;
  }
  async forgotPassword(request: T.ForgotPasswordRequest): Promise<{ message: string }> {
    const response = await apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: request.email }) });
    return await responseJson(response) as { message: string };
  }
  async resetPassword(request: T.ResetPasswordRequest): Promise<{ message: string }> {
    const response = await apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email: request.email, otp: request.otp, newPassword: request.newPassword }) });
    return await responseJson(response) as { message: string };
  }
  async changePassword(request: T.ChangePasswordRequest): Promise<{ changed: boolean; mustChangePassword: boolean }> {
    const response = await apiFetch('/auth/change-password', { method: 'POST', body: JSON.stringify(request) });
    await responseJson(response);
    return { changed: true, mustChangePassword: false };
  }
  async getCurrentUser(): Promise<T.User | null> {
    const cookieStore = await cookies();
    const partyId = cookieStore.get('payassure-party-id')?.value;
    const email = cookieStore.get('payassure-email')?.value;
    const role = cookieStore.get('payassure-role')?.value as T.Role | undefined;
    if (!cookieStore.get('payassure-access-token')?.value || !partyId) return null;

    const meResponse = await apiFetch('/auth/me');
    if (meResponse.ok) {
      const me = await responseJson(meResponse) as { id: string; username?: string; email?: string; name: string; role: T.Role; status: string; partyId: string; ownerStatus?: T.OwnerStatus | null; home: T.User['home']; phone?: string; nationalId?: string | null; payoutNumber?: string | null; mustChangePassword?: boolean };
      return { id: me.id, name: me.name, username: me.username, phone: me.phone ?? '', email: me.email ?? email, nationalId: me.nationalId ?? undefined, payoutNumber: me.payoutNumber ?? undefined, role: me.role, status: me.status.toLowerCase() as T.User['status'], mustChangePassword: me.mustChangePassword, home: me.home, partyId: me.partyId, ownerId: me.role === 'TRACTOR_OWNER' ? me.partyId : undefined, saccoId: me.role === 'SACCO' ? me.partyId : undefined, ownerStatus: me.ownerStatus ?? undefined };
    }

    const response = await apiFetch(`/parties/${partyId}`);
    if (!response.ok) return null;
    const party = await responseJson(response) as { id: string; name: string; phone: string; nationalId?: string; payoutNumber?: string; role: T.Role; status: string; approvalStatus: string };
    const isPending = party.status === 'PENDING' || party.approvalStatus === 'PENDING';
    return { id: party.id, name: party.name, phone: party.phone, email, nationalId: party.nationalId, payoutNumber: party.payoutNumber, role: party.role || role, status: isPending ? 'pending' : 'active', home: isPending ? 'pending' : party.role === 'DRIVER' ? 'driver' : party.role === 'SACCO' ? 'sacco' : 'owner', partyId: party.id, ownerId: party.role === 'TRACTOR_OWNER' ? party.id : undefined, saccoId: party.role === 'SACCO' ? party.id : undefined, ownerStatus: party.role === 'TRACTOR_OWNER' ? isPending ? 'PENDING' : 'APPROVED' : undefined };
  }
  async logout(refreshToken: string): Promise<{ loggedOut: boolean }> {
    const response = await apiFetch('/auth/logout', {
      method: 'POST',
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });
    await responseJson(response); return { loggedOut: true };
  }
  async listSaccoFarmers(saccoId: string, search?: string, includeInactive = false): Promise<T.Farmer[]> {
    const params = new URLSearchParams();
    if (search?.trim()) params.set('search', search.trim());
    if (includeInactive) params.set('includeInactive', 'true');
    const query = params.size ? `?${params.toString()}` : '';
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/farmers${query}`);
    const body = await responseJson(response) as Array<{ id: string; saccoId: string; name: string; phone: string; location?: string; nationalId?: string; active: boolean }>;
    return body.map((farmer) => ({ id: farmer.id, saccoId: farmer.saccoId, name: farmer.name, phone: farmer.phone, location: farmer.location, nationalId: farmer.nationalId, active: farmer.active }));
  }
  async registerFarmer(input: Omit<T.Farmer, 'id' | 'active'>): Promise<T.Farmer> {
    const phone = requireKenyanPhoneNumber(input.phone);
    const response = await apiFetch(`/saccos/${encodeURIComponent(input.saccoId)}/farmers`, {
      method: 'POST',
      body: JSON.stringify({ name: input.name, phone, location: input.location, nationalId: input.nationalId }),
    });
    const body = await responseJson(response) as { id: string; name?: string; phone?: string; saccoId?: string; location?: string | null; nationalId?: string | null; active?: boolean };
    if (!body.id) throw new Error('Farmer API did not return the created farmer ID.');
    return {
      id: body.id,
      saccoId: body.saccoId ?? input.saccoId,
      name: body.name ?? input.name,
      phone: body.phone ?? phone,
      location: body.location ?? input.location,
      nationalId: body.nationalId ?? input.nationalId,
      active: body.active ?? true,
    };
  }
  async updateFarmer(saccoId: string, id: string, input: T.FarmerUpdate): Promise<void> {
    const updates = {
      ...input,
      ...(input.phone !== undefined ? { phone: requireKenyanPhoneNumber(input.phone) } : {}),
    };
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/farmers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    await responseJson(response);
  }
  async setFarmerStatus(saccoId: string, id: string, active: boolean): Promise<void> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/farmers/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
    await responseJson(response);
  }
  async deleteFarmer(saccoId: string, id: string): Promise<{ deleted: boolean; id: string }> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/farmers/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const body = await responseJson(response) as { deleted: boolean; id: string };
    if (!body.deleted || !body.id) throw new Error('Farmer API did not confirm the deletion.');
    return body;
  }
  async listSaccoOwners(saccoId: string): Promise<T.Owner[]> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/owners`);
    const body = await responseJson(response) as ApiSaccoOwner[];
    return body.map(mapSaccoOwner);
  }
  async approveOwner(saccoId: string, id: string): Promise<T.Owner> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/owners/${encodeURIComponent(id)}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ decision: 'APPROVED' }),
    });
    return mapSaccoOwner(await responseJson(response) as ApiSaccoOwner);
  }
  async rejectOwner(saccoId: string, id: string): Promise<T.Owner> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/owners/${encodeURIComponent(id)}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ decision: 'REJECTED' }),
    });
    return mapSaccoOwner(await responseJson(response) as ApiSaccoOwner);
  }
  async setOwnerStatus(saccoId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<T.Owner> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/owners/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return mapSaccoOwner(await responseJson(response) as ApiSaccoOwner);
  }
  async deleteSaccoOwner(saccoId: string, id: string): Promise<{ deleted: boolean; id: string }> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/owners/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const body = await responseJson(response) as { deleted: boolean; id: string };
    if (!body.deleted || !body.id) throw new Error('SACCO owners API did not confirm the deletion.');
    return body;
  }
  async listSaccoJobs(saccoId: string, filters?: { date?: string; status?: string }): Promise<T.Job[]> {
    const params = new URLSearchParams();
    if (filters?.date) params.set('date', filters.date);
    if (filters?.status) params.set('status', filters.status);
    const query = params.size ? `?${params.toString()}` : '';
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/jobs${query}`);
    const body = await responseJson(response) as Array<Record<string, unknown>>;
    return body.map((job) => mapApiJob(job as { id: string; farmerId?: string; farmerName?: string; saccoId?: string; ownerId?: string; driverId?: string; tractorId?: string; acres: number; status: string; total?: number; totalAmount?: number; split?: { tractorOwner: number; driver: number; sacco: number; aggregator: number; payAssure: number }; createdAt?: string }));
  }
  async getSaccoDashboard(saccoId: string): Promise<T.DashboardFigures> {
    const response = await apiFetch(`/saccos/${encodeURIComponent(saccoId)}/dashboard`);
    const body = await responseJson(response) as T.DashboardFigures;
    return body;
  }
  async listOwnerTractors(ownerId: string): Promise<T.Tractor[]> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/tractors`);
    const body = await responseJson(response) as Array<{ id: string; ownerId: string; registrationPlate: string; make?: string; model?: string; year?: number; nickname: string; notes?: string; active: boolean }>;
    return body.map((tractor) => ({ id: tractor.id, ownerId: tractor.ownerId, registrationPlate: tractor.registrationPlate, make: tractor.make ?? '', model: tractor.model ?? '', year: tractor.year ?? 0, nickname: tractor.nickname, notes: tractor.notes ?? '', active: tractor.active }));
  }
  async createTractor(input: Omit<T.Tractor, 'id' | 'active'>): Promise<T.Tractor> {
    const response = await apiFetch(`/parties/${input.ownerId}/tractors`, { method: 'POST', body: JSON.stringify({ registration: input.registrationPlate, label: input.nickname }) });
    const body = await responseJson(response) as { id: string; registration: string; label: string; ownerPartyId: string; status: string };
    return { id: body.id, ownerId: body.ownerPartyId, registrationPlate: body.registration, make: input.make, model: input.model, year: input.year, nickname: body.label, notes: input.notes, active: body.status === 'ACTIVE' };
  }
  async updateTractor(ownerId: string, id: string, input: Partial<Omit<T.Tractor,'year'>> & {year?: number | null}): Promise<T.Tractor> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/tractors/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...(input.registrationPlate !== undefined ? { registration: input.registrationPlate } : {}),
        ...(input.nickname !== undefined ? { nickname: input.nickname } : {}),
        ...(input.make !== undefined ? { make: input.make } : {}),
        ...(input.model !== undefined ? { model: input.model } : {}),
        ...(input.year !== undefined ? { year: input.year } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      }),
    });
    const body = await responseJson(response) as { id: string; registration?: string; label?: string; registrationPlate?: string; nickname?: string; make?: string; model?: string; year?: number; notes?: string; status?: string; ownerPartyId?: string; ownerId?: string; active?: boolean };
    return {
      id: body.id || id,
      ownerId: body.ownerPartyId ?? body.ownerId ?? '',
      registrationPlate: body.registration ?? body.registrationPlate ?? input.registrationPlate ?? '',
      make: body.make ?? input.make ?? '',
      model: body.model ?? input.model ?? '',
      year: body.year ?? input.year ?? 0,
      nickname: body.label ?? body.nickname ?? input.nickname ?? '',
      notes: body.notes ?? input.notes ?? '',
      active: body.active ?? (body.status ? body.status === 'ACTIVE' : input.active ?? true),
    };
  }
  async setTractorStatus(ownerId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<T.Tractor> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/tractors/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const body = await responseJson(response) as { id: string; registration?: string; registrationPlate?: string; make?: string; model?: string; year?: number; nickname?: string; label?: string; notes?: string; active?: boolean; status?: string; ownerId?: string; ownerPartyId?: string };
    return {
      id: body.id || id,
      ownerId: body.ownerPartyId ?? body.ownerId ?? ownerId,
      registrationPlate: body.registration ?? body.registrationPlate ?? '',
      make: body.make ?? '',
      model: body.model ?? '',
      year: body.year ?? 0,
      nickname: body.label ?? body.nickname ?? '',
      notes: body.notes ?? '',
      active: body.active ?? body.status === 'ACTIVE',
    };
  }
  async deleteTractor(ownerId: string, id: string): Promise<{ deleted: boolean }> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/tractors/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await responseJson(response);
    return { deleted: true };
  }
  async listOwnerDrivers(ownerId: string): Promise<T.Driver[]> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/drivers`);
    const body = await responseJson(response) as Array<{ id: string; ownerId: string; name: string; phone: string; email?: string; nationalId: string; licenceNumber: string; payoutNumber: string; tractorId?: string | null; active: boolean; mustChangePassword: boolean }>;
    return body.map((driver) => ({ id: driver.id, ownerId: driver.ownerId, name: driver.name, phone: driver.phone, email: driver.email, nationalId: driver.nationalId, licenceNumber: driver.licenceNumber, payoutNumber: driver.payoutNumber, tractorId: driver.tractorId ?? undefined, active: driver.active, mustChangePassword: driver.mustChangePassword }));
  }
  async createDriver(input: Omit<T.Driver, 'id' | 'active' | 'mustChangePassword'> & { email: string }): Promise<T.Driver> {
    const ownerId = input.ownerId;
    const phone = requireKenyanPhoneNumber(input.phone);
    const payoutNumber = requireKenyanPhoneNumber(input.payoutNumber);
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/drivers`, {
      method: 'POST',
      body: JSON.stringify({
        name: input.name,
        phone,
        email: input.email,
        payoutNumber,
        nationalId: input.nationalId,
        licenceNumber: input.licenceNumber,
      }),
    });
    const body = await responseJson(response) as { id: string; ownerId?: string; name: string; phone: string; email?: string; nationalId?: string; licenceNumber?: string; payoutNumber?: string; tractorId?: string | null; active?: boolean; mustChangePassword?: boolean };
    return {
      id: body.id,
      ownerId: body.ownerId ?? ownerId,
      name: body.name,
      phone: body.phone ?? phone,
      email: body.email ?? input.email,
      nationalId: body.nationalId ?? input.nationalId,
      licenceNumber: body.licenceNumber ?? input.licenceNumber,
      payoutNumber: body.payoutNumber ?? payoutNumber,
      tractorId: body.tractorId ?? undefined,
      active: body.active ?? true,
      mustChangePassword: body.mustChangePassword ?? true,
    };
  }
  async updateDriver(ownerId: string, id: string, input: Partial<T.Driver>): Promise<T.Driver> {
    const phone = input.phone === undefined ? undefined : requireKenyanPhoneNumber(input.phone);
    const payoutNumber = input.payoutNumber === undefined ? undefined : requireKenyanPhoneNumber(input.payoutNumber);
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/drivers/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(input.nationalId !== undefined ? { nationalId: input.nationalId } : {}),
      ...(input.licenceNumber !== undefined ? { licenceNumber: input.licenceNumber } : {}),
      ...(payoutNumber !== undefined ? { payoutNumber } : {}),
    }) });
    const body = await responseJson(response) as { id: string; ownerId?: string; name: string; phone: string; email?: string; nationalId?: string; licenceNumber?: string; payoutNumber?: string; tractorId?: string | null; active?: boolean; mustChangePassword?: boolean };
    return { id: body.id, ownerId: body.ownerId ?? ownerId, name: body.name, phone: body.phone ?? phone ?? '', email: body.email ?? input.email, nationalId: body.nationalId ?? input.nationalId ?? '', licenceNumber: body.licenceNumber ?? input.licenceNumber ?? '', payoutNumber: body.payoutNumber ?? payoutNumber ?? '', tractorId: body.tractorId ?? input.tractorId, active: body.active ?? input.active ?? true, mustChangePassword: body.mustChangePassword ?? false };
  }
  async deactivateDriver(ownerId: string, id: string): Promise<{ deactivated: boolean }> {
    await this.setDriverStatus(ownerId, id, 'SUSPENDED');
    return { deactivated: true };
  }
  async setDriverStatus(ownerId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<T.Driver> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/drivers/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    const body = await responseJson(response) as { id: string; ownerId?: string; name: string; phone: string; email?: string; nationalId?: string; licenceNumber?: string; payoutNumber?: string; tractorId?: string | null; active?: boolean; mustChangePassword?: boolean };
    return { id: body.id, ownerId: body.ownerId ?? ownerId, name: body.name, phone: body.phone, email: body.email, nationalId: body.nationalId ?? '', licenceNumber: body.licenceNumber ?? '', payoutNumber: body.payoutNumber ?? '', tractorId: body.tractorId ?? undefined, active: body.active ?? status === 'ACTIVE', mustChangePassword: body.mustChangePassword ?? false };
  }
  async deleteDriver(ownerId: string, id: string): Promise<{ deleted: boolean }> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/drivers/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await responseJson(response);
    return { deleted: true };
  }
  async assignDriver(ownerId: string, driverId: string, tractorId: string): Promise<T.Driver> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/drivers/${encodeURIComponent(driverId)}/tractors/${encodeURIComponent(tractorId)}`, { method: 'POST' });
    const body = await responseJson(response) as { id: string; ownerId?: string; name: string; phone: string; email?: string; nationalId?: string; licenceNumber?: string; payoutNumber?: string; tractorId?: string | null; active?: boolean; mustChangePassword?: boolean };
    return { id: body.id, ownerId: body.ownerId ?? ownerId, name: body.name, phone: body.phone, email: body.email, nationalId: body.nationalId ?? '', licenceNumber: body.licenceNumber ?? '', payoutNumber: body.payoutNumber ?? '', tractorId: body.tractorId ?? tractorId, active: body.active ?? true, mustChangePassword: body.mustChangePassword ?? false };
  }
  async unassignDriver(ownerId: string, driverId: string, tractorId: string): Promise<T.Driver> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/drivers/${encodeURIComponent(driverId)}/tractors/${encodeURIComponent(tractorId)}`, { method: 'DELETE' });
    const body = await responseJson(response) as { id: string; ownerId?: string; name: string; phone: string; email?: string; nationalId?: string; licenceNumber?: string; payoutNumber?: string; tractorId?: string | null; active?: boolean; mustChangePassword?: boolean };
    return { id: body.id, ownerId: body.ownerId ?? ownerId, name: body.name, phone: body.phone, email: body.email, nationalId: body.nationalId ?? '', licenceNumber: body.licenceNumber ?? '', payoutNumber: body.payoutNumber ?? '', tractorId: body.tractorId ?? undefined, active: body.active ?? true, mustChangePassword: body.mustChangePassword ?? false };
  }
  async listOwnerJobs(ownerId: string, filters?: { tractorId?: string; driverId?: string; date?: string }): Promise<T.Job[]> {
    const params = new URLSearchParams();
    if (filters?.tractorId) params.set('tractorId', filters.tractorId);
    if (filters?.driverId) params.set('driverId', filters.driverId);
    if (filters?.date) params.set('date', filters.date);
    const query = params.size ? `?${params.toString()}` : '';
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/jobs${query}`);
    const body = await responseJson(response) as Array<{ id: string; farmerId?: string; farmerName?: string; saccoId?: string; ownerId?: string; driverId?: string; tractorId?: string; acres: number; status: string; total?: number; totalAmount?: number; split?: { tractorOwner: number; driver: number; sacco: number; aggregator: number; payAssure: number }; createdAt?: string }>;
    return body.map(mapApiJob);
  }
  async getOwnerDashboard(ownerId: string): Promise<T.DashboardFigures> {
    const response = await apiFetch(`/owners/${encodeURIComponent(ownerId)}/dashboard`);
    return await responseJson(response) as T.DashboardFigures;
  }
  async listAvailableFarmers(driverId: string, search?: string): Promise<T.Farmer[]> {
    const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const response = await apiFetch(`/drivers/${encodeURIComponent(driverId)}/farmers${query}`);
    const body = await responseJson(response) as Array<{ id: string; saccoId: string; name: string; phone: string; location?: string; nationalId?: string; active: boolean }>;
    return body.map((farmer) => ({ id: farmer.id, saccoId: farmer.saccoId, name: farmer.name, phone: farmer.phone, location: farmer.location, nationalId: farmer.nationalId, active: farmer.active }));
  }
  async listDriverTractors(driverId: string): Promise<T.Tractor[]> {
    const response = await apiFetch(`/drivers/${encodeURIComponent(driverId)}/tractors`);
    const body = await responseJson(response) as Array<{ id: string; ownerId: string; registrationPlate: string; make?: string; model?: string; year?: number; nickname: string; notes?: string; active: boolean }>;
    return body.map((tractor) => ({ id: tractor.id, ownerId: tractor.ownerId, registrationPlate: tractor.registrationPlate, make: tractor.make ?? '', model: tractor.model ?? '', year: tractor.year ?? 0, nickname: tractor.nickname, notes: tractor.notes ?? '', active: tractor.active }));
  }
  async getRateCard(): Promise<T.RateCard> {
    const response = await apiFetch('/admin/rate-card/plowing');
    const body = await responseJson(response) as { pricePerAcre: number; tractorOwnerPerAcre: number; driverPerAcre: number; saccoPerAcre: number; aggregatorPerAcre: number; platformPerAcre: number };
    return { acresRate: body.pricePerAcre, ownerPerAcre: body.tractorOwnerPerAcre, driverPerAcre: body.driverPerAcre, saccoPerAcre: body.saccoPerAcre, aggregatorPerAcre: body.aggregatorPerAcre, payAssurePerAcre: body.platformPerAcre };
  }
  async createAndPromptJob(input: { driverId: string; tractorId: string; farmerPhone: string; acres: number; idempotencyKey?: string }): Promise<T.CreateJobPaymentResult> {
    if (!Number.isInteger(input.acres) || input.acres <= 0) throw new Error('Acres must be a positive integer');
    const farmerPhone = requireKenyanPhoneNumber(input.farmerPhone);
    const idempotencyKey = input.idempotencyKey || randomUUID();
    const response = await apiFetch('/jobs', { method: 'POST', headers: { 'X-PayAssure-Idempotency-Key': idempotencyKey }, body: JSON.stringify({ driverId: input.driverId, tractorId: input.tractorId, farmerPhone, acres: input.acres, idempotencyKey }) });
    const body = await responseJson(response) as { jobId: string; paymentId: string; total: number; status: T.PaymentStatus };
    if (!body.paymentId) throw new Error('The payment could not be started because no payment ID was returned.');
    return { job: mapApiJob(body), jobId: body.jobId, paymentId: body.paymentId, total: body.total, status: body.status };
  }
  async getPaymentStatus(paymentId: string): Promise<T.PaymentStatusResult> {
    const response = await apiFetch(`/payments/${encodeURIComponent(paymentId)}/status`);
    return await responseJson(response) as T.PaymentStatusResult;
  }
  async getPaymentEvents(paymentId: string): Promise<import('../payment-events').PaymentWebhookEvent[]> {
    const response = await apiFetch(`/payments/${encodeURIComponent(paymentId)}/events`);
    const body = await responseJson(response) as { events: import('../payment-events').PaymentWebhookEvent[] };
    return body.events ?? [];
  }
  async getJobStatus(jobId: string): Promise<T.Job> {
    const response = await apiFetch(`/jobs/${jobId}`);
    const body = await responseJson(response) as { id: string; driverId: string; tractorId: string; farmerId: string; acres: number; totalAmount: number; status: string; payments?: Array<{ splits?: Array<{ partyRole: string; amount: number }> }> };
    return mapApiJob(body);
  }
  async listTodayJobs(driverId: string): Promise<T.Job[]> {
    const date = new Date().toISOString().slice(0, 10);
    const response = await apiFetch(`/jobs/driver/${encodeURIComponent(driverId)}?date=${date}`);
    const body = await responseJson(response) as Array<{ id: string; acres: number; totalAmount: number; status: string }>;
    return body.map(mapApiJob);
  }
  async getJobSplit(jobId: string): Promise<{ job: T.Job; split: T.Job['split'] }> {
    const job = await this.getJobStatus(jobId);
    return { job, split: job.split };
  }
  async rePromptJob(jobId: string): Promise<T.Job> { void jobId; return unavailable('job re-prompt'); }
  async listRegisteredSaccos(): Promise<T.Sacco[]> {
    const response = await apiFetch('/parties/saccos');
    const body = await responseJson(response) as Array<{ id: string; name: string }>;
    return body.map((sacco) => ({ id: sacco.id, name: sacco.name, registrationNumber: '', contactPerson: '', phone: '', payoutNumber: '' }));
  }

  private async listAdminJobs(): Promise<T.Job[]> {
    const response = await apiFetch('/admin/jobs');
    const body = await responseJson(response) as Array<{ id: string; acres: number; totalAmount: number; status: string }>;
    return body.map(mapApiJob);
  }
}

function mapApiJob(body: {
  id?: string;
  jobId?: string;
  acres?: number;
  totalAmount?: number;
  total?: number;
  status: string;
  driverId?: string;
  driverName?: string;
  tractorId?: string;
  tractorRegistrationPlate?: string;
  tractorNumber?: string;
  tractor?: { registrationPlate?: string; registration?: string };
  farmerId?: string;
  farmerName?: string;
  saccoId?: string;
  ownerId?: string;
  createdAt?: string;
  split?: { tractorOwner: number; driver: number; sacco: number; aggregator: number; payAssure: number };
  payments?: Array<{ splits?: Array<{ partyRole: string; amount: number; payoutStatus?: T.PayoutStatus }> }>;
}): T.Job {
  const acres = body.acres || 0;
  const total = body.totalAmount ?? body.total ?? 0;
  const status = body.status === 'AWAITING_PAYMENT' ? 'AWAITING_PAYMENT' : body.status === 'PAID' ? 'PAID' : body.status === 'SPLIT_COMPLETED' ? 'SPLIT_COMPLETED' : body.status === 'FAILED' ? 'FAILED' : body.status === 'CREATED' ? 'CREATED' : 'AWAITING_PAYMENT';
  const splits = body.payments?.flatMap((payment) => payment.splits || []) || [];
  const splitAmount = (role: string, fallback: number) => splits.find((split) => split.partyRole === role)?.amount ?? fallback;
  const split = body.split ?? {
    tractorOwner: splitAmount('TRACTOR_OWNER', Math.round(acres * 3100)),
    driver: splitAmount('DRIVER', Math.round(acres * 200)),
    sacco: splitAmount('SACCO', Math.round(acres * 100)),
    aggregator: splitAmount('AGGREGATOR', Math.round(acres * 50)),
    payAssure: splitAmount('PLATFORM', Math.round(acres * 50)),
  };
  const payouts = body.payments?.flatMap((payment) => (payment.splits || []).filter((split) => split.payoutStatus).map((split) => ({ status: split.payoutStatus as T.PayoutStatus, amount: split.amount, partyRole: split.partyRole }))) ?? [];
  return {
    id: body.id || body.jobId || '',
    farmerId: body.farmerId || '',
    farmerName: body.farmerName || '',
    driverName: body.driverName || '',
    tractorRegistrationPlate: body.tractorRegistrationPlate || body.tractorNumber || body.tractor?.registrationPlate || body.tractor?.registration || '',
    saccoId: body.saccoId || '',
    ownerId: body.ownerId || '',
    driverId: body.driverId || '',
    tractorId: body.tractorId || '',
    acres,
    status,
    total,
    split,
    payouts,
    createdAt: body.createdAt || new Date().toISOString(),
  };
}
