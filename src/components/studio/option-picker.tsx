/**
 * @example
 * <OptionPicker kind="aspect" label="Aspect ratio" value={ratio} onValueChange={setRatio} options={ratios} />
 * <OptionPicker kind="segmented" label="Length" icon={Timer} value={length} onValueChange={setLength} options={lengths} />
 * <OptionPicker kind="list" variant="row" label="Style" icon={Palette} value={style} onValueChange={setStyle} options={styles} />
 * <OptionPicker kind="stepper" label="Images" value={count} onValueChange={setCount} min={1} max={4} />
 */
import type { LucideIcon } from 'lucide-react';
import { ToggleGroup as ToggleGroupPrimitive } from '@base-ui/react/toggle-group';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ratioOf } from '@/lib/media';
import { cn } from 'cn';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react';
import { useId, useRef, useState } from 'react';

export type PickerOption<V extends string = string> = {
  value: V;
  label: string;
  description?: string;
  icon?: LucideIcon;
  thumb?: string;
  meta?: string;
  disabled?: boolean;
};

type PickerBase = {
  label: string;
  icon?: LucideIcon;
  variant?: 'chip' | 'row' | 'inline';
  disabled?: boolean;
  className?: string;
};

export type OptionPickerProps<V extends string = string> = PickerBase &
  (
    | {
        kind: 'aspect' | 'segmented';
        value: V;
        onValueChange: (value: V) => void;
        options: PickerOption<V>[];
      }
    | {
        kind: 'list';
        value: V;
        onValueChange: (value: V) => void;
        options: PickerOption<V>[];
        searchPlaceholder?: string;
      }
    | {
        kind: 'stepper';
        value: number;
        onValueChange: (value: number) => void;
        min: number;
        max: number;
        step?: number;
      }
  );

type ChoiceProps<V extends string> = Exclude<
  OptionPickerProps<V>,
  { kind: 'stepper' }
>;
type StepperProps = Extract<OptionPickerProps, { kind: 'stepper' }>;

const POPOVER_LIMIT = 8;
const ASPECT_COLUMNS = [
  'grid-cols-1',
  'grid-cols-1',
  'grid-cols-2',
  'grid-cols-3',
  'grid-cols-4',
  'grid-cols-5',
];
const TRIGGER = {
  chip: 'inline-flex h-8 items-center gap-1.5 rounded-md bg-muted px-2.5 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 aria-expanded:bg-accent data-disabled:pointer-events-none data-disabled:opacity-50',
  row: 'flex h-14 w-full items-center gap-3 rounded-lg bg-muted px-3 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 aria-expanded:bg-accent data-disabled:pointer-events-none data-disabled:opacity-50',
};
const ROW_TILE =
  'flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-background/60';

export function OptionPicker<V extends string = string>(
  props: OptionPickerProps<V>
) {
  if (props.kind === 'stepper') return <CountPicker {...props} />;
  return <ChoicePicker {...props} />;
}

