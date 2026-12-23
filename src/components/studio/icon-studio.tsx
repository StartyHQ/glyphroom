import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDownToLine,
  ArrowRight,
  Box,
  Circle,
  Diamond,
  DraftingCompass,
  Grid2X2,
  Layers2,
  PenTool,
  Plus,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { cn } from 'cn';
import { AuthFlow } from '@/components/auth-flow';
import { Reveal } from '@/components/reveal';
import { IconResults, OpenLibrary } from '@/components/studio/icon-results';
import { StudioPanel } from '@/components/studio/studio-panel';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useFileUpload } from '@/hooks/use-file-upload';
import {
  createIconInput,
  examples,
  palettes,
  refineIconInput,
} from '@/lib/icon-design';
import type { DesignPalette, DesignStyle } from '@/lib/icon-design';
import {
  createIcon,
  iconsQueryOptions,
  refineIcon,
} from '@/lib/icons.functions';
import type { IconVersion } from '@/lib/icons.server';
import { errorMessage } from '@/lib/public-error';

const styleOptions = [
  { name: '3D glass', Icon: Diamond },
  { name: 'Clay', Icon: Circle },
  { name: 'Outline', Icon: DraftingCompass },
  { name: 'Isometric', Icon: Box },
  { name: 'Pixel art', Icon: Grid2X2 },
  { name: 'Flat vector', Icon: Layers2 },
  { name: 'Ink sketch', Icon: PenTool },
  { name: 'Metallic', Icon: SlidersHorizontal },
  { name: 'Custom', Icon: Plus },
] as const;

const paletteOptions = Object.keys(palettes).map((value) => ({
  value,
  label: value,
}));
type Source =
  | { kind: 'icon'; id: number; title: string; url: string }
  | { kind: 'upload'; fileId: string; title: string; url: string };
const imageTypes = 'image/png,image/jpeg,image/webp';

function asSource(icon?: IconVersion): Source | null {
  return icon?.imageUrl
    ? { kind: 'icon', id: icon.id, title: icon.title, url: icon.imageUrl }
    : null;
}

export function IconStudio({
  signedIn,
  sourceId,
  reuseId,
}: {
  signedIn: boolean;
  sourceId?: number;
  reuseId?: number;
}) {
  const query = useQuery({ ...iconsQueryOptions, enabled: signedIn });
  const runs = signedIn ? (query.data ?? []) : [];
  const initialSource = runs.find((icon) => icon.id === sourceId);
  const initialReuse = runs.find((icon) => icon.id === reuseId);
  const initialParent = runs.find((icon) => icon.id === initialReuse?.parentId);
  return (
    <Workbench
      signedIn={signedIn}
      runs={runs}
      listError={signedIn && query.isError}
      retryList={() => void query.refetch()}
      initialSource={initialSource ?? initialParent}
      initialReuse={initialReuse}
    />
  );
}

