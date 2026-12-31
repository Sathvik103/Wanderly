import React from 'react';

/** Heading for a section of a trip: title, one line of help, and its actions on the right. */
export default function SectionHead({ title, description, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between ${className}`}>
      <div className="min-w-0">
        <h2 className="text-[clamp(1.75rem,3.4vw,2.5rem)] font-bold leading-[1.05] tracking-[-0.035em] text-ink">{title}</h2>
        {description && <p className="mt-2 max-w-[62ch] text-base leading-relaxed text-muted">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2.5 max-sm:[&>*:not(:only-child)]:flex-1 max-sm:[&>*:not(:only-child)]:px-3">{children}</div>}
    </div>
  );
}
