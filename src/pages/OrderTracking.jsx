import { useCallback, useEffect, useState } from "react";
import { Bell, Bike, CircleCheck, Home, MapPin, Phone, QrCode, ReceiptText, StickyNote, Store } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import QPayModal from "../components/QPayModal";
import { formatDate, formatPrice, STATUS_LABELS } from "../lib/format";
import OrderStatusSteps from "../components/OrderStatusSteps";
import { DeliveryMap } from "../components/Maps";
import { EmptyState, ErrorState, Loading } from "../components/States";

export default function OrderTracking() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  // Сагснаас ?pay=1 гэж ирвэл QPay цонх шууд нээгдэнэ
  const [payOpen, setPayOpen] = useState(searchParams.get("pay") === "1");
  const [justPaid, setJustPaid] = useState(false);

  useEffect(() => {
    if (searchParams.get("pay")) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [o, h] = await Promise.all([
      supabase
        .from("orders")
        .select("*, restaurants(name, lat, lng, phone), order_items(id, quantity, unit_price, menu_items(name))")
        .eq("id", id)
        .maybeSingle(),
      supabase.from("order_status_history").select("*").eq("order_id", id).order("created_at"),
    ]);
    if (o.error) setError(o.error.message);
    else {
      setOrder(o.data);
      setHistory(h.data ?? []);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();

    // Realtime: админ төлөв солих эсвэл хүргэгч хөдлөхөд хуудас шууд шинэчлэгдэнэ
    const channel = supabase
      .channel(`order-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${id}` },
        (payload) => {
          setOrder((prev) => {
            if (prev?.status === "pending" && payload.new.status === "paid") {
              // Төлбөр төлөгдлөө → QR цонхыг хааж, баярын мессеж
              setPayOpen(false);
              setJustPaid(true);
            }
            if (prev && prev.status !== payload.new.status) {
              toast(`Төлөв: ${STATUS_LABELS[payload.new.status]}`, { icon: <Bell size={18} className="text-brand-600" /> });
            }
            return prev ? { ...prev, ...payload.new } : prev;
          });
          supabase
            .from("order_status_history")
            .select("*")
            .eq("order_id", id)
            .order("created_at")
            .then(({ data }) => data && setHistory(data));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, load]);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!order)
    return <EmptyState icon={ReceiptText} title="Захиалга олдсонгүй" action={<Link to="/orders" className="btn-primary">Миний захиалга</Link>} />;

  const r = order.restaurants;
  const restaurantPos = r?.lat != null ? [r.lat, r.lng] : null;
  const destination = [order.delivery_lat, order.delivery_lng];
  const courier =
    order.status === "delivering" && order.courier_lat != null ? [order.courier_lat, order.courier_lng] : null;

  const message = {
    pending: "Захиалга хүлээн авлаа. Төлбөр баталгаажихыг хүлээж байна.",
    paid: "Төлбөр баталгаажлаа. Ресторан удахгүй бэлтгэж эхэлнэ.",
    preparing: "Тогооч таны хоолыг бэлтгэж байна.",
    delivering: "Хүргэгч зам дээр явж байна. Газрын зураг дээр хянаарай.",
    delivered: "Хүргэгдлээ. Сайхан хооллоорой!",
    cancelled: "Захиалга цуцлагдсан.",
  }[order.status];

  return (
    <div className="space-y-6">
      <div>
        <Link to="/orders" className="text-sm text-stone-500 hover:underline">← Миний захиалгууд</Link>
        <h1 className="mt-2 text-2xl font-bold">Захиалга #{order.id}</h1>
        <p className="text-sm text-stone-500">{r?.name} · {formatDate(order.created_at)}</p>
      </div>

      {/* Төлөгдөөгүй захиалга — QPay товч */}
      {order.status === "pending" && (
        <section className="card flex flex-col gap-3 border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-amber-900">Төлбөр төлөгдөөгүй байна</p>
            <p className="text-sm text-amber-800">Төлбөрөө төлсний дараа ресторан хоолыг бэлтгэж эхэлнэ.</p>
          </div>
          <button className="btn-primary shrink-0 py-2.5" onClick={() => setPayOpen(true)}>
            <QrCode size={18} /> QPay-ээр төлөх · {formatPrice(order.total)}
          </button>
        </section>
      )}

      {justPaid && (
        <section className="card flex items-center gap-3 border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <CircleCheck size={22} className="shrink-0" />
          <p className="font-semibold">Төлбөр амжилттай төлөгдлөө. Баярлалаа!</p>
        </section>
      )}

      <QPayModal orderId={order.id} open={payOpen && order.status === "pending"} onClose={() => setPayOpen(false)} />

      <section className="card p-5 sm:p-6">
        <OrderStatusSteps status={order.status} history={history} />
        <p className="mt-5 rounded-xl bg-brand-50 p-3 text-center text-sm font-medium text-brand-700">{message}</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-3 lg:col-span-2">
          <DeliveryMap restaurant={restaurantPos} destination={destination} courier={courier} />
          <div className="flex flex-wrap gap-4 px-2 pt-3 text-xs text-stone-600">
            <span className="flex items-center gap-1.5"><Store size={14} className="text-brand-600" /> Ресторан</span>
            <span className="flex items-center gap-1.5"><Bike size={14} className="text-emerald-600" /> Хүргэгч</span>
            <span className="flex items-center gap-1.5"><Home size={14} className="text-accent-600" /> Таны хаяг</span>
          </div>
        </section>

        <section className="card space-y-4 p-5 text-sm">
          <div>
            <h2 className="mb-2 font-semibold">Захиалсан хоол</h2>
            <ul className="space-y-1">
              {order.order_items.map((i) => (
                <li key={i.id} className="flex justify-between">
                  <span>{i.menu_items?.name} × {i.quantity}</span>
                  <span>{formatPrice(i.unit_price * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>
          <dl className="space-y-1 border-t border-stone-200 pt-3">
            <div className="flex justify-between"><dt>Хоол</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Хүргэлт</dt><dd>{formatPrice(order.delivery_fee)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Нийт</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
          <div className="border-t border-stone-200 pt-3 text-stone-600">
            <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0" /> {order.delivery_address}</p>
            <p className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0" /> {order.phone}</p>
            {order.note && <p className="flex gap-2"><StickyNote size={16} className="mt-0.5 shrink-0" /> {order.note}</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
