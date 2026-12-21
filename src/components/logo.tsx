export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        className="size-6 shrink-0 text-primary"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M23 7H12L5 14v10l5 5h12l5-5v-9H15v5h7v2l-2 2h-8l-2-2v-6l4-4h9z"
          fill="currentColor"
        />
        <path d="m24 3 5 5-5 5V3Z" fill="currentColor" />
      </svg>
      <span
        data-slot="name"
        className="font-heading text-lg font-semibold tracking-tight"
      >
        Glyphroom
      </span>
    </span>
  );
}
