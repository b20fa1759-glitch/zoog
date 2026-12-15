export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-8 flex items-center justify-center gap-2">
      <button className="btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Өмнөх
      </button>
      <span className="px-3 text-sm text-stone-600">
        {page} / {totalPages}
      </span>
      <button className="btn-secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Дараах →
      </button>
    </div>
  );
}
