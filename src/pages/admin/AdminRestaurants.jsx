import { useEffect, useState } from "react";
import { Store } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";
import { formatPrice } from "../../lib/format";
import { RestaurantImage } from "../../components/RestaurantCard";
import ConfirmDialog from "../../components/ConfirmDialog";
import { EmptyState, ErrorState, Loading } from "../../components/States";

export default function AdminRestaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("restaurants")
      .select("*, menu_items(count)")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setRestaurants(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    setDeleting(true);
    const { error } = await supabase.from("restaurants").delete().eq("id", toDelete.id);
    setDeleting(false);
    if (error) {
      // Захиалгатай ресторан foreign key-ээс болж устахгүй → идэвхгүй болгохыг зөвлөнө
      toast.error(
        error.code === "23503"
          ? "Энэ ресторанд захиалга байгаа тул устгах боломжгүй. Засах хэсгээс идэвхгүй болгоно уу."
          : error.message
      );
    } else {
      toast.success("Ресторан устгагдлаа");
      setRestaurants((list) => list.filter((r) => r.id !== toDelete.id));
    }
    setToDelete(null);
  }

  const filtered = restaurants.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Ресторанууд</h1>
        <Link to="/admin/restaurants/new" className="btn-primary">+ Шинэ ресторан</Link>
      </div>
      <input className="input mb-4" placeholder="Нэрээр хайх..." value={search} onChange={(e) => setSearch(e.target.value)} />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Store} title="Ресторан олдсонгүй" />
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg">
                <RestaurantImage restaurant={r} small />
              </div>
              <div className="flex-1">
                <p className="font-semibold">
                  {r.name}{" "}
                  {!r.is_active && <span className="ml-1 rounded bg-stone-200 px-1.5 py-0.5 text-xs">Идэвхгүй</span>}
                </p>
                <p className="text-sm text-stone-500">
                  {r.menu_items[0]?.count ?? 0} хоол · хүргэлт {formatPrice(r.delivery_fee)}
                </p>
              </div>
              <div className="flex gap-2">
                <Link to={`/admin/restaurants/${r.id}/menu`} className="btn-secondary">Цэс</Link>
                <Link to={`/admin/restaurants/${r.id}/edit`} className="btn-secondary">Засах</Link>
                <button className="btn-secondary text-red-600" onClick={() => setToDelete(r)}>Устгах</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Ресторан устгах уу?"
        message={`"${toDelete?.name}" болон түүний бүх цэс устгагдана. Энэ үйлдлийг буцаах боломжгүй.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
