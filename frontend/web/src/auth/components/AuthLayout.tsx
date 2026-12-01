import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="auth-shell min-h-screen bg-[var(--bg)]">
      <aside className="auth-brand-panel relative hidden overflow-hidden lg:flex">
        <div className="auth-brand-grid" />
        <Link
          to="/"
          className="absolute left-10 top-9 z-10 flex items-center gap-3 text-white"
          aria-label="Ir al inicio de SposaBella"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/20 bg-white/10 text-sm font-bold backdrop-blur">
            SB
          </span>
          <span>
            <span className="block text-sm font-semibold tracking-[0.18em]">SPOSABELLA</span>
            <span className="mt-1 block text-[10px] uppercase tracking-[0.24em] text-white/60">
              Boutique
            </span>
          </span>
        </Link>

        <div className="relative z-10 m-auto max-w-md px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--auth-accent)]">
            Gestión comercial
          </p>
          <h2 className="mt-5 max-w-md text-5xl font-semibold leading-[1.08] tracking-[-0.04em] text-white">
            Una operación más clara, elegante y organizada.
          </h2>
          <p className="mt-6 max-w-sm text-base leading-7 text-white/72">
            Ventas, inventario y clientes en un entorno diseñado para trabajar con tranquilidad.
          </p>
        </div>
      </aside>

      <section className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <Link
          to="/"
          className="absolute left-5 top-6 flex items-center gap-3 lg:hidden"
          aria-label="Ir al inicio de SposaBella"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--brand)] text-sm font-bold text-white">
            SB
          </span>
          <span className="text-sm font-semibold tracking-[0.14em] theme-text">SPOSABELLA</span>
        </Link>

        <div className="w-full max-w-[440px]">
          <div className="mb-9">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand)]">
              Acceso seguro
            </p>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] theme-text sm:text-[38px]">
              {title}
            </h1>
            <p className="mt-3 text-sm leading-6 theme-text-soft sm:text-base">
              {subtitle}
            </p>
          </div>

          {children}

          {footer && (
            <div className="mt-7 border-t theme-border pt-6 text-center">
              {footer}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default AuthLayout;