function Workbench({
  signedIn,
  runs,
  listError,
  retryList,
  initialSource,
  initialReuse,
}: {
  signedIn: boolean;
  runs: IconVersion[];
  listError: boolean;
  retryList: () => void;
  initialSource?: IconVersion;
  initialReuse?: IconVersion;
}) {
  const client = useQueryClient();
  const initial = asSource(initialSource);
  const retryRefinement = !!(
    initialReuse &&
    (initialReuse.parentId || initialReuse.title === 'Refined upload')
  );
  const [source, setSource] = useState<Source | null>(initial);
  const [mode, setMode] = useState<'create' | 'refine'>(
    initial || retryRefinement ? 'refine' : 'create'
  );
  const [prompt, setPrompt] = useState(
    retryRefinement ? '' : (initialReuse?.prompt ?? '')
  );
  const [edits, setEdits] = useState(
    retryRefinement ? (initialReuse?.prompt ?? '') : ''
  );
  const [style, setStyle] = useState<DesignStyle>(
    styleOptions.find(({ name }) => name === initialReuse?.style)?.name ??
      '3D glass'
  );
  const [palette, setPalette] = useState<DesignPalette>(
    paletteOptions.some(({ value }) => value === initialReuse?.palette)
      ? (initialReuse?.palette as DesignPalette)
      : 'Auto'
  );
  const [signIn, setSignIn] = useState(false);
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<'all' | 'selected'>('all');
  const field = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = useFileUpload();
  const create = useMutation({
    mutationFn: createIcon,
    onSuccess: addRun,
    onError: (error) => setNotice(errorMessage(error)),
  });
  const refine = useMutation({
    mutationFn: refineIcon,
    onSuccess: (row) => {
      addRun(row);
      setEdits('');
    },
    onError: (error) => setNotice(errorMessage(error)),
  });
  function addRun(row: IconVersion) {
    client.setQueryData(iconsQueryOptions.queryKey, (old) => [
      row,
      ...(old ?? []).filter((icon) => icon.id !== row.id),
    ]);
    setNotice('Icon queued. Follow its progress in Recent icons.');
  }
  function submit() {
    setNotice('');
    if (!signedIn) {
      setSignIn(true);
      return;
    }
    if (mode === 'create') {
      const valid = createIconInput.safeParse({ prompt, style, palette });
      if (valid.success) create.mutate({ data: valid.data });
      else
        setNotice(
          valid.error.issues[0]?.message ?? 'Add a description for your icon.'
        );
    } else {
      if (!source) {
        setNotice('Choose a saved icon below or upload an image.');
        return;
      }
      const valid = refineIconInput.safeParse({ prompt: edits, source });
      if (valid.success) refine.mutate({ data: valid.data });
      else
        setNotice(
          valid.error.issues[0]?.message ?? 'Describe the change you want.'
        );
    }
  }
  function chooseRefinement(icon: IconVersion) {
    const next = asSource(icon);
    if (!next) return;
    setSource(next);
    setMode('refine');
    setEdits('');
    setNotice('');
    field.current?.focus();
  }
  function reuse(icon: IconVersion) {
    const parent = runs.find((row) => row.id === icon.parentId);
    if (parent?.imageUrl) {
      chooseRefinement(parent);
      setEdits(icon.prompt);
      return;
    }
    if (icon.parentId || icon.title === 'Refined upload') {
      setSource(null);
      setMode('refine');
      setEdits(icon.prompt);
      setNotice('Choose a source image to retry this refinement.');
      field.current?.focus();
      return;
    }
    setMode('create');
    setPrompt(icon.prompt);
    setStyle(
      styleOptions.find(({ name }) => name === icon.style)?.name ?? 'Custom'
    );
    setPalette(
      paletteOptions.some(({ value }) => value === icon.palette)
        ? (icon.palette as DesignPalette)
        : 'Auto'
    );
    setNotice('');
    field.current?.focus();
  }
  const busy = create.isPending || refine.isPending;
  const gallery =
    filter === 'selected'
      ? examples.filter((example) => example.style === style)
      : examples;
  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-7 pb-9 sm:px-8 sm:pt-9">
      <Reveal>
        <h1 className="mb-6 font-heading text-studio-title leading-tight font-medium tracking-tight">
          Icon Workshop
        </h1>
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[290px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-7">
          <StudioPanel
            title="Design brief"
            titleAs="h2"
            className="border ring-0 md:static md:max-h-none md:w-full"
            onSubmit={submit}
            notice={notice || null}
            submit={{
              label: mode === 'create' ? 'Generate icon' : 'Refine icon',
              busy,
              disabled: upload.isPending,
            }}
            modes={
              <div
                className="grid grid-cols-2 items-center gap-1 rounded-lg border bg-background p-1"
                aria-label="Design mode"
              >
                <Button
                  size="sm"
                  variant={mode === 'create' ? 'secondary' : 'ghost'}
                  aria-pressed={mode === 'create'}
                  disabled={busy}
                  onClick={() => {
                    setMode('create');
                    setNotice('');
                  }}
                >
                  <Plus /> Create
                </Button>
                <Button
                  size="sm"
                  variant={mode === 'refine' ? 'secondary' : 'ghost'}
                  aria-pressed={mode === 'refine'}
                  disabled={busy}
                  onClick={() => {
                    setMode('refine');
                    setNotice('');
                  }}
                >
                  <PenTool /> Refine
                </Button>
              </div>
            }
          >
            {mode === 'refine' ? (
              <div className="mt-2 space-y-2">
                <p className="text-sm font-medium">Source icon</p>
                {source ? (
                  <div className="flex items-center gap-2.5 rounded-lg border bg-background p-2">
                    <img
                      src={source.url}
                      alt={`Source: ${source.title}`}
                      width={44}
                      height={44}
                      className="size-11 shrink-0 rounded-md object-cover"
                    />
                    <p className="flex-1 truncate text-xs" title={source.title}>
                      {source.title}
                    </p>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Remove source image"
                      disabled={busy}
                      onClick={() => setSource(null)}
                    >
                      <X />
                    </Button>
                  </div>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full"
                      loading={upload.isPending}
                      onClick={() =>
                        signedIn ? fileInput.current?.click() : setSignIn(true)
                      }
                    >
                      <Upload /> Upload icon
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      PNG, JPEG or WebP. Or choose Refine on one of your icons.
                    </p>
                  </>
                )}
                <input
                  ref={fileInput}
                  type="file"
                  accept={imageTypes}
                  className="hidden"
                  onChange={async (event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    if (!file) return;
                    setNotice('');
                    try {
                      const result = await upload.mutateAsync(file);
                      setSource({
                        kind: 'upload',
                        fileId: result.fileId,
                        title: file.name,
                        url: result.url,
                      });
                    } catch (error) {
                      setNotice(errorMessage(error));
                    }
                  }}
                />
              </div>
            ) : null}
            <div className="mt-2 space-y-2">
              <label htmlFor="icon-brief" className="block text-sm font-medium">
                {mode === 'create' ? 'Icon description' : 'What should change?'}
              </label>
              <Textarea
                ref={field}
                id="icon-brief"
                value={mode === 'create' ? prompt : edits}
                onChange={(event) =>
                  (mode === 'create' ? setPrompt : setEdits)(event.target.value)
                }
                maxLength={600}
                className="min-h-27 resize-y bg-background"
                placeholder={
                  mode === 'create'
                    ? 'A tiny Saturn for a stargazing app, with a tilted ring and a midnight blue background…'
                    : 'Make the strokes bolder and change the blue to warm orange…'
                }
              />
              <p className="text-right text-xs text-muted-foreground tabular-nums">
                {(mode === 'create' ? prompt : edits).length} / 600
              </p>
            </div>
            {mode === 'create' ? (
              <>
                <fieldset className="mt-2 space-y-2">
                  <legend className="text-sm font-medium">Visual style</legend>
                  <div className="grid grid-cols-3 items-stretch gap-1.5">
                    {styleOptions.map(({ name, Icon }) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={style === name}
                        onClick={() => setStyle(name)}
                        className={cn(
                          'flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-0.5 py-2 text-center text-xs leading-tight text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-accent',
                          {
                            'border-primary/60 bg-primary/10 text-primary hover:text-primary':
                              style === name,
                          }
                        )}
                      >
                        <Icon size={16} strokeWidth={1.65} aria-hidden />
                        {name}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="mt-3 flex items-center justify-between gap-3 border-t pt-3">
                  <label htmlFor="palette" className="text-sm font-medium">
                    Palette
                  </label>
                  <Select
                    items={paletteOptions}
                    value={palette}
                    onValueChange={(value) => {
                      if (value && Object.hasOwn(palettes, value))
                        setPalette(value as DesignPalette);
                    }}
                  >
                    <SelectTrigger
                      id="palette"
                      className="min-w-26 bg-background"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {paletteOptions.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : (
              <p className="rounded-lg border bg-background px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                Refining saves a new version. Your source stays unchanged.
              </p>
            )}
          </StudioPanel>
          <div className="min-w-0 space-y-7">
            {runs.length || listError ? (
              <section aria-labelledby="recent-heading">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id="recent-heading"
                    className="font-heading text-xl font-medium tracking-tight"
                  >
                    Recent icons
                  </h2>
                  <OpenLibrary />
                </div>
                {listError ? (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center gap-2 text-sm"
                  >
                    <span>Could not load your icons.</span>
                    <Button variant="outline" size="sm" onClick={retryList}>
                      Try again
                    </Button>
                  </div>
                ) : null}
                <IconResults
                  icons={runs.filter(
                    (row, index) => index < 6 || row.status === 'pending'
                  )}
                  onRefine={chooseRefinement}
                  onReuse={reuse}
                />
              </section>
            ) : null}
            <section aria-labelledby="examples-heading">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="examples-heading"
                    className="font-heading text-xl font-medium tracking-tight"
                  >
                    Style Gallery
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pick an example to start with its brief.
                  </p>
                </div>
                {gallery.length || filter === 'all' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-pressed={filter === 'selected'}
                    onClick={() =>
                      setFilter(filter === 'all' ? 'selected' : 'all')
                    }
                  >
                    <SlidersHorizontal />{' '}
                    {filter === 'all' ? 'All styles' : style}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFilter('all')}
                  >
                    Show all styles
                  </Button>
                )}
              </div>
              {gallery.length ? (
                <div className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-3 lg:gap-4">
                  {gallery.map((example, index) => (
                    <button
                      key={example.id}
                      type="button"
                      aria-label={`Use ${example.title} example, ${example.style}`}
                      onClick={() => {
                        setMode('create');
                        setStyle(example.style);
                        setPalette('Auto');
                        setPrompt(example.prompt);
                        setNotice('');
                        field.current?.focus();
                      }}
                      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-left transition-colors hover:border-primary/60"
                    >
                      <img
                        src={`/images/example-${example.id}.webp`}
                        width={1024}
                        height={1024}
                        alt={example.alt}
                        loading={index > 2 ? 'lazy' : undefined}
                        className="aspect-square w-full object-cover"
                      />
                      <span className="flex min-w-0 items-center justify-between gap-1.5 px-2.5 py-2.5 sm:px-3">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">
                            {example.title}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {example.style}
                          </span>
                        </span>
                        <ArrowRight
                          className="hidden size-4 shrink-0 text-muted-foreground group-hover:text-primary sm:block"
                          aria-hidden
                        />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
                  There’s no gallery example for {style.toLowerCase()} yet. You
                  can still use it in your own brief.
                </p>
              )}
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <ArrowDownToLine className="size-3.5" aria-hidden /> Your
                finished icons can be downloaded as PNGs.
              </div>
            </section>
          </div>
        </div>
      </Reveal>
      <Dialog open={signIn && !signedIn} onOpenChange={setSignIn}>
        <DialogContent className="max-h-[90svh] overflow-y-auto">
          <DialogTitle className="sr-only">Sign in to Glyphroom</DialogTitle>
          <DialogDescription className="sr-only">
            Sign in with your existing account to generate icons and keep your
            versions.
          </DialogDescription>
          <AuthFlow
            inDialog
            signInOnly
            next="/"
            entry="full"
            google="first"
            labels="shown"
            align="start"
            title="Sign in to Glyphroom"
            signUpTitle="Join Glyphroom"
            description="Keep your icons and refinements together."
          />
        </DialogContent>
      </Dialog>
    </main>
  );
}
