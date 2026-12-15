import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import toast from "react-hot-toast";
import { Bike, ChevronRight, Crosshair, Home, MapPin, MousePointerClick, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatPrice, UB_CENTER } from "../lib/format";
import { distanceKm, useAddress } from "../context/AddressContext";
import { ATTRIBUTION, ClickHandler, FitBounds, FlyTo, markerIcons, restaurantMarker, TILE_URL } from "../components/Maps";
import { OpenBadge, RestaurantImage } from "../components/RestaurantCard";
import { ErrorState, Loading } from "../components/States";

// "Хүргэлтийн хаяг" — сайтад бүртгэлтэй БҮХ рестораныг том газрын зураг дээр харуулна.
// Хэрэглэгч хаягаа сонговол ресторануудыг ойроос нь эрэмбэлнэ.
export default function RestaurantsMap() {
  const { address, setAddress } = useAddress();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null); // идэвхтэй рестораны id
  const [flyTarget, setFlyTarget] = useState(null);

  useEffect(() => {
    supabase
      .from("restaurants")
      .select("id, name, image_url, lat, lng, open_time, close_time, delivery_fee, address")
      .not("lat", "is", null)
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setRestaurants(data);
        setLoading(false);
      });
  }, []);

  // Хаяг сонгосон бол зайг тооцож, ойроос нь эрэмбэлнэ (useMemo — дахин дахин тооцохгүй)
  const list = useMemo(() => {
    const withDistance = restaurants.map((r) => ({
      ...r,
      distance: address ? distanceKm(address, [r.lat, r.lng]) : null,
    }));
    return address ? withDistance.sort((a, b) => a.distance - b.distance) : withDistance;
  }, [restaurants, address]);

  function focus(r) {
    setSelected(r.id);
    setFlyTarget([r.lat, r.lng]);
  }

  function locateMe() {
    if (!navigator.geolocation) return toast.error("Таны хөтөч байршил тодорхойлох боломжгүй");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = [pos.coords.latitude, pos.coords.longitude];
        setAddress(p);
        setFlyTarget(p);
        toast.success("Таны байршлыг оллоо");
      },
      () => toast.error("Байршил авах зөвшөөрөл олгогдсонгүй")
    );
  }

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  const points = restaurants.map((r) => [r.lat, r.lng]);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-brand-600">
            <MapPin size={26} /> Хүргэлтийн хаяг
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <MousePointerClick size={16} /> Газрын зураг дээр дарж хүргүүлэх хаягаа сонгоно уу.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={locateMe}>
            <Crosshair size={16} /> Миний байршил
          </button>
          {address && (
            <button className="btn-secondary text-accent-600" onClick={() => setAddress(null)}>
              <Trash2 size={16} /> Арилгах
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        {/* Рестораны жагсаалт */}
        <aside className="card order-2 max-h-[70vh] overflow-y-auto lg:order-1">
          <p className="sticky top-0 z-10 border-b border-stone-100 bg-white px-4 py-3 text-sm font-medium text-slate-600">
            {address ? "Танд ойр ресторанууд" : `${list.length} ресторан`}
          </p>
          <ul className="divide-y divide-stone-100">
            {list.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => focus(r)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-brand-50 ${
                    selected === r.id ? "bg-brand-50" : ""
                  }`}
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                    <RestaurantImage restaurant={r} small />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900">{r.name}</p>
                    <p className="flex items-center gap-2 text-xs text-slate-500">
                      {r.distance != null && <span className="font-medium text-brand-600">{r.distance.toFixed(1)} км</span>}
                      <span className="flex items-center gap-1"><Bike size={12} /> {formatPrice(r.delivery_fee)}</span>
                    </p>
                  </div>
                  <OpenBadge restaurant={r} />
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Том газрын зураг */}
        <div className="card order-1 overflow-hidden lg:order-2">
          <MapContainer center={address ?? UB_CENTER} zoom={13} className="h-[55vh] w-full lg:h-[70vh]">
            <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
            <ClickHandler onPick={setAddress} />
            <FitBounds points={points} />
            <FlyTo position={flyTarget} />

            {restaurants.map((r) => (
              <Marker
                key={r.id}
                position={[r.lat, r.lng]}
                icon={restaurantMarker(r, selected === r.id)}
                eventHandlers={{ click: () => setSelected(r.id) }}
              >
                <Popup>
                  <div className="w-44">
                    <p className="text-sm font-semibold">{r.name}</p>
                    <div className="my-1"><OpenBadge restaurant={r} /></div>
                    <Link to={`/restaurants/${r.id}`} className="mt-1 flex items-center gap-1 text-sm font-medium text-brand-600">
                      Цэс үзэх <ChevronRight size={14} />
                    </Link>
                  </div>
                </Popup>
              </Marker>
            ))}

            {address && (
              <Marker position={address} icon={markerIcons.home}>
                <Popup>
                  <span className="flex items-center gap-1"><Home size={14} /> Таны хүргэлтийн хаяг</span>
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
