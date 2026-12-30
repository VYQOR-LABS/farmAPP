export type Role = 'DRIVER' | 'SACCO' | 'TRACTOR_OWNER' | 'OWNER';
export type OwnerApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type OwnerAccountStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type OwnerStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type JobStatus = 'CREATED' | 'AWAITING_PAYMENT' | 'WAITING' | 'PAID' | 'SPLIT_COMPLETED' | 'FAILED';
export type PayoutStatus = 'PENDING' | 'QUEUED' | 'PROCESSING' | 'SUBMITTED' | 'SUCCESSFUL' | 'FAILED' | 'TIMEOUT' | 'REQUIRES_REVIEW';

export interface User {
  id: string;
  role: Role;
  name: string;
  phone: string;
  email?: string;
  nationalId?: string;
  payoutNumber?: string;
  username?: string;
  mustChangePassword?: boolean;
  status?: 'pending' | 'active' | 'rejected' | 'suspended' | 'deactivated';
  home?: 'driver' | 'sacco' | 'owner' | 'pending' | 'not_allowed';
  partyId?: string;
  ownerStatus?: OwnerStatus;
  saccoId?: string;
  ownerId?: string;
}

export interface Sacco { id: string; name: string; registrationNumber: string; contactPerson: string; phone: string; payoutNumber: string }
export interface Farmer { id: string; saccoId: string; name: string; phone: string; location?: string; nationalId?: string; active: boolean }
export type FarmerUpdate = Partial<Pick<Farmer, 'name' | 'phone'>> & {
  location?: string | null;
  nationalId?: string | null;
};
export interface Owner { id: string; name: string; phone: string; nationalId: string; payoutNumber: string; saccoId: string; status: OwnerApprovalStatus; accountStatus: OwnerAccountStatus }
export interface Tractor { id: string; ownerId: string; registrationPlate: string; make: string; model: string; year: number; nickname: string; notes?: string; active: boolean }
export interface Driver { id: string; ownerId: string; name: string; phone: string; email?: string; nationalId: string; licenceNumber: string; payoutNumber: string; tractorId?: string; active: boolean; mustChangePassword: boolean }

export interface RateCard {
  acresRate: number;
  ownerPerAcre: number;
  driverPerAcre: number;
  saccoPerAcre: number;
  aggregatorPerAcre: number;
  payAssurePerAcre: number;
}

export interface PayoutSummary {
  status: PayoutStatus;
  amount: number;
  partyRole?: string;
  submittedAt?: string;
}

export interface ReconciliationSummary {
  mpesaAmount?: number;
  collectedMpesaAmount?: number;
  allocatedAmount?: number;
  allocationMismatch?: number;
  successfulActualPayoutAmount?: number;
  submittedPayoutAmount?: number;
  payoutStatusCounts?: Partial<Record<PayoutStatus, number>>;
  successfulPaymentsWithoutSplits?: number;
  openDiscrepancies?: unknown[];
}

export interface JobSplit {
  tractorOwner: number;
  driver: number;
  sacco: number;
  aggregator: number;
  payAssure: number;
}

export interface Job {
  id: string;
  farmerId: string;
  farmerName: string;
  driverName?: string;
  tractorRegistrationPlate?: string;
  saccoId: string;
  ownerId: string;
  driverId: string;
  tractorId: string;
  acres: number;
  remarks?: string;
  status: JobStatus;
  total: number;
  split: JobSplit;
  createdAt: string;
  payouts?: PayoutSummary[];
}

export interface LoginRequest { email: string; password: string }
export interface SaccoRegistration { name: string; registrationNumber: string; contactPerson: string; email: string; phone: string; payoutNumber: string; password: string }
export interface OwnerRegistration { name: string; email: string; phone: string; nationalId: string; payoutNumber: string; saccoId: string; password: string }
export interface OneTimeCodeRequest { phone: string; purpose: 'registration' | 'password_reset' }
export interface VerifyCodeRequest { phone: string; code: string; purpose: 'registration' | 'password_reset' }
export interface ChangePasswordRequest { currentPassword: string; newPassword: string }
export interface ForgotPasswordRequest { email: string }
export interface ResetPasswordRequest { email: string; otp: string; newPassword: string }

export interface DashboardFigures {
  farmers?: number;
  approvedOwners?: number;
  pendingOwners?: number;
  tractors?: number;
  drivers?: number;
  jobsThisMonth: number;
  earningsThisMonth: number;
}

export interface AuthResult { user: User; sessionToken: string; accessToken?: string; refreshToken?: string; expiresIn?: number; refreshExpiresIn?: number }

export type PaymentStatus =
  | 'INITIATING'
  | 'PENDING'
  | 'PROCESSING'
  | 'PROMPT_SENT'
  | 'PAID'
  | 'PAYOUT_PROCESSING'
  | 'COMPLETED'
  | 'SUCCESS'
  | 'FAILED'
  | 'CANCELLED'
  | 'TIMEOUT';

export interface PaymentStatusResult {
  paymentId: string;
  status: PaymentStatus;
  message: string;
  eventId?: string;
  sequence?: number;
  failureReason: string | null;
  failureStage?: string | null;
  resultCode: number | null;
  receiptNumber: string | null;
  expiresAt: string | null;
  completedAt: string | null;
  final: boolean;
}

export interface CreateJobPaymentResult {
  job: Job;
  jobId: string;
  paymentId: string;
  total: number;
  status: PaymentStatus;
}
