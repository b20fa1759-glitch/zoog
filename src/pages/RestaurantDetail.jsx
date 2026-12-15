import { useEffect, useState } from "react";
import { Bike, Clock, MapPin, NotebookText, Phone, SearchX, Soup, Wallet } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { useCart } from "../context/CartContext";
import { formatPrice, formatTime, PRICE_LEVELS } from "../lib/format";
import { OpenBadge, RestaurantImage } from "../components/RestaurantCard";
import { DeliveryMap } from "../components/Maps";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, Loading } from "../components/States";

export default function RestaurantDetail() {
  const { id } = useParams();
  const { cart, addItem } = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingItem, setPendingItem] = useState(null); // өөр рестораны сагс солих эсэх

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      // Ресторан болон цэсийг зэрэг (параллель) татна
      const [r, m] = await Promise.all([
        supabase.from("restaurants").select("*, restaurant_categories(categories(name))").eq("id", id).maybeSingle(),
        supabase.from("menu_items").select("*").eq("restaurant_id", id).order("name"),
      ]);
      if (r.error || m.error) setError((r.error || m.error).message);
      else {
        setRestaurant(r.data);
        setMenu(m.data);
      }
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!restaurant)
    return (
      <EmptyState
        icon={SearchX}
        title="Ресторан олдсонгүй"
        action={<Link to="/" className="btn-primary">Нүүр хуудас руу</Link>}
      />
    );

  const cartRestaurant = { id: restaurant.id, name: restaurant.name, delivery_fee: restaurant.delivery_fee, lat: restaurant.lat, lng: restaurant.lng };

  function handleAdd(item) {
    const ok = addItem(cartRestaurant, item);
    if (ok) toast.success(`${item.name} сагсанд нэмэгдлээ`);
    else setPendingItem(item);
  }

  function replaceCart() {
    addItem(cartRestaurant, pendingItem, { replace: true });
    toast.success(`Сагсыг шинэчилж, ${pendingItem.name} нэмлээ`);
    setPendingItem(null);
  }

  const categories = restaurant.restaurant_categories.map((rc) => rc.categories.name);
  const hasLocation = restaurant.lat != null && restaurant.lng != null;

  return (
    <div>
      <Link to="/" className="text-sm text-stone-500 hover:underline">← Бүх ресторан</Link>

      {/* Том зураг — хэрэглэгч аль ресторан болохыг шууд танина */}
      <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-3xl sm:aspect-[21/8]">
        <RestaurantImage restaurant={restaurant} />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/10 to-transparent" />
        <div className="absolute bottom-0 p-5 text-white sm:p-8">
          <h1 className="text-3xl font-bold sm:text-4xl">{restaurant.name}</h1>
          <p className="mt-1 text-white/90">{categories.join(" · ")}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Цэс */}
        <section className="lg:col-span-2">
          {restaurant.description && <p className="mb-6 text-stone-700">{restaurant.description}</p>}
          <h2 className="mb-4 text-xl font-semibold">Цэс</h2>
          {menu.length === 0 ? (
            <EmptyState icon={NotebookText} title="Цэс одоогоор хоосон байна" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {menu.map((item) => (
                <div key={item.id} className="card flex gap-3 p-3">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="grid h-full place-items-center text-stone-400"><Soup size={28} /></div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <h3 className="font-medium">{item.name}</h3>
                    {item.description && <p className="line-clamp-2 text-xs text-stone-500">{item.description}</p>}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <span className="font-semibold">{formatPrice(item.price)}</span>
                      {item.is_available ? (
                        <button className="btn-primary px-3 py-1" onClick={() => handleAdd(item)}>
                          + Нэмэх
                        </button>
                      ) : (
                        <span className="text-xs text-stone-400">Дууссан</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Мэдээлэл */}
        <aside className="space-y-4">
          <div className="card space-y-3 p-5 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Мэдээлэл</h2>
              <OpenBadge restaurant={restaurant} />
            </div>
            {restaurant.address && <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-600" /> {restaurant.address}</p>}
            {restaurant.phone && <p className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-brand-600" /> {restaurant.phone}</p>}
            {restaurant.open_time && (
              <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-brand-600" /> {formatTime(restaurant.open_time)} – {formatTime(restaurant.close_time)}</p>
            )}
            <p className="flex gap-2"><Wallet size={16} className="mt-0.5 shrink-0 text-brand-600" /> Үнийн түвшин: {PRICE_LEVELS[restaurant.price_level]}</p>
            <p className="flex gap-2"><Bike size={16} className="mt-0.5 shrink-0 text-brand-600" /> Хүргэлт: {formatPrice(restaurant.delivery_fee)}</p>
          </div>
          {hasLocation && (
            <div className="card p-3">
              <DeliveryMap restaurant={[restaurant.lat, restaurant.lng]} />
            </div>
          )}
          {cart.restaurant?.id === restaurant.id && cart.items.length > 0 && (
            <Link to="/cart" className="btn-primary w-full py-3">
              Сагс руу очих ({cart.items.reduce((s, i) => s + i.quantity, 0)})
            </Link>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={!!pendingItem}
        title="Сагсыг солих уу?"
        message={`Таны сагсанд "${cart.restaurant?.name}"-ийн хоол байна. Нэг захиалгад зөвхөн нэг рестораны хоол орно. Сагсыг хоослоод шинээр эхлэх үү?`}
        confirmText="Тийм, солих"
        onConfirm={replaceCart}
        onCancel={() => setPendingItem(null)}
      />
    </div>
  );
}
