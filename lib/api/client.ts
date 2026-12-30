import type {
  AuthResult, ChangePasswordRequest, DashboardFigures, Driver, Farmer, FarmerUpdate, ForgotPasswordRequest, Job, LoginRequest,
  OneTimeCodeRequest, Owner, OwnerRegistration, RateCard, ResetPasswordRequest, Sacco, SaccoRegistration,
  Tractor, User, VerifyCodeRequest,
} from '../types';

export interface FarmApiClient {
  login(request: LoginRequest): Promise<AuthResult>;
  registerSacco(request: SaccoRegistration): Promise<AuthResult>;
  registerOwner(request: OwnerRegistration): Promise<AuthResult>;
  sendOneTimeCode(request: OneTimeCodeRequest): Promise<{ sent: boolean }>;
  verifyOneTimeCode(request: VerifyCodeRequest): Promise<{ verified: boolean }>;
  forgotPassword(request: ForgotPasswordRequest): Promise<{ message: string }>;
  resetPassword(request: ResetPasswordRequest): Promise<{ message: string }>;
  changePassword(request: ChangePasswordRequest): Promise<{ changed: boolean; mustChangePassword: boolean }>;
  getCurrentUser(): Promise<User | null>;
  refreshSession(refreshToken: string): Promise<AuthResult>;
  logout(refreshToken: string): Promise<{ loggedOut: boolean }>;

  listSaccoFarmers(saccoId: string, search?: string, includeInactive?: boolean): Promise<Farmer[]>;
  registerFarmer(input: Omit<Farmer, 'id' | 'active'>): Promise<Farmer>;
  updateFarmer(saccoId: string, id: string, input: FarmerUpdate): Promise<void>;
  setFarmerStatus(saccoId: string, id: string, active: boolean): Promise<void>;
  deleteFarmer(saccoId: string, id: string): Promise<{ deleted: boolean; id: string }>;
  listSaccoOwners(saccoId: string): Promise<Owner[]>;
  approveOwner(saccoId: string, id: string): Promise<Owner>;
  rejectOwner(saccoId: string, id: string): Promise<Owner>;
  setOwnerStatus(saccoId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<Owner>;
  deleteSaccoOwner(saccoId: string, id: string): Promise<{ deleted: boolean; id: string }>;
  listSaccoJobs(saccoId: string, filters?: { date?: string; status?: string }): Promise<Job[]>;
  getSaccoDashboard(saccoId: string): Promise<DashboardFigures>;

  listOwnerTractors(ownerId: string): Promise<Tractor[]>;
  createTractor(input: Omit<Tractor, 'id' | 'active'>): Promise<Tractor>;
  updateTractor(ownerId: string, id: string, input: Partial<Omit<Tractor,'year'>> & {year?: number | null}): Promise<Tractor>;
  setTractorStatus(ownerId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<Tractor>;
  deleteTractor(ownerId: string, id: string): Promise<{ deleted: boolean }>;
  listOwnerDrivers(ownerId: string): Promise<Driver[]>;
  createDriver(input: Omit<Driver, 'id' | 'active' | 'mustChangePassword'> & { email: string }): Promise<Driver>;
  updateDriver(ownerId: string, id: string, input: Partial<Driver>): Promise<Driver>;
  deactivateDriver(ownerId: string, id: string): Promise<{ deactivated: boolean }>;
  setDriverStatus(ownerId: string, id: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<Driver>;
  deleteDriver(ownerId: string, id: string): Promise<{ deleted: boolean }>;
  assignDriver(ownerId: string, driverId: string, tractorId: string): Promise<Driver>;
  unassignDriver(ownerId: string, driverId: string, tractorId: string): Promise<Driver>;
  listOwnerJobs(ownerId: string, filters?: { tractorId?: string; driverId?: string; date?: string }): Promise<Job[]>;
  getOwnerDashboard(ownerId: string): Promise<DashboardFigures>;

  listAvailableFarmers(driverId: string, search?: string): Promise<Farmer[]>;
  listDriverTractors(driverId: string): Promise<Tractor[]>;
  getRateCard(): Promise<RateCard>;
  createAndPromptJob(input: { driverId: string; tractorId: string; farmerPhone: string; acres: number; idempotencyKey?: string }): Promise<import('../types').CreateJobPaymentResult>;
  getPaymentStatus(paymentId: string): Promise<import('../types').PaymentStatusResult>;
  getPaymentEvents(paymentId: string): Promise<import('../payment-events').PaymentWebhookEvent[]>;
  getJobStatus(jobId: string): Promise<Job>;
  listTodayJobs(driverId: string): Promise<Job[]>;
  getJobSplit(jobId: string): Promise<{ job: Job; split: Job['split'] }>;
  rePromptJob(jobId: string): Promise<Job>;
  listRegisteredSaccos(): Promise<Sacco[]>;
}