function ChoicePicker<V extends string>(props: ChoiceProps<V>) {
  const {
    label,
    icon,
    variant = 'chip',
    disabled,
    className,
    value,
    onValueChange,
    options,
  } = props;
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const chosen = options.find((option) => option.value === value);
  const searchable = props.kind === 'list' && options.length > POPOVER_LIMIT;
  const placeholder =
    props.kind === 'list' ? props.searchPlaceholder : undefined;

  const choose = (next: string | undefined) => {
    const picked = options.find((option) => option.value === next);
    if (picked && picked.value !== value) onValueChange(picked.value);
    setOpen(false);
  };

  const chooser =
    props.kind === 'aspect' ? (
      <AspectTiles
        label={label}
        value={value}
        options={options}
        disabled={disabled}
        onPick={choose}
        className={variant === 'inline' ? className : undefined}
      />
    ) : props.kind === 'segmented' ? (
      <Segments
        label={label}
        value={value}
        options={options}
        disabled={disabled}
        onPick={choose}
        className={variant === 'inline' ? className : undefined}
      />
    ) : searchable ? (
      <SearchList
        label={label}
        value={value}
        options={options}
        disabled={disabled}
        onPick={choose}
        placeholder={placeholder ?? `Search ${label.toLowerCase()}`}
        className={variant === 'inline' ? className : 'px-2 pb-2'}
      />
    ) : (
      <OptionRows
        label={label}
        value={value}
        options={options}
        disabled={disabled}
        onPick={choose}
        className={variant === 'inline' ? className : undefined}
      />
    );

  if (variant === 'inline') return chooser;

  const valueLabel = chosen?.label ?? value;
  const ratio = props.kind === 'aspect' ? value : undefined;
  const leadIcon = chosen?.icon ?? icon;
  const triggerClass = cn(TRIGGER[variant], className);
  const ariaLabel = variant === 'chip' ? `${label}: ${valueLabel}` : undefined;
  const face =
    variant === 'chip' ? (
      <>
        <Lead
          icon={leadIcon}
          ratio={ratio}
          size={14}
          className="text-muted-foreground"
        />
        <span>{valueLabel}</span>
        <ChevronDown
          className="size-3 text-muted-foreground"
          strokeWidth={1.5}
        />
      </>
    ) : (
      <>
        {chosen?.thumb || ratio || leadIcon ? (
          <span className={ROW_TILE}>
            {chosen?.thumb ? (
              <img
                src={chosen.thumb}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <Lead icon={leadIcon} ratio={ratio} size={16} />
            )}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs text-muted-foreground">{label}</span>
          <span className="truncate text-sm font-medium">{valueLabel}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </>
    );

  if (searchable)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          disabled={disabled}
          aria-label={ariaLabel}
          className={triggerClass}
        >
          {face}
        </DialogTrigger>
        <DialogContent className="gap-0 p-0 sm:max-w-xl">
          <DialogHeader className="px-4 pt-4 pb-3">
            <DialogTitle>{label}</DialogTitle>
          </DialogHeader>
          {chooser}
        </DialogContent>
      </Dialog>
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        aria-label={ariaLabel}
        className={triggerClass}
      >
        {face}
      </PopoverTrigger>
      <PopoverContent
        ref={popupRef}
        initialFocus={() =>
          popupRef.current?.querySelector<HTMLElement>(
            '[aria-pressed="true"]'
          ) ?? true
        }
        align="start"
        side={variant === 'row' ? 'right' : 'bottom'}
        sideOffset={8}
        className={cn('w-72 p-2', { 'w-80': props.kind === 'list' })}
      >
        <PopoverTitle className="px-1 pt-1 text-xs text-muted-foreground">
          {label}
        </PopoverTitle>
        {chooser}
      </PopoverContent>
    </Popover>
  );
}

type ChooserProps<V extends string> = {
  label: string;
  value: V;
  options: PickerOption<V>[];
  disabled?: boolean;
  onPick: (value: string | undefined) => void;
  className?: string;
};

function AspectTiles<V extends string>({
  label,
  value,
  options,
  disabled,
  onPick,
  className,
}: ChooserProps<V>) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(next) => onPick(next[0])}
      disabled={disabled}
      className={cn(
        'grid w-full items-stretch gap-1',
        ASPECT_COLUMNS[Math.min(options.length, 5)],
        className
      )}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className="flex h-16 flex-col items-center justify-center gap-1.5 rounded-md px-0 text-xs text-muted-foreground hover:bg-muted data-pressed:bg-accent data-pressed:text-foreground"
        >
          <RatioGlyph value={option.value} box={24} />
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function Segments<V extends string>({
  label,
  value,
  options,
  disabled,
  onPick,
  className,
}: ChooserProps<V>) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(next) => onPick(next[0])}
      disabled={disabled}
      className={cn(
        'flex h-9 w-full items-center gap-1 rounded-lg bg-muted p-1',
        className
      )}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className="h-7 min-w-0 flex-1 rounded-md px-3 text-sm text-muted-foreground data-pressed:bg-accent data-pressed:text-foreground"
        >
          <Lead icon={option.icon} size={14} />
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function OptionRows<V extends string>({
  label,
  value,
  options,
  disabled,
  onPick,
  className,
}: ChooserProps<V>) {
  return (
    // The ui ToggleGroup drops `orientation`, so up and down arrows need the primitive.
    <ToggleGroupPrimitive
      aria-label={label}
      orientation="vertical"
      value={[value]}
      onValueChange={(next) => onPick(next[0])}
      disabled={disabled}
      className={cn('flex w-full flex-col items-stretch gap-0.5', className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className="h-auto w-full justify-start gap-3 rounded-lg p-2 text-left font-normal whitespace-normal"
        >
          <OptionContent option={option} />
          <Check
            className={cn('size-4 shrink-0', {
              invisible: option.value !== value,
            })}
          />
        </ToggleGroupItem>
      ))}
    </ToggleGroupPrimitive>
  );
}

