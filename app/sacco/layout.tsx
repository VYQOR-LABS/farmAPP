import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'SACCO' };

export default function SaccoLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
