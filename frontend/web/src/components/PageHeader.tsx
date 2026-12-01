import type { ReactNode } from "react";

type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  onOpenMenu?: () => void;
  menuOpen?: boolean;
};

export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  onOpenMenu,
  menuOpen,
}: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-controls="administration-sidebar"
            aria-expanded={menuOpen}
            className="mb-3 rounded-xl border theme-border bg-[var(--bg-secondary)] px-3 py-2 text-sm font-medium theme-text lg:hidden"
          >
            Abrir menú
          </button>
        )}

        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.16em] theme-text-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight theme-text sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-3xl text-sm leading-6 theme-text-soft sm:text-base">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-3">
          {actions}
        </div>
      )}
    </header>
  );
}
