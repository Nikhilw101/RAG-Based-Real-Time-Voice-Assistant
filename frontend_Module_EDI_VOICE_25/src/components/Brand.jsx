import React from 'react';

// ============================================================================
// BRAND
// ============================================================================
// The full wordmark is the official VIT Pune logo. The small mark is a compact
// monogram used for avatars, the favicon and app icons.

export function BrandMark({ className = 'h-10 w-10' }) {
  return (
    <img
      src="/brand/vit-mark.svg"
      alt=""
      aria-hidden="true"
      className={`${className} select-none`}
      draggable="false"
    />
  );
}

export function BrandLogo({ variant = 'color', className = 'h-9 w-auto' }) {
  const src =
    variant === 'white' ? '/brand/vit-logo-white.png' : '/brand/vit-logo.png';
  return (
    <img
      src={src}
      alt="Vishwakarma Institute of Technology, Pune"
      className={`${className} select-none object-contain`}
      draggable="false"
    />
  );
}

export function BrandLockup({ white = false, compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark className={compact ? 'h-8 w-8' : 'h-9 w-9'} />
      <div className="leading-tight text-left">
        <p
          className={`whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.16em] ${
            white ? 'text-sky-200/80' : 'text-vit-600'
          }`}
        >
          VIT Pune
        </p>
        <p
          className={`whitespace-nowrap text-sm font-bold tracking-tight ${
            white ? 'text-white' : 'text-ink'
          }`}
        >
          {compact ? 'Assistant' : 'Voice Assistant'}
        </p>
      </div>
    </div>
  );
}
