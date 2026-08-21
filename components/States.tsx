"use client";

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 text-slate-500 py-16">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      {label}
    </div>
  );
}

export function Empty({ message = "No results found." }: { message?: string }) {
  return (
    <div className="text-center text-slate-400 py-16 border border-dashed border-slate-300 rounded-lg">
      {message}
    </div>
  );
}

export function ErrorView({ message }: { message: string }) {
  return (
    <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-4 text-sm">
      {message}
    </div>
  );
}
