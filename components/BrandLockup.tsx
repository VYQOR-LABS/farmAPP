import Image from 'next/image';

type BrandLockupProps = {
  tone?: 'light' | 'dark';
  size?: 'compact' | 'large';
  iconOnly?: boolean;
};

export default function BrandLockup({ tone = 'light', size = 'compact', iconOnly = false }: BrandLockupProps) {
  const iconSize = size === 'large' ? 48 : 44;
  const titleSize = size === 'large' ? 'text-xl' : 'text-base';
  const taglineSize = size === 'large' ? 'text-sm' : 'text-xs';
  const titleColor = tone === 'light' ? 'text-white' : 'text-[#3B1208]';
  const taglineColor = tone === 'light' ? 'text-[#FFEDD5]' : 'text-[#57534E]';

  return (
    <span className="flex items-center gap-3">
      <Image
        src="/brand/mavuno-icon.png"
        alt={iconOnly ? 'Mavuno' : ''}
        aria-hidden={!iconOnly}
        width={iconSize}
        height={iconSize}
        priority
        className="shrink-0"
      />
      {!iconOnly && (
        <span className="leading-tight">
          <b className={`block font-semibold ${titleSize} ${titleColor}`}>Mavuno</b>
          <span className={`block whitespace-nowrap ${taglineSize} ${taglineColor}`}>by VYQOR Labs</span>
        </span>
      )}
    </span>
  );
}
