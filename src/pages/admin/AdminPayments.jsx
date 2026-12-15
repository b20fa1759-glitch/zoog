import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CreditCard } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatDate, formatPrice } from "../../lib/format";
import { EmptyState, ErrorState, Loading } from "../../components/States";

const PAYMENT_STATUS = {
  pending: { label: "Хүлээгдэж буй", className: "bg-amber-100 text-amber-800" },
  paid: { label: "Төлөгдсөн", className: "bg-emerald-100 text-emerald-800" },
  failed: { label: "Амжилтгүй", className: "bg-red-100 text-red-800" },
  expired: { label: "Хугацаа дууссан", className: "bg-stone-200 text-stone-700" },
};

// QPay (Botxon) төлбөрийн бүх оролдлого (webhook-оор шинэчлэгдэнэ)
export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    let query = supabase
      .from("payments")
      .select("*, profiles(full_name), orders(id, restaurants(name))")
      .order("created_at", { ascending: false });
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) setError(error.message);
    else setPayments(data);
    setLoading(false);
  }

  useEffect(() => {
    load();

    // Webhook төлбөрийг "paid" болгоход жагсаалт шууд шинэчлэгдэнэ
    const channel = supabase
      .channel("admin-payments")
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const paidTotal = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Төлбөрүүд</h1>
          <p className="text-sm text-slate-500">QPay (Botxon) · webhook-оор автоматаар шинэчлэгдэнэ</p>
        </div>
        <div className="card px-4 py-2 text-right">
          <p className="text-xs text-slate-500">Төлөгдсөн нийт</p>
          <p className="text-lg font-bold">{formatPrice(paidTotal)}</p>
        </div>
      </div>

      <select className="input mb-4 sm:w-56" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Бүх төлөв</option>
        {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
          <option key={k} value={k}>{v.label}</option>
        ))}
      </select>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : payments.length === 0 ? (
        <EmptyState icon={CreditCard} title="Төлбөр алга" description="Хэрэглэгч захиалгаа төлөхөд энд харагдана." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-stone-200 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Огноо</th>
                <th className="px-4 py-3 font-medium">Захиалга</th>
                <th className="px-4 py-3 font-medium">Хэрэглэгч</th>
                <th className="px-4 py-3 text-right font-medium">Дүн</th>
                <th className="px-4 py-3 font-medium">Төлөв</th>
                <th className="px-4 py-3 font-medium">Нэхэмжлэх ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {payments.map((p) => {
                const s = PAYMENT_STATUS[p.status];
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 text-slate-600">{formatDate(p.paid_at ?? p.created_at)}</td>
                    <td className="px-4 py-3">
                      <Link to={`/orders/${p.order_id}`} className="font-medium hover:underline">
                        #{p.order_id} · {p.orders?.restaurants?.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.profiles?.full_name ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatPrice(p.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>{s.label}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400" title={p.provider_ref}>
                      {p.provider_ref?.slice(0, 14)}…
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
