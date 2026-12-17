import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = "Loading..." }: LoadingStateProps) {
  return (
    <div className="flex min-h-60 flex-col items-center justify-center gap-3 text-sm text-slate-500">
      <Loader2 className="animate-spin text-blue-600" size={24} />
      <span>{label}</span>
    </div>
  );
}
