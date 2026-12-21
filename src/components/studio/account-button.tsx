/**
 * <AccountButton settingsTo="/settings" signInTo="/sign-in"
 *   accounts={<Link to="/settings" search={{ section: 'account' }} hash="connected-accounts" />} />
 * Signed in: a 24 px avatar and the name in one 32 px row, opening Settings, Connected accounts and Sign out.
 * `accounts` links to the settings section holding <ConnectedAccounts />; without it the menu has no such item.
 * Nobody signed in: a quiet Sign in link, or nothing in an app without sign-in. The shell hides the name in a rail
 * and on phones.
 */
import type { LinkProps } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { Link, useRouteContext } from '@tanstack/react-router';
import { cn } from 'cn';
import { LogOut, Plug, Settings } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSignInChange } from '@/hooks/use-sign-in-change';
import { authClient, authErrorMessage } from '@/lib/auth-client';
import { toast } from '@/components/ui/toast';
import { useMutation } from '@tanstack/react-query';
import { Spinner } from '@/components/ui/spinner';

const ROW =
  'flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50';

export function AccountButton({
  settingsTo,
  signInTo,
  accounts,
}: {
  settingsTo?: LinkProps['to'];
  signInTo?: LinkProps['to'];
  accounts?: ReactElement;
}) {
  const { viewer } = useRouteContext({ from: '__root__' });
  const signInChange = useSignInChange();
  const signOut = useMutation({
    mutationFn: async () => {
      const result = await authClient.signOut();
      if (result.error) throw result.error;
      await signInChange('signed_out', '/');
    },
    onError: (error) =>
      toast.add({ title: authErrorMessage(error), type: 'error' }),
  });

  if (!viewer)
    return signInTo ? (
      <Link to={signInTo} className={ROW}>
        Sign in
      </Link>
    ) : null;

  const name = viewer.name || viewer.email;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(ROW, 'text-foreground')}>
        <Avatar size="sm">
          <AvatarFallback className="text-[11px]">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <span data-slot="account-name" className="truncate">
          {name}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
          {viewer.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {settingsTo ? (
          <DropdownMenuItem render={<Link to={settingsTo} />}>
            <Settings strokeWidth={1.75} />
            Settings
          </DropdownMenuItem>
        ) : null}
        {accounts ? (
          <DropdownMenuItem render={accounts}>
            <Plug strokeWidth={1.75} />
            Connected accounts
          </DropdownMenuItem>
        ) : null}
        {settingsTo || accounts ? <DropdownMenuSeparator /> : null}
        <DropdownMenuItem
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          <LogOut strokeWidth={1.75} />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
      {signOut.isPending ? (
        <span
          className="pointer-events-none absolute"
          role="status"
          aria-label="Signing out"
        >
          <Spinner />
        </span>
      ) : null}
    </DropdownMenu>
  );
}

function initials(name: string) {
  const words = name.split(/[\s@._-]+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');
}
