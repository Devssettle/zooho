import Link from "next/link";
import { CircleAlert, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-14 h-14 rounded-2xl bg-brand-light text-brand flex items-center justify-center mb-4 border border-brand/20">
        <CircleAlert className="w-7 h-7" />
      </div>
      <h2 className="text-2xl font-black text-ink uppercase tracking-tight">
        404 - Page Not Found
      </h2>
      <p className="text-xs text-ink-muted mt-2 max-w-sm">
        The requested financial record or management route does not exist or has been moved.
      </p>
      <div className="mt-6">
        <Link
          href="/"
          className="inline-flex items-center space-x-2 text-xs font-bold px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
