export function Progress({ done, total, uni }: { done: number; total: number; uni?: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div data-uni={uni} className="flex items-center gap-3">
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-3"
        role="progressbar"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        <div className="h-full rounded-full transition-[width]" style={{ width: `${pct}%`, background: uni ? "var(--uni-brand)" : "var(--accent)" }} />
      </div>
      <span className="num text-xs text-muted">
        {done}/{total}
      </span>
    </div>
  );
}
