import React from 'react';

/** Screen title with its actions on the right. */
export default function PageHeader({ title, description, actions, className = '' }) {
  return (
    <header
      className={`flex flex-col gap-4 pb-4 sm:gap-5 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="min-w-0">
        <h1 className="text-[clamp(2.25rem,5vw,4rem)] font-bold leading-none tracking-[-0.04em] text-ink">
          {title}
        </h1>
        {description && (
          <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}
