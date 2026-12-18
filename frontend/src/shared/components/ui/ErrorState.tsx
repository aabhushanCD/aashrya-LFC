import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = "We couldn't load this right now.", onRetry }: ErrorStateProps) {
  return (
    <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/50 px-6 py-10 text-center dark:border-rose-900/60 dark:bg-rose-950/20">
      <AlertCircle className="mb-3 text-rose-500" size={26} />
      <p className="max-w-md text-sm font-medium text-rose-800 dark:text-rose-200">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          <RefreshCw size={16} /> Try again
        </button>
      )}
    </div>
  );
}
