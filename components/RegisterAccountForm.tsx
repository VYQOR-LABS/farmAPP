'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck, Tractor, Users } from 'lucide-react';
import BrandLockup from '@/components/BrandLockup';
import { useToast } from '@/components/ToastProvider';
import type { OwnerRegistration, Role, Sacco, SaccoRegistration } from '@/lib/types';
import { apiFetch } from '@/lib/api/browser';
import { formatKenyanPhoneNumber, getKenyanPhoneNumberError, KENYAN_PHONE_ERROR } from '@/lib/phone-number';

type RegistrationRole = Extract<Role, 'SACCO' | 'TRACTOR_OWNER'>;
type SelectedRegistrationRole = RegistrationRole | '';
type RegistrationStep = 1 | 2 | 3;
type RegistrationForm = {
  name: string;
  registrationNumber: string;
  contactPerson: string;
  email: string;
  phone: string;
  payoutNumber: string;
  nationalId: string;
  saccoId: string;
  password: string;
};
type RegistrationPhoneField = 'phone' | 'payoutNumber';
type RegistrationField = {
  name: keyof RegistrationForm;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'password';
};

const saccoSpecificFields: RegistrationField[] = [
  { name: 'registrationNumber', label: 'Registration number' },
  { name: 'contactPerson', label: 'Contact person' },
];

const ownerSpecificFields: RegistrationField[] = [
  { name: 'nationalId', label: 'National ID number' },
];

const stepLabels = ['Shared details', 'Account specifics', 'Credentials'] as const;

