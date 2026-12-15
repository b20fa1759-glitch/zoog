import { useEffect, useState } from "react";
import { Bike, MapPin, ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";
import { formatDate, formatPrice, ORDER_STEPS, STATUS_COLORS, STATUS_LABELS } from "../../lib/format";
import { EmptyState, ErrorState, Loading } from "../../components/States";

// pending → paid алхмыг админ ГАРААР хийхгүй: Botxon (QPay) webhook автоматаар хийнэ.
const NEXT_STATUS = {
  paid: "preparing",
  preparing: "delivering",
  delivering: "delivered",
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  async function load() {
    setLoading(true);
    let query = supabase
      .from("orders")
      .select("*, restaurants(name, lat, lng), profiles(full_name)")
      .order("created_at", { ascending: false });
    if (statusFilter) query = query.eq("status", statusFilter);
    if (dateFilter) {
      // Сонгосон өдрийн 00:00 – дараагийн өдрийн 00:00
      const start = new Date(dateFilter);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      query = query.gte("created_at", start.toISOString()).lt("created_at", end.toISOString());
    }
    const { data, error } = await query;
    if (error) setError(error.message);
    else setOrders(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, dateFilter]);

  async function updateOrder(order, changes, successMsg) {
    setBusyId(order.id);
    const { error } = await supabase.from("orders").update(changes).eq("id", order.id);
    setBusyId(null);
    if (error) return toast.error(error.message);
    toast.success(successMsg);
    setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, ...changes } : o)));
  }

  function advance(order) {
    const next = NEXT_STATUS[order.status];
    const changes = { status: next };
    // Хүргэлт эхлэхэд хүргэгч рестораны байршлаас гарна
    if (next === "delivering" && order.restaurants?.lat != null) {
      changes.courier_lat = order.restaurants.lat;
      changes.courier_lng = order.restaurants.lng;
    }
    if (next === "delivered") {
      changes.courier_lat = order.delivery_lat;
      changes.courier_lng = order.delivery_lng;
    }
    updateOrder(order, changes, `#${order.id} → ${STATUS_LABELS[next]}`);
  }

  // ТУРШИЛТ: бодит хүргэгчийн апп байхгүй тул хүргэгчийг
  // хаяг руу 25%-иар ойртуулж хөдөлгөөнийг дуурайлгана.
  function moveCourier(order) {
    if (order.courier_lat == null && order.restaurants?.lat == null) {
      return toast.error("Рестораны байршил тохируулаагүй байна");
    }
    const fromLat = order.courier_lat ?? order.restaurants.lat;
    const fromLng = order.courier_lng ?? order.restaurants.lng;
    const step = 0.25;
    const lat = fromLat + (order.delivery_lat - fromLat) * step;
    const lng = fromLng + (order.delivery_lng - fromLng) * step;
    updateOrder(order, { courier_lat: lat, courier_lng: lng }, "Хүргэгчийн байршил шинэчлэгдлээ");
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Захиалгууд</h1>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <select className="input sm:w-56" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Бүх төлөв</option>
          {[...ORDER_STEPS.map((s) => s.key), "cancelled"].map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        <input type="date" className="input sm:w-48" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        {(statusFilter || dateFilter) && (
          <button className="btn-secondary" onClick={() => { setStatusFilter(""); setDateFilter(""); }}>Цэвэрлэх</button>
        )}
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : orders.length === 0 ? (
        <EmptyState icon={ReceiptText} title="Захиалга олдсонгүй" />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link to={`/orders/${o.id}`} className="font-semibold hover:underline">
                    #{o.id} · {o.restaurants?.name}
                  </Link>
                  <p className="text-sm text-stone-500">
                    {o.profiles?.full_name ?? "Хэрэглэгч"} · {o.phone} · {formatDate(o.created_at)}
                  </p>
                  <p className="flex items-center gap-1 text-sm text-stone-500"><MapPin size={14} /> {o.delivery_address}</p>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[o.status]}`}>
                    {STATUS_LABELS[o.status]}
                  </span>
                  <p className="mt-1 font-medium">{formatPrice(o.total)}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {o.status === "pending" && (
                  <span className="text-sm text-slate-500">Төлбөр хүлээж байна (webhook автоматаар баталгаажуулна)</span>
                )}
                {NEXT_STATUS[o.status] && (
                  <button className="btn-primary" disabled={busyId === o.id} onClick={() => advance(o)}>
                    → {STATUS_LABELS[NEXT_STATUS[o.status]]}
                  </button>
                )}
                {o.status === "delivering" && (
                  <button className="btn-secondary" disabled={busyId === o.id} onClick={() => moveCourier(o)}>
                    <Bike size={16} /> Хүргэгчийг урагшлуулах
                  </button>
                )}
                {!["delivered", "cancelled"].includes(o.status) && (
                  <button
                    className="btn-secondary text-red-600"
                    disabled={busyId === o.id}
                    onClick={() => updateOrder(o, { status: "cancelled" }, `#${o.id} цуцлагдлаа`)}
                  >
                    Цуцлах
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
