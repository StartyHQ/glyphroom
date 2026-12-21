/**
 * <StudioPanel title="Video" modes={<OptionPicker kind="segmented" variant="inline" … />}
 *   ready={prompt.trim() !== ''} onSubmit={() => start.mutate()} submit={{ label: 'Make video', busy: start.isPending }}
 *   count={{ value: count, min: 1, max: 4, onValueChange: setCount }}>
 *   <ReferenceSlots … /> <PromptComposer layout="card" … /> <OptionPicker … />
 * </StudioPanel>
 * Not `ready` (an empty prompt, references still being read): Generate stays lit, and a click or Enter focuses the
 * first field and says `missing` instead of starting a run.
 */
import type { ReactNode } from 'react';
import type { GenerateButtonProps } from '@/components/studio/prompt-composer';
import { useId, useState } from 'react';
import { cn } from 'cn';
import { OptionPicker } from '@/components/studio/option-picker';
import { GenerateButton } from '@/components/studio/prompt-composer';

export type StudioPanelProps = {
  title: string;
  titleAs?: 'h1' | 'h2';
  modes?: ReactNode;
  children: ReactNode;
  ready?: boolean;
  missing?: string;
  onSubmit: () => void;
  submit: GenerateButtonProps;
  count?: {
    value: number;
    min: number;
    max: number;
    onValueChange: (value: number) => void;
  };
  notice?: ReactNode;
  className?: string;
};

export function StudioPanel({
  title,
  titleAs: Title = 'h1',
  modes,
  children,
  ready = true,
  missing = 'Write a prompt first.',
  onSubmit,
  submit,
  count,
  notice,
  className,
}: StudioPanelProps) {
  const titleId = useId();
  const [asked, setAsked] = useState(false);
  return (
    <form
      aria-labelledby={titleId}
      onSubmit={(event) => {
        event.preventDefault();
        if (submit.busy || submit.disabled) return;
        if (!ready) {
          setAsked(true);
          event.currentTarget
            .querySelector<HTMLElement>('textarea, input:not([type="file"])')
            ?.focus();
          return;
        }
        setAsked(false);
        onSubmit();
      }}
      className={cn(
        'flex w-full flex-col rounded-xl bg-card text-card-foreground ring-1 ring-foreground/5 md:sticky md:top-2 md:max-h-[calc(100svh-1rem)] md:w-80 md:shrink-0',
        className
      )}
    >
      <div className="px-4 pt-4">
        <Title id={titleId} className="text-sm font-medium">
          {title}
        </Title>
        {modes ? <div className="mt-3">{modes}</div> : null}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-4 py-3">
        {children}
      </div>
      {/* The live region stays mounted: one added along with its message is not read out. */}
      <div aria-live="polite" className="px-4 text-sm not-empty:pb-2">
        {notice ?? (asked && !ready ? missing : null)}
      </div>
      <div className="sticky bottom-16 flex items-center gap-2 rounded-b-xl bg-card/95 px-4 pt-3 pb-4 backdrop-blur-sm md:bottom-0">
        {count ? (
          <OptionPicker
            kind="stepper"
            variant="chip"
            label="Number of results"
            className="h-10 rounded-(--button-radius,9999px) px-1.5"
            {...count}
          />
        ) : null}
        <GenerateButton
          {...submit}
          size="block"
          type="submit"
          className={cn('flex-1', submit.className)}
        />
      </div>
    </form>
  );
}
