import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Reveal } from '@/components/reveal';
import { IconResults } from '@/components/studio/icon-results';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { iconsQueryOptions } from '@/lib/icons.functions';

export const Route = createFileRoute('/library')({
  loader: ({ context }) =>
    context.viewer
      ? context.queryClient.query({
          ...iconsQueryOptions,
          staleTime: (query) => (query.state.isInvalidated ? 0 : 'static'),
        })
      : null,
  head: () => ({
    meta: [
      { title: 'Icon library | Glyphroom' },
      {
        name: 'description',
        content:
          'Find the icons you made in Glyphroom, revisit earlier versions, download your PNG files, or choose an icon to refine again.',
      },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  pendingComponent: () => (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-8">
      <Skeleton className="mb-5 h-9 w-40" />
      <div className="grid grid-cols-2 items-stretch gap-3 md:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="aspect-square" />
        ))}
      </div>
    </main>
  ),
  component: Library,
});

function Library() {
  const { viewer } = Route.useRouteContext();
  const query = useQuery({ ...iconsQueryOptions, enabled: !!viewer });
  const [filter, setFilter] = useState('');
  const [limit, setLimit] = useState(24);
  const icons = viewer ? (query.data ?? []) : [];
  const filtered = icons.filter((icon) =>
    `${icon.title} ${icon.prompt} ${icon.style}`
      .toLowerCase()
      .includes(filter.trim().toLowerCase())
  );
  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-7 sm:px-8 sm:py-9">
      <Reveal>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-studio-title font-medium tracking-tight">
            Icon library
          </h1>
          {viewer && icons.length ? (
            <Link to="/" className={buttonVariants({ size: 'lg' })}>
              <Plus /> New icon
            </Link>
          ) : null}
        </div>
        {!viewer ? (
          <div className="rounded-xl border bg-card p-6">
            <p className="mb-4 text-sm text-muted-foreground">
              Sign in to revisit your icons, compare versions, and download your
              work.
            </p>
            <Link
              to="/sign-in"
              search={{ next: '/library' }}
              className={buttonVariants({ size: 'lg' })}
            >
              Sign in
            </Link>
          </div>
        ) : query.isError ? (
          <div role="alert" className="rounded-xl border bg-card p-6">
            <p className="mb-4 text-sm">Could not load your library.</p>
            <Button
              variant="outline"
              onClick={() => void query.refetch()}
              loading={query.isFetching}
            >
              Try again
            </Button>
          </div>
        ) : icons.length === 0 ? (
          <div className="rounded-xl border bg-card p-6">
            <p className="mb-4 text-sm text-muted-foreground">
              No icons yet. Make one in the studio to start your library.
            </p>
            <Link to="/" className={buttonVariants({ size: 'lg' })}>
              <Plus /> Create an icon
            </Link>
          </div>
        ) : (
          <>
            <label htmlFor="icon-search" className="sr-only">
              Search your icons
            </label>
            <Input
              id="icon-search"
              type="search"
              placeholder="Search by brief or style"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setLimit(24);
              }}
              className="mb-4 max-w-sm"
            />
            {filtered.length ? (
              <IconResults icons={filtered.slice(0, limit)} />
            ) : (
              <p className="text-sm text-muted-foreground">
                No icons match your search.
              </p>
            )}
            {filtered.length > limit ? (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => setLimit(limit + 24)}
              >
                Show more icons
              </Button>
            ) : null}
          </>
        )}
      </Reveal>
    </main>
  );
}
