export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="8" cy="12" r="5" stroke="var(--pink)" strokeWidth="2.2" />
        <path d="M13 12h9M19 12v3.5M16 12v2.5" stroke="var(--aqua)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className="display text-[21px] tracking-tight">
        Vice <em className="neon">Key</em>
      </span>
    </span>
  );
}

export function PlayButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="spec group inline-flex items-center gap-3 rounded-full border border-paper/30 bg-black/35 py-2 pl-2 pr-5 !text-[10px] text-paper backdrop-blur-sm transition hover:border-pink hover:text-pink"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-pink text-night">
        <svg width="10" height="11" viewBox="0 0 11 12" aria-hidden>
          <path d="M1 1 L10 6 L1 11 Z" fill="currentColor" />
        </svg>
      </span>
      {label}
    </button>
  );
}
