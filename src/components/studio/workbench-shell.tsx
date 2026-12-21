import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Grid2X2, PanelsTopLeft } from 'lucide-react';
import { Logo } from '@/components/logo';
import { PendingIcon } from '@/components/page-pending';
import { PrivacyChoices } from '@/components/privacy-choices';
import { AccountButton } from '@/components/studio/account-button';

const tabs = [
  { to: '/', label: 'Studio', Icon: PanelsTopLeft },
  { to: '/library', label: 'Library', Icon: Grid2X2 },
] as const;

export function WorkbenchShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b bg-background">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto] items-center gap-x-3 px-4 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
          <Link
            to="/"
            aria-label="Glyphroom studio"
            className="inline-flex w-fit items-center py-4"
          >
            <Logo />
          </Link>
          <nav
            aria-label="Workspace"
            className="col-span-2 row-start-2 flex items-center gap-6 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:gap-8"
          >
            {tabs.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true, includeSearch: false }}
                className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent text-sm text-muted-foreground hover:text-foreground lg:min-h-15"
                activeProps={{ className: 'border-primary text-foreground' }}
              >
                <PendingIcon to={to}>
                  <Icon className="size-4" strokeWidth={1.75} />
                </PendingIcon>
                {label}
              </Link>
            ))}
          </nav>
          <div className="col-start-2 row-start-1 max-w-40 justify-self-end lg:col-start-3">
            <AccountButton signInTo="/sign-in" />
          </div>
        </div>
      </header>
      {children}
      <footer className="mt-auto border-t">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-muted-foreground sm:px-8">
          <span>Glyphroom</span>
          <PrivacyChoices />
        </div>
      </footer>
    </div>
  );
}
