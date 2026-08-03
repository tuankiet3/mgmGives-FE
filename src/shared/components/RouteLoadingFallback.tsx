export default function RouteLoadingFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="text-center" role="status" aria-live="polite">
        <div
          className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-slate-600">Loading page…</p>
      </div>
    </main>
  );
}
