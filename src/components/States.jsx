// Ачаалж буй, хоосон, алдааны төлөвүүдийг нэг хэв маягаар харуулна.
import { AlertTriangle, UtensilsCrossed } from "lucide-react";

export function Loading({ text = "Ачаалж байна..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-stone-500">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = UtensilsCrossed, title, description, action }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="mb-2 grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-600">
        <Icon size={30} strokeWidth={1.75} />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="max-w-md text-sm text-stone-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center gap-2 border-red-200 bg-red-50 px-6 py-10 text-center">
      <AlertTriangle size={32} className="text-accent-600" />
      <h3 className="font-semibold text-red-800">Алдаа гарлаа</h3>
      <p className="text-sm text-red-700">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary mt-2">
          Дахин оролдох
        </button>
      )}
    </div>
  );
}

// Ачаалж байх үеийн "skeleton" карт
export function CardSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="aspect-[16/10] bg-stone-200" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-2/3 rounded bg-stone-200" />
        <div className="h-3 w-1/2 rounded bg-stone-200" />
      </div>
    </div>
  );
}
