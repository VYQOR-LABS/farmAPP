import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Driver' };

export default function DriverLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