function SearchList<V extends string>({
  label,
  value,
  options,
  disabled,
  onPick,
  placeholder,
  className,
}: ChooserProps<V> & { placeholder: string }) {
  return (
    <Command
      label={label}
      defaultValue={value}
      className={cn('bg-transparent', className)}
    >
      <CommandInput placeholder={placeholder} disabled={disabled} />
      <CommandList className="mt-1 max-h-96">
        <CommandEmpty>Nothing matches that search.</CommandEmpty>
        {options.map((option) => (
          <CommandItem
            key={option.value}
            value={option.value}
            keywords={[option.label, option.description ?? '']}
            disabled={disabled || option.disabled}
            data-checked={option.value === value}
            onSelect={onPick}
            className="gap-3 rounded-lg p-2"
          >
            <OptionContent option={option} />
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}

function OptionContent({ option }: { option: PickerOption }) {
  return (
    <>
      {option.thumb || option.icon ? (
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
          {option.thumb ? (
            <img
              src={option.thumb}
              alt=""
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <Lead
              icon={option.icon}
              size={16}
              className="text-muted-foreground"
            />
          )}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{option.label}</span>
        {option.description ? (
          <span className="line-clamp-1 text-xs text-muted-foreground">
            {option.description}
          </span>
        ) : null}
      </span>
      {option.meta ? (
        <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
          {option.meta}
        </span>
      ) : null}
    </>
  );
}

function CountPicker({
  label,
  icon: Icon,
  variant = 'chip',
  disabled,
  className,
  value,
  onValueChange,
  min,
  max,
  step = 1,
}: StepperProps) {
  const labelId = useId();
  const stepper = {
    value,
    min,
    max,
    step,
    onValueChange,
    disabled,
  };

  if (variant !== 'row')
    return (
      <Stepper
        {...stepper}
        label={label}
        compact={variant === 'chip'}
        className={className}
      />
    );

  return (
    <div
      className={cn(
        'flex h-14 w-full items-center gap-3 rounded-lg bg-muted pr-2.5 pl-3',
        className
      )}
    >
      {Icon ? (
        <span className={ROW_TILE}>
          <Icon className="size-4" strokeWidth={1.5} />
        </span>
      ) : null}
      <span
        id={labelId}
        className="min-w-0 flex-1 truncate text-sm font-medium"
      >
        {label}
      </span>
      <Stepper {...stepper} labelledBy={labelId} className="bg-background/60" />
    </div>
  );
}

function Stepper({
  value,
  min,
  max,
  step,
  onValueChange,
  disabled,
  label,
  labelledBy,
  compact,
  className,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onValueChange: (value: number) => void;
  disabled?: boolean;
  label?: string;
  labelledBy?: string;
  compact?: boolean;
  className?: string;
}) {
  const button =
    'hover:bg-accent dark:hover:bg-accent data-disabled:pointer-events-none data-disabled:opacity-40';
  const size = compact ? 'icon-xs' : 'icon-sm';
  return (
    <div
      role="group"
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-muted px-1',
        { 'h-8 rounded-md': compact },
        className
      )}
    >
      <Button
        variant="ghost"
        size={size}
        aria-label="Fewer"
        focusableWhenDisabled
        disabled={disabled || value <= min}
        onClick={() => onValueChange(Math.max(min, value - step))}
        className={button}
      >
        <Minus className="size-3.5" />
      </Button>
      <output
        aria-live="polite"
        className={cn(
          'text-center text-sm font-medium tabular-nums',
          compact ? 'min-w-6' : 'min-w-12'
        )}
      >
        {value}
        <span className={cn('text-muted-foreground', { 'sr-only': compact })}>
          <span aria-hidden="true"> / </span>
          <span className="sr-only"> of </span>
          {max}
        </span>
      </output>
      <Button
        variant="ghost"
        size={size}
        aria-label="More"
        focusableWhenDisabled
        disabled={disabled || value >= max}
        onClick={() => onValueChange(Math.min(max, value + step))}
        className={button}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}

function Lead({
  icon: Icon,
  ratio,
  size,
  className,
}: {
  icon?: LucideIcon;
  ratio?: string;
  size: 14 | 16;
  className?: string;
}) {
  if (ratio !== undefined)
    return <RatioGlyph value={ratio} box={size} className={className} />;
  if (!Icon) return null;
  return (
    <Icon
      className={cn('shrink-0', size === 14 ? 'size-3.5' : 'size-4', className)}
      strokeWidth={1.5}
    />
  );
}

function RatioGlyph({
  value,
  box,
  className,
}: {
  value: string;
  box: number;
  className?: string;
}) {
  const ratio = ratioOf(value) || 1;
  const width = ratio >= 1 ? box : Math.max(box * ratio, 3);
  const height = ratio >= 1 ? Math.max(box / ratio, 3) : box;
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center', className)}
      style={{ width: box, height: box }}
    >
      <span
        className="rounded-xs border-[1.5px] border-current"
        style={{ width, height }}
      />
    </span>
  );
}
