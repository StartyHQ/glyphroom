import { createFileRoute } from '@tanstack/react-router';
import { IconStudio } from '@/components/studio/icon-studio';
import { Skeleton } from '@/components/ui/skeleton';
import { iconsQueryOptions } from '@/lib/icons.functions';

function id(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : undefined;
}

export const Route = createFileRoute('/')({
  validateSearch: (search): { source?: number; reuse?: number } => ({
    source: id(search.source),
    reuse: id(search.reuse),
  }),
  loader: ({ context }) =>
    context.viewer
      ? context.queryClient.query({
          ...iconsQueryOptions,
          staleTime: (query) => (query.state.isInvalidated ? 0 : 'static'),
        })
      : null,
  pendingComponent: () => (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-8">
      <Skeleton className="mb-5 h-9 w-40" />
      <div className="grid items-start gap-6 md:grid-cols-[320px_minmax(0,1fr)]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </main>
  ),
  component: Home,
});

function Home() {
  const { viewer } = Route.useRouteContext();
  const { source, reuse } = Route.useSearch();
  return (
    <IconStudio
      key={`${source ?? 0}:${reuse ?? 0}`}
      signedIn={!!viewer}
      sourceId={source}
      reuseId={reuse}
    />
  );
}