export default function RegisterAccountForm() {
  const router = useRouter();
  const toast = useToast();
  const [role, setRole] = useState<SelectedRegistrationRole>('');
  const [step, setStep] = useState<RegistrationStep>(1);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [phoneErrors, setPhoneErrors] = useState<Record<RegistrationPhoneField, string>>({ phone: '', payoutNumber: '' });
  const [saccos, setSaccos] = useState<Sacco[]>([]);
  const [saccosLoading, setSaccosLoading] = useState(false);
  const [saccosError, setSaccosError] = useState('');
  const [form, setForm] = useState<RegistrationForm>({
    name: '',
    registrationNumber: '',
    contactPerson: '',
    email: '',
    phone: '',
    payoutNumber: '',
    nationalId: '',
    saccoId: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function syncStepFromUrl() {
      const url = new URL(window.location.href);
      const requestedStep = url.searchParams.get('step');
      const parsedStep: RegistrationStep = requestedStep === '2' ? 2 : requestedStep === '3' ? 3 : 1;
      const nextStep = parsedStep > 1 && !role ? 1 : parsedStep;

      if (requestedStep !== String(nextStep)) {
        url.searchParams.set('step', String(nextStep));
        window.history.replaceState({ registrationStep: nextStep }, '', `${url.pathname}${url.search}${url.hash}`);
      }

      setStep(nextStep);
    }

    syncStepFromUrl();
    window.addEventListener('popstate', syncStepFromUrl);
    return () => window.removeEventListener('popstate', syncStepFromUrl);
  }, [role]);

  useEffect(() => {
    if (role !== 'TRACTOR_OWNER') return;

    const controller = new AbortController();
    async function loadSaccos() {
      setSaccosLoading(true);
      setSaccosError('');
      try {
        const response = await apiFetch('/api/saccos', { signal: controller.signal });
        const data = await response.json() as { saccos?: Sacco[]; error?: string };
        if (!response.ok) throw new Error(data.error || 'Could not load Saccos');
        const registeredSaccos = data.saccos ?? [];
        setSaccos(registeredSaccos);
        if (registeredSaccos.length > 0) {
          setForm(current => ({ ...current, saccoId: current.saccoId || registeredSaccos[0].id }));
        }
      } catch (caught) {
        if (!controller.signal.aborted) {
          setSaccosError(caught instanceof Error ? caught.message : 'Could not load Saccos');
        }
      } finally {
        if (!controller.signal.aborted) setSaccosLoading(false);
      }
    }

    void loadSaccos();
    return () => controller.abort();
  }, [role]);

  function update<K extends keyof RegistrationForm>(key: K, value: RegistrationForm[K]) {
    setForm(current => ({ ...current, [key]: value }));
  }

  function updatePhone(field: RegistrationPhoneField, value: string) {
    update(field, value);
    setPhoneErrors(current => ({
      ...current,
      [field]: current[field] ? getKenyanPhoneNumberError(value) : '',
    }));
  }

  function navigateToStep(nextStep: RegistrationStep) {
    const params = new URLSearchParams(window.location.search);
    params.set('step', String(nextStep));
    window.history.pushState({ registrationStep: nextStep }, '', `${window.location.pathname}?${params.toString()}`);
    setStep(nextStep);
    setError('');
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (step === 1) {
      const nextPhoneErrors = {
        phone: getKenyanPhoneNumberError(form.phone) || (formatKenyanPhoneNumber(form.phone) ? '' : KENYAN_PHONE_ERROR),
        payoutNumber: getKenyanPhoneNumberError(form.payoutNumber) || (formatKenyanPhoneNumber(form.payoutNumber) ? '' : KENYAN_PHONE_ERROR),
      };
      setPhoneErrors(nextPhoneErrors);
      if (nextPhoneErrors.phone || nextPhoneErrors.payoutNumber) return;
      navigateToStep(2);
      return;
    }
    if (step === 2) {
      navigateToStep(3);
      return;
    }
    if (!role) {
      navigateToStep(1);
      setError('Select an account type.');
      return;
    }
    const formattedPhone = formatKenyanPhoneNumber(form.phone);
    const formattedPayoutNumber = formatKenyanPhoneNumber(form.payoutNumber);
    if (!formattedPhone || !formattedPayoutNumber) {
      setPhoneErrors({
        phone: formattedPhone ? '' : KENYAN_PHONE_ERROR,
        payoutNumber: formattedPayoutNumber ? '' : KENYAN_PHONE_ERROR,
      });
      navigateToStep(1);
      return;
    }
    const sharedDetailsComplete = Boolean(
      form.name.trim() && form.email.trim() && form.phone.trim() && form.payoutNumber.trim(),
    );
    if (!sharedDetailsComplete) {
      navigateToStep(1);
      setError('Complete the shared details before registering.');
      return;
    }
    const specificDetailsComplete = role === 'SACCO'
      ? Boolean(form.registrationNumber.trim() && form.contactPerson.trim())
      : Boolean(form.nationalId.trim() && form.saccoId);
    if (!specificDetailsComplete) {
      navigateToStep(2);
      setError('Complete the account specifics before registering.');
      return;
    }
    if (form.password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');

    const registration = role === 'SACCO'
      ? {
          endpoint: '/api/auth/register/sacco',
          payload: {
            name: form.name,
            registrationNumber: form.registrationNumber,
            contactPerson: form.contactPerson,
            email: form.email,
            phone: formattedPhone,
            payoutNumber: formattedPayoutNumber,
            password: form.password,
          } satisfies SaccoRegistration,
          successMessage: 'SACCO registered successfully',
          destination: '/sacco',
        }
      : {
          endpoint: '/api/auth/register/owner',
          payload: {
            name: form.name,
            email: form.email,
            phone: formattedPhone,
            nationalId: form.nationalId,
            payoutNumber: formattedPayoutNumber,
            saccoId: form.saccoId,
            password: form.password,
          } satisfies OwnerRegistration,
          successMessage: 'Registration submitted for approval',
          destination: '/owner',
        };

    try {
      const response = await apiFetch(registration.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registration.payload),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not register');

      toast(registration.successMessage, 'success');
      router.push(registration.destination);
      router.refresh();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Could not register';
      setError(message);
      toast(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  const canRegister = role === 'SACCO' || (role === 'TRACTOR_OWNER' && !saccosLoading && saccos.length > 0);
  const specificFields = role === 'SACCO' ? saccoSpecificFields : ownerSpecificFields;

  return (
    <main className="register-screen min-h-dvh bg-[#FFF8F1] lg:grid lg:grid-cols-2">
      <section className="field-image-register hidden min-h-dvh flex-col justify-between p-12 text-white lg:flex">
        <Link href="/" className="flex items-center gap-3 self-center"><BrandLockup tone="light" size="large" /></Link>
        <div className="max-w-xl">
          <p className="mb-4 text-sm font-semibold uppercase text-[#FFEDD5]">Join Mavuno</p>
          <h1 className="text-6xl font-semibold leading-[1.02]">Every acre accounted for.</h1>
          <p className="mt-5 max-w-lg text-lg text-[#FFEDD5]">Set up your SACCO or tractor owner account to manage field work and payments.</p>
        </div>
        <div className="flex gap-8 text-sm font-medium text-[#FFEDD5]">
          <span className="flex items-center gap-2"><Tractor size={18}/> Tractors</span>
          <span className="flex items-center gap-2"><Users size={18}/> Saccos</span>
          <span className="flex items-center gap-2"><ShieldCheck size={18}/> Secure</span>
        </div>
      </section>
      <section className="register-panel flex min-h-dvh items-center px-5 py-6 sm:px-10 lg:px-[6vw]">
        <div className="mx-auto w-full max-w-[520px]">
          <div className="mb-8 flex justify-center lg:hidden"><BrandLockup tone="dark" size="large" /></div>
          <div className="register-card card p-5 sm:p-6">
            <div className="register-card-heading mb-6 text-center">
              <p className="mb-2 text-sm font-semibold text-[#C2410C]">Step {step} of 3</p>
              <h2 id="registration-step-title" className="text-page-title font-semibold leading-tight">
                {step === 1 ? 'Your details' : step === 2 ? 'Account specifics' : 'Set up credentials'}
              </h2>
            </div>
            <div className="register-progress mb-6">
              <div className="register-progress-label mb-2 flex justify-between gap-3 text-xs font-semibold text-[#57534E]">
                <span>Step {step}</span>
                <span>{stepLabels[step - 1]}</span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-[#FFEDD5]"
                role="progressbar"
                aria-label={`Registration progress: step ${step} of 3`}
                aria-valuemin={1}
                aria-valuemax={3}
                aria-valuenow={step}
              >
                <div className="h-full rounded-full bg-[#C2410C] transition-[width] duration-200" style={{ width: `${(step / 3) * 100}%` }} />
              </div>
            </div>

            <form onSubmit={submit} aria-labelledby="registration-step-title" className="register-wizard-form space-y-4 lg:space-y-2">
              {step === 1 && (
                <>
                  <div>
                    <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="role">Account type</label>
                    <select id="role" className="field-input" value={role} onChange={event => { setRole(event.target.value as SelectedRegistrationRole); setError(''); }} required>
                      <option value="" disabled>Select an account type</option>
                      <option value="SACCO">SACCO</option>
                      <option value="TRACTOR_OWNER">Tractor owner</option>
                    </select>
                  </div>
                  <div>
                    <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="name">
                      {role === 'SACCO' ? 'SACCO name' : role === 'TRACTOR_OWNER' ? 'Full name' : 'Full name or SACCO name'}
                    </label>
                    <input id="name" autoComplete={role === 'SACCO' ? 'organization' : 'name'} className="field-input" value={form.name} onChange={event => update('name', event.target.value)} required />
                  </div>
                  <div>
                    <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="email">Email address</label>
                    <input id="email" type="email" autoComplete="email" className="field-input" value={form.email} onChange={event => update('email', event.target.value)} required />
                  </div>
                  <div>
                    <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="phone">Phone number</label>
                    <input id="phone" type="tel" autoComplete="tel" className="field-input" value={form.phone} onChange={event => updatePhone('phone', event.target.value)} onBlur={() => setPhoneErrors(current => ({ ...current, phone: getKenyanPhoneNumberError(form.phone) }))} aria-invalid={Boolean(phoneErrors.phone)} aria-describedby={phoneErrors.phone ? 'phone-error' : undefined} required />
                    {phoneErrors.phone && <p id="phone-error" role="alert" className="mt-1 text-xs font-medium text-red-800">{phoneErrors.phone}</p>}
                  </div>
                  <div>
                    <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="payoutNumber">M-Pesa payout number</label>
                    <input id="payoutNumber" type="tel" autoComplete="tel" className="field-input" value={form.payoutNumber} onChange={event => updatePhone('payoutNumber', event.target.value)} onBlur={() => setPhoneErrors(current => ({ ...current, payoutNumber: getKenyanPhoneNumberError(form.payoutNumber) }))} aria-invalid={Boolean(phoneErrors.payoutNumber)} aria-describedby={phoneErrors.payoutNumber ? 'payoutNumber-error' : undefined} required />
                    {phoneErrors.payoutNumber && <p id="payoutNumber-error" role="alert" className="mt-1 text-xs font-medium text-red-800">{phoneErrors.payoutNumber}</p>}
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  {specificFields.map(field => (
                    <div key={field.name}>
                      <label className="register-field-label mb-2 block text-sm font-medium" htmlFor={field.name}>{field.label}</label>
                      <input id={field.name} className="field-input" value={form[field.name]} onChange={event => update(field.name, event.target.value)} required />
                    </div>
                  ))}
                  {role === 'TRACTOR_OWNER' && (
                    <div>
                      <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="saccoId">Sacco to join</label>
                      <select id="saccoId" className="field-input" value={form.saccoId} onChange={event => update('saccoId', event.target.value)} required>
                        <option value="" disabled>{saccosLoading ? 'Loading Saccos...' : 'Select a Sacco'}</option>
                        {saccos.map(sacco => <option key={sacco.id} value={sacco.id}>{sacco.name}</option>)}
                      </select>
                      {saccosError && <p role="alert" className="mt-2 text-sm font-medium text-red-800">{saccosError}</p>}
                      {!saccosLoading && !saccosError && saccos.length === 0 && <p className="mt-2 text-sm text-[#57534E]">No Saccos are available to join yet.</p>}
                    </div>
                  )}
                </>
              )}

              {step === 3 && (
                <>
                  <div>
                    <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="password">Password</label>
                    <div className="relative">
                      <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" className="field-input pr-12" value={form.password} onChange={event => { update('password', event.target.value); setError(''); }} required />
                      <button type="button" data-no-button-loading="true" onClick={() => setShowPassword(value => !value)} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#57534E]" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="register-field-label mb-2 block text-sm font-medium" htmlFor="confirmPassword">Confirm password</label>
                    <div className="relative">
                      <input id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" className="field-input pr-12" value={confirmPassword} onChange={event => { setConfirmPassword(event.target.value); setError(''); }} required />
                      <button type="button" data-no-button-loading="true" onClick={() => setShowConfirmPassword(value => !value)} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#57534E]" aria-label={showConfirmPassword ? 'Hide confirmed password' : 'Show confirmed password'}>
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>}
              <div className="register-wizard-actions grid grid-cols-[minmax(0,1fr)_auto] gap-3 pt-2 lg:gap-2 lg:pt-0">
                {step === 1 ? (
                  <>
                    <button type="submit" className="tap-button flex min-w-0 items-center justify-center gap-2 bg-[#C2410C] px-3 text-sm text-white sm:px-4">
                      Continue <ArrowRight size={18} />
                    </button>
                    <Link href="/login" className="tap-button flex items-center justify-center gap-2 whitespace-nowrap border border-[#D6D3D1] bg-white px-2 text-xs font-semibold text-[#431407] hover:border-[#C2410C] hover:bg-[#FFF8F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C] sm:px-4 sm:text-sm">
                      <ArrowLeft size={16} />Back to sign in
                    </Link>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => navigateToStep((step - 1) as RegistrationStep)} className="tap-button flex items-center justify-center gap-2 border border-[#D6D3D1] bg-white px-3 text-sm font-semibold text-[#431407] hover:bg-[#FFF8F1]">
                      <ArrowLeft size={18} />Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading || (step === 2 && role === 'TRACTOR_OWNER' && (saccosLoading || saccos.length === 0)) || (step === 3 && !canRegister)}
                      className="tap-button flex min-w-0 items-center justify-center gap-2 bg-[#C2410C] px-3 text-sm text-white disabled:opacity-50 sm:px-4"
                    >
                      {step === 3 ? loading ? 'Registering...' : role === 'SACCO' ? 'Register SACCO' : 'Send approval request' : 'Continue'}
                      {step < 3 && <ArrowRight size={18} />}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
