// Устгахаас өмнө баталгаажуулах цонх.
// open=false үед юу ч харуулахгүй.
export default function ConfirmDialog({
  open,
  title = "Та итгэлтэй байна уу?",
  message,
  confirmText = "Устгах",
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div className="card w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold">{title}</h3>
        {message && <p className="mt-2 text-sm text-stone-600">{message}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-secondary" onClick={onCancel} disabled={loading}>
            Болих
          </button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? "Түр хүлээнэ үү..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
