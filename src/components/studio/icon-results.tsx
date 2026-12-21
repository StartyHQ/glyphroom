import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  ArrowUpRight,
  Download,
  PencilLine,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/toast';
import { useCapabilityJob } from '@/hooks/use-capability-job';
import {
  completeIcon,
  iconsQueryOptions,
  removeIcon,
} from '@/lib/icons.functions';
import type { IconVersion } from '@/lib/icons.server';
import { errorMessage } from '@/lib/public-error';

export function IconResults({
  icons,
  onRefine,
  onReuse,
}: {
  icons: IconVersion[];
  onRefine?: (icon: IconVersion) => void;
  onReuse?: (icon: IconVersion) => void;
}) {
  return (
    <div className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-3">
      {icons.map((icon) => (
        <ResultTile
          key={icon.id}
          icon={icon}
          onRefine={onRefine}
          onReuse={onReuse}
        />
      ))}
    </div>
  );
}

function ResultTile({
  icon,
  onRefine,
  onReuse,
}: {
  icon: IconVersion;
  onRefine?: (icon: IconVersion) => void;
  onReuse?: (icon: IconVersion) => void;
}) {
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const job = useCapabilityJob(icon.status === 'pending' ? icon.jobId : null);
  const reported = useRef(false);
  const save = useMutation({
    mutationFn: () => completeIcon({ data: { id: icon.id } }),
    onSuccess: (row) =>
      client.setQueryData(iconsQueryOptions.queryKey, (old) =>
        old?.map((item) => (item.id === row.id ? row : item))
      ),
    retry: 2,
  });
  const { mutate: finalize } = save;
  const terminal = job.data && job.data.status !== 'pending';
  useEffect(() => {
    if (terminal && !reported.current) {
      reported.current = true;
      finalize();
    }
  }, [terminal, finalize]);
  const remove = useMutation({
    mutationFn: () => removeIcon({ data: { id: icon.id } }),
    onSuccess: () => {
      client.setQueryData(iconsQueryOptions.queryKey, (old) =>
        old?.filter((item) => item.id !== icon.id)
      );
      toast.add({ title: 'Icon removed', type: 'success' });
    },
  });
  const download = useMutation({
    mutationFn: async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Download failed');
      const local = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = local;
      link.download = `glyphroom-icon-${icon.id}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(local), 10_000);
    },
    onError: () =>
      toast.add({
        title: 'Could not download the PNG. Try opening the image instead.',
        type: 'error',
      }),
  });
  const progress = job.data?.progress;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
      {icon.imageUrl ? (
        <a
          href={icon.imageUrl}
          target="_blank"
          rel="noreferrer"
          className="block aspect-square focus-visible:outline-offset-[-3px]"
          aria-label={`Open full-size icon: ${icon.title}`}
        >
          <img
            src={icon.imageUrl}
            width={1024}
            height={1024}
            alt={icon.title}
            loading="lazy"
            className="aspect-square w-full bg-muted object-contain"
          />
        </a>
      ) : (
        <div className="grid aspect-square place-items-center bg-muted px-3 text-center">
          {icon.status === 'failed' ? (
            <div className="space-y-2">
              <p className="text-sm">This icon didn’t finish.</p>
              {onReuse ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onReuse(icon)}
                >
                  <RotateCcw /> Reuse brief
                </Button>
              ) : (
                <Link
                  to="/"
                  search={{ reuse: icon.id }}
                  className={buttonVariants({ size: 'sm', variant: 'outline' })}
                >
                  Reuse brief
                </Link>
              )}
            </div>
          ) : save.isError ? (
            <div className="space-y-2">
              <p className="text-sm">{errorMessage(save.error)}</p>
              <Button variant="outline" size="sm" onClick={() => finalize()}>
                Check again
              </Button>
            </div>
          ) : job.isError ? (
            <div className="space-y-2">
              <p className="text-sm">Could not check this icon.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void job.refetch()}
                loading={job.isFetching}
              >
                Check again
              </Button>
            </div>
          ) : (
            <div role="status" className="w-full max-w-40 space-y-2">
              <div className="flex items-center justify-center gap-2 text-sm">
                <Spinner className="size-3.5" />{' '}
                {terminal ? 'Saving icon' : 'Making icon'}
              </div>
              {typeof progress === 'number' ? (
                <Progress
                  aria-label="Icon generation progress"
                  value={Math.round(progress * 100)}
                />
              ) : null}
            </div>
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium" title={icon.title}>
            {icon.title}
          </h3>
          <p
            className="truncate text-xs text-muted-foreground"
            title={icon.prompt}
          >
            {icon.parentId || icon.title === 'Refined upload'
              ? 'Refinement'
              : icon.style}{' '}
            <span className="sr-only">{icon.prompt}</span>
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-1">
          {icon.imageUrl ? (
            <>
              {onRefine ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onRefine(icon)}
                >
                  <PencilLine /> Refine
                </Button>
              ) : (
                <Link
                  to="/"
                  search={{ source: icon.id }}
                  className={buttonVariants({ size: 'sm', variant: 'outline' })}
                >
                  <PencilLine /> Refine
                </Link>
              )}
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Download PNG"
                title="Download PNG"
                loading={download.isPending}
                onClick={() => {
                  if (icon.imageUrl) download.mutate(icon.imageUrl);
                }}
              >
                <Download />
              </Button>
            </>
          ) : null}
          {icon.status !== 'pending' ? (
            <AlertDialog open={confirm} onOpenChange={setConfirm}>
              <AlertDialogTrigger
                render={
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="ml-auto text-muted-foreground"
                    aria-label="Remove icon"
                    title="Remove icon"
                  />
                }
              >
                <Trash2 />
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove this icon?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This version will be removed from your library. Other
                    versions will stay.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                {remove.isError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {errorMessage(remove.error)}
                  </p>
                ) : null}
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={remove.isPending}>
                    Keep icon
                  </AlertDialogCancel>
                  <Button
                    variant="destructive"
                    loading={remove.isPending}
                    onClick={() => remove.mutate()}
                  >
                    Remove icon
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function OpenLibrary() {
  return (
    <Link
      to="/library"
      className={buttonVariants({ size: 'sm', variant: 'ghost' })}
    >
      View library <ArrowUpRight />
    </Link>
  );
}
