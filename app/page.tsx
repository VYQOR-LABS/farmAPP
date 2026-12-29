import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export const instant = false;

export default async function Home() {
  const cookieStore = await cookies();
  const role = cookieStore.get('payassure-role')?.value;
  if (role === 'DRIVER') redirect('/driver');
  if (role === 'SACCO') redirect('/sacco');
  if (role === 'TRACTOR_OWNER') redirect('/owner');
  redirect('/login');
}
