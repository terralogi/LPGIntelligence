import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="font-mono text-sm text-slate-400">404</p>
      <h1 className="mt-1 text-xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-1 text-sm text-slate-500">
        The link may be old, or the record was removed. Try the platform selector.
      </p>
      <Link
        href="/platforms"
        className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
      >
        Back to platforms
      </Link>
    </div>
  );
}
