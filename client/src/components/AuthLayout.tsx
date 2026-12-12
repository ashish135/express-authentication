import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="auth-shell">
      <section className="card" aria-labelledby="page-title">
        <div className="brand" aria-hidden="true">
          <span className="brand-mark">◆</span> Node Auth
        </div>
        <h1 id="page-title">{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
        {children}
        {footer && <div className="card-footer">{footer}</div>}
      </section>
    </main>
  );
}
