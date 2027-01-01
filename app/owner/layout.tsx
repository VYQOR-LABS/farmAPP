import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Tractor owner' };

export default function OwnerLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
