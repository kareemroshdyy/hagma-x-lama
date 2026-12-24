export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-text-faint">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent" />
        <span className="u-label text-[11px]">Loading</span>
      </div>
    </div>
  );
}
