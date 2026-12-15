import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useAddress } from "../context/AddressContext";
import { Lock, QrCode } from "lucide-react";
import { formatPrice } from "../lib/format";
import { LocationPicker } from "../components/Maps";
import { EmptyState } from "../components/States";

export default function Cart() {
  const { user, profile } = useAuth();
  const { cart, subtotal, updateQuantity, clear } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({ address: "", phone: profile?.phone ?? "", note: "" });
  // "Хүргэлтийн хаяг" хэсэгт сонгосон байршлыг анхдагч болгоно
  const { address, setAddress } = useAddress();
  const [location, setLocationState] = useState(address);
  const setLocation = (pos) => {
    setLocationState(pos);
    setAddress(pos);
  };
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (cart.items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Сагс хоосон байна"
        description="Ресторан сонгоод хоолоо нэмээрэй."
        action={<Link to="/" className="btn-primary">Ресторан үзэх</Link>}
      />
    );
  }

  const deliveryFee = cart.restaurant.delivery_fee;
  const restaurantPos = cart.restaurant.lat != null ? [cart.restaurant.lat, cart.restaurant.lng] : null;

  // Формын оролт шалгах (validation)
  function validate() {
    const e = {};
    if (form.address.trim().length < 5) e.address = "Хаягаа дэлгэрэнгүй бичнэ үү.";
    if (!/^\d{8}$/.test(form.phone.trim())) e.phone = "Утасны дугаар 8 оронтой байх ёстой.";
    if (!location) e.location = "Газрын зураг дээр дарж хүргэх байршлаа сонгоно уу.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) {
      toast.error("Захиалга өгөхийн тулд нэвтэрнэ үү");
      navigate("/login", { state: { from: "/cart" } });
      return;
    }
    if (!validate()) return;

    setSubmitting(true);
    // Үнийг серверт (place_order функц) дахин тооцно — frontend-ийн үнэд итгэхгүй
    const { data: orderId, error } = await supabase.rpc("place_order", {
      p_restaurant_id: cart.restaurant.id,
      p_items: cart.items.map((i) => ({ menu_item_id: i.id, quantity: i.quantity })),
      p_address: form.address.trim(),
      p_lat: location[0],
      p_lng: location[1],
      p_phone: form.phone.trim(),
      p_note: form.note.trim() || null,
    });
    if (error) {
      setSubmitting(false);
      toast.error(error.message);
      return;
    }
    clear();
    toast.success("Захиалга үүслээ. QPay-ээр төлнө үү.");
    // ?pay=1 → захиалгын хуудас нээгдэхэд QPay QR цонх автоматаар гарна
    navigate(`/orders/${orderId}?pay=1`);
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Сагс</h1>
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Хоолнууд */}
        <section className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <Link to={`/restaurants/${cart.restaurant.id}`} className="font-semibold hover:underline">
              {cart.restaurant.name}
            </Link>
            <button className="text-sm text-red-600 hover:underline" onClick={clear}>
              Хоослох
            </button>
          </div>
          <ul className="divide-y divide-stone-100">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-stone-500">{formatPrice(item.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn-secondary h-8 w-8 p-0" onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                    −
                  </button>
                  <span className="w-6 text-center">{item.quantity}</span>
                  <button className="btn-secondary h-8 w-8 p-0" onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                    +
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between"><dt>Хоолны дүн</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Хүргэлт</dt><dd>{formatPrice(deliveryFee)}</dd></div>
            <div className="flex justify-between pt-2 text-base font-semibold">
              <dt>Нийт</dt><dd>{formatPrice(subtotal + deliveryFee)}</dd>
            </div>
          </dl>
        </section>

        {/* Хүргэлтийн мэдээлэл */}
        <form onSubmit={handleSubmit} className="card space-y-4 p-5 lg:col-span-3" noValidate>
          <h2 className="font-semibold">Хүргэлтийн мэдээлэл</h2>
          <div>
            <label className="label" htmlFor="address">Хаяг</label>
            <input id="address" className="input" value={form.address} onChange={set("address")} placeholder="Дүүрэг, хороо, байр, орц, тоот" />
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>
          <div>
            <label className="label" htmlFor="phone">Утас</label>
            <input id="phone" className="input" inputMode="numeric" value={form.phone} onChange={set("phone")} placeholder="99112233" />
            {errors.phone && <p className="field-error">{errors.phone}</p>}
          </div>
          <div>
            <span className="label">Хүргэх байршил (газрын зураг дээр дарна уу)</span>
            <LocationPicker value={location} onChange={setLocation} restaurant={restaurantPos} />
            {errors.location && <p className="field-error">{errors.location}</p>}
          </div>
          <div>
            <label className="label" htmlFor="note">Нэмэлт тайлбар</label>
            <textarea id="note" rows={2} className="input" value={form.note} onChange={set("note")} placeholder="Жишээ: Хаалганы код 1234" />
          </div>
          <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
            <QrCode size={18} />
            {submitting ? "Илгээж байна..." : `Захиалаад QPay-ээр төлөх · ${formatPrice(subtotal + deliveryFee)}`}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-stone-500">
            <Lock size={14} /> Дараагийн алхамд QR код гарна — банкны аппаараа уншуулж төлнө.
          </p>
        </form>
      </div>
    </div>
  );
}
