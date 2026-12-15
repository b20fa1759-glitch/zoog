import { useEffect, useState } from "react";
import { ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatPrice, STATUS_COLORS, STATUS_LABELS } from "../lib/format";
import { EmptyState, ErrorState, Loading } from "../components/States";

export default function MyOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // RLS-ийн ачаар зөвхөн өөрийн захиалга ирнэ; eq нь нэмэлт тодорхой болгох зорилготой
    supabase
      .from("orders")
      .select("id, status, total, created_at, restaurants(name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setOrders(data);
        setLoading(false);
      });
  }, [user.id]);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Миний захиалгууд</h1>
      {orders.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Захиалга алга"
          description="Та одоогоор захиалга өгөөгүй байна."
          action={<Link to="/" className="btn-primary">Ресторан үзэх</Link>}
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className="card flex items-center justify-between gap-3 p-4 hover:shadow-md">
                <div>
                  <p className="font-semibold">
                    #{o.id} · {o.restaurants?.name}
                  </p>
                  <p className="text-sm text-stone-500">{formatDate(o.created_at)}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[o.status]}`}>
                    {STATUS_LABELS[o.status]}
                  </span>
                  <span className="text-sm font-medium">{formatPrice(o.total)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
