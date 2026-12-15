import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Loader2, RefreshCw, Smartphone, X } from "lucide-react";
import { createInvoice, checkPayment } from "../lib/payments";
import { formatPrice } from "../lib/format";

const POLL_MS = 5000; // 5 секунд тутам төлвийг шалгана

// QPay QR цонх. Нээгдэхэд нэхэмжлэх үүсгэж, QR болон банкны апп-ын товчуудыг харуулна.
// Төлбөр төлөгдөхөд захиалгын төлөв Realtime-аар "paid" болж, эцэг компонент цонхыг хаана.
export default function QPayModal({ orderId, open, onClose }) {
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const started = useRef(false);

  // Цонх нээгдэхэд нэг удаа нэхэмжлэх үүсгэнэ
  useEffect(() => {
    if (!open) {
      started.current = false;
      setInvoice(null);
      setError("");
      return;
    }
    if (started.current) return; // StrictMode-д давхар дуудагдахаас сэргийлнэ
    started.current = true;
    createInvoice(orderId)
      .then(setInvoice)
      .catch((err) => setError(err.message));
  }, [open, orderId]);

  // Webhook алдагдсан тохиолдолд нөөц болж 5 секунд тутам шалгана
  useEffect(() => {
    if (!open || !invoice) return;
    const timer = setInterval(() => {
      checkPayment(orderId).catch(() => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [open, invoice, orderId]);

  async function manualCheck() {
    setChecking(true);
    try {
      const res = await checkPayment(orderId);
      if (res.status !== "paid") setError("Төлбөр хараахан ирээгүй байна. Төлсөн бол хэдэн секунд хүлээнэ үү.");
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={onClose}>
      <div className="card relative w-full max-w-md p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-500 hover:bg-stone-100" onClick={onClose} aria-label="Хаах">
          <X size={20} />
        </button>

        <h2 className="text-lg font-bold text-slate-900">QPay-ээр төлөх</h2>
        <p className="text-sm text-slate-500">Банкны аппаараа QR кодыг уншуулна уу.</p>

        {!invoice && !error && (
          <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
            <Loader2 size={32} className="animate-spin text-brand-600" />
            <p className="text-sm">QR код үүсгэж байна...</p>
          </div>
        )}

        {error && !invoice && (
          <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>
        )}

        {invoice && (
          <>
            <p className="mt-4 text-center text-2xl font-bold text-brand-600">{formatPrice(invoice.amount)}</p>

            {/* QR — Botxon зураг өгвөл тэрийг, үгүй бол qrText-ээс өөрсдөө зурна */}
            <div className="mx-auto mt-3 w-fit rounded-2xl border border-stone-200 bg-white p-3">
                            {/* QR-г qrText-ээс өөрсдөө зурна — Botxon-ы зургийн формат өөр байж болно */}
              {invoice.qrText ? (
                <QRCodeSVG value={invoice.qrText} size={224} />
              ) : (
                <img
                  src={invoice.qrImage?.startsWith("data:") ? invoice.qrImage : `data:image/png;base64,${invoice.qrImage}`}
                  alt="QPay QR код"
                  className="h-56 w-56"
                />
              )}
              
            </div>

            {/* Гар утсан дээр банкны апп шууд нээх товчууд */}
            {invoice.urls?.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <Smartphone size={16} /> Утаснаас банкны апп-аар төлөх
                </p>
                <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                  {invoice.urls.map((bank) => (
                    <a
                      key={bank.name}
                      href={bank.link}
                      className="flex flex-col items-center gap-1 rounded-xl border border-stone-200 p-2 text-center text-[11px] text-slate-600 hover:border-brand-500"
                    >
                      {bank.logo && <img src={bank.logo} alt="" className="h-9 w-9 rounded-lg object-contain" />}
                      <span className="line-clamp-2">{bank.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">
              <Loader2 size={16} className="animate-spin" /> Төлбөр хүлээж байна — төлөгдмөгц автоматаар шинэчлэгдэнэ
            </div>
            {error && <p className="mt-2 text-center text-xs text-red-600">{error}</p>}

            <button className="btn-secondary mt-3 w-full" onClick={manualCheck} disabled={checking}>
              <RefreshCw size={16} className={checking ? "animate-spin" : ""} /> Төлбөр шалгах
            </button>
          </>
        )}
      </div>
    </div>
  );
}
