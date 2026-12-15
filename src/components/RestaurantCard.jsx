import { Link } from "react-router-dom";
import { Bike, Clock } from "lucide-react";
import { formatPrice, formatTime, isOpenNow, PRICE_LEVELS } from "../lib/format";

// Рестораны зураг. Зураг байхгүй үед саарал дэвсгэр дээр нэрийн эхний үсгийг харуулна.
export function RestaurantImage({ restaurant, className = "", small = false }) {
  if (restaurant.image_url) {
    return (
      <img
        src={restaurant.image_url}
        alt={restaurant.name}
        className={`h-full w-full object-cover ${className}`}
        loading="lazy"
      />
    );
  }
  return (
    <div className={`grid h-full w-full place-items-center bg-stone-200 ${className}`}>
      <span className={`${small ? "text-lg" : "text-4xl"} font-semibold text-stone-400`}>{restaurant.name.charAt(0)}</span>
    </div>
  );
}

// "Нээлттэй / Хаалттай" тэмдэг
export function OpenBadge({ restaurant }) {
  const open = isOpenNow(restaurant.open_time, restaurant.close_time);
  if (open === null) return null;
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-xs font-medium ${
        open ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-accent-600"
      }`}
    >
      {open ? "Нээлттэй" : "Хаалттай"}
    </span>
  );
}

export default function RestaurantCard({ restaurant }) {
  const categories = restaurant.restaurant_categories?.map((rc) => rc.categories?.name).filter(Boolean) ?? [];

  return (
    <Link
      to={`/restaurants/${restaurant.id}`}
      className="card group overflow-hidden transition hover:border-brand-500 hover:shadow-md"
    >
      <div className="aspect-[16/10] overflow-hidden">
        <RestaurantImage restaurant={restaurant} className="transition duration-300 group-hover:scale-105" />
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900">{restaurant.name}</h3>
          <OpenBadge restaurant={restaurant} />
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {[...categories, PRICE_LEVELS[restaurant.price_level]].join(" · ")}
        </p>
        <div className="mt-3 flex flex-wrap gap-3 border-t border-stone-100 pt-3 text-xs text-slate-500">
          {restaurant.open_time && (
            <span className="flex items-center gap-1"><Clock size={14} /> {formatTime(restaurant.open_time)}–{formatTime(restaurant.close_time)}</span>
          )}
          <span className="flex items-center gap-1"><Bike size={14} /> {formatPrice(restaurant.delivery_fee)}</span>
        </div>
      </div>
    </Link>
  );
}
