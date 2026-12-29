'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Sprout, Tractor } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import type { OwnerRegistration, Role, Sacco, SaccoRegistration } from '@/lib/types';
import { apiFetch } from '@/lib/api/browser';

type RegistrationRole = Extract<Role, 'SACCO' | 'TRACTOR_OWNER'>;
type SelectedRegistrationRole = RegistrationRole | '';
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
type RegistrationField = {
  name: keyof RegistrationForm;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'password';
};

const saccoFields: RegistrationField[] = [
  { name: 'name', label: 'Sacco name' },
  { name: 'registrationNumber', label: 'Registration number' },
  { name: 'contactPerson', label: 'Contact person' },
  { name: 'email', label: 'Email address', type: 'email' },
  { name: 'phone', label: 'Phone number', type: 'tel' },
  { name: 'payoutNumber', label: 'M-Pesa payout number', type: 'tel' },
  { name: 'password', label: 'Password', type: 'password' },
];

const ownerFields: RegistrationField[] = [
  { name: 'name', label: 'Full name' },
  { name: 'email', label: 'Email address', type: 'email' },
  { name: 'phone', label: 'Phone number', type: 'tel' },
  { name: 'nationalId', label: 'National ID number' },
  { name: 'payoutNumber', label: 'M-Pesa payout number', type: 'tel' },
  { name: 'password', label: 'Password', type: 'password' },
];

export default function RegisterAccountForm() {
  const router = useRouter();
  const toast = useToast();
  const [role, setRole] = useState<SelectedRegistrationRole>('');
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

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role) {
      setError('Select an account type.');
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
            phone: form.phone,
            payoutNumber: form.payoutNumber,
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
            phone: form.phone,
            nationalId: form.nationalId,
            payoutNumber: form.payoutNumber,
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

  const fields = role === '' ? [] : role === 'SACCO' ? saccoFields : ownerFields;
  const canSubmit = role !== '' && !loading && (role === 'SACCO' || (!saccosLoading && saccos.length > 0));

  return (
    <main className="min-h-dvh bg-[#FFF8F1] px-4 py-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="field-image-register hidden min-h-[calc(100dvh-48px)] flex-col justify-between rounded-[18px] p-5 text-white lg:flex">
        <div><Sprout size={32} /><p className="mt-4 text-xl font-semibold">PayAssure<br />Farm App</p></div>
        <p className="max-w-[180px] text-sm text-[#FFEDD5]">Every acre accounted for.</p>
      </aside>
      <div className="mx-auto w-full max-w-[620px] lg:px-10 lg:py-6">
        <Link href="/login" className="mb-6 flex items-center gap-2 text-sm font-semibold text-[#C2410C]"><ArrowLeft size={18} />Back to sign in</Link>
        <div className="card p-5">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-[#C2410C] text-white"><Tractor /></span>
            <div><h1 className="text-2xl font-semibold">Register account</h1><p className="mt-1 text-sm text-[#57534E]">Choose the account type you want to create.</p></div>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="role">Account type</label>
              <select id="role" className="field-input" value={role} onChange={event => { setRole(event.target.value as SelectedRegistrationRole); setError(''); }} required>
                <option value="" disabled>Select an account type</option>
                <option value="SACCO">SACCO</option>
                <option value="TRACTOR_OWNER">Tractor owner</option>
              </select>
            </div>
            {fields.map(field => (
              <div key={field.name}>
                <label className="mb-2 block text-sm font-medium" htmlFor={field.name}>{field.label}</label>
                <input
                  id={field.name}
                  type={field.type ?? 'text'}
                  autoComplete={field.name === 'password' ? 'new-password' : undefined}
                  className="field-input"
                  value={form[field.name]}
                  onChange={event => update(field.name, event.target.value)}
                  required
                />
              </div>
            ))}
            {role === 'TRACTOR_OWNER' && (
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="saccoId">Sacco to join</label>
                <select id="saccoId" className="field-input" value={form.saccoId} onChange={event => update('saccoId', event.target.value)} required>
                  <option value="" disabled>{saccosLoading ? 'Loading Saccos...' : 'Select a Sacco'}</option>
                  {saccos.map(sacco => <option key={sacco.id} value={sacco.id}>{sacco.name}</option>)}
                </select>
                {saccosError && <p role="alert" className="mt-2 text-sm font-medium text-red-800">{saccosError}</p>}
                {!saccosLoading && !saccosError && saccos.length === 0 && <p className="mt-2 text-sm text-[#57534E]">No Saccos are available to join yet.</p>}
              </div>
            )}
            {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>}
            <button disabled={!canSubmit} className="tap-button w-full bg-[#C2410C] text-white disabled:opacity-50">
              {loading ? 'Registering...' : role === '' ? 'Select account type' : role === 'SACCO' ? 'Register SACCO' : 'Send approval request'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
