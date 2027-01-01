import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Forgot password' };

export default function ForgotPasswordLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
