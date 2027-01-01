'use client';

import { useEffect } from 'react';

export default function AppHeader({
  title,
  actionLabel,
  onAction,
  mobileSecondaryLabel,
  onMobileSecondaryAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  mobileSecondaryLabel?: string;
  onMobileSecondaryAction?: () => void;
}) {
  useEffect(() => {
    document.title = `${title} | Mavuno`;
  }, [title]);

  return (
    <header className="sticky top-0 z-20 border-b border-[#E7E5E4] bg-white px-4 py-3 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-10 max-w-none items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-[#1C1917]">{title}</h1>
        <div className="flex items-center gap-2">
          {mobileSecondaryLabel && onMobileSecondaryAction && (
            <button type="button" onClick={onMobileSecondaryAction} className="flex min-h-10 items-center justify-center rounded-[12px] border border-[#B91C1C] px-3 text-sm font-semibold text-[#B91C1C] lg:hidden">{mobileSecondaryLabel}</button>
          )}
          {actionLabel && onAction && (
            <>
              <button onClick={onAction} className="flex min-h-10 items-center justify-center rounded-[12px] bg-[#C2410C] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#9A3412] lg:hidden">{actionLabel}</button>
              <button onClick={onAction} className="hidden min-h-10 items-center justify-center rounded-[12px] bg-[#C2410C] px-5 text-base font-semibold text-white shadow-sm hover:bg-[#9A3412] lg:flex">{actionLabel}</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
