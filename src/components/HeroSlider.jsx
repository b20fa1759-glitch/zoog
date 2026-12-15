import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bike, ChevronLeft, ChevronRight, Clock, Store } from "lucide-react";
import { formatPrice, formatTime } from "../lib/format";
import { OpenBadge } from "./RestaurantCard";

const INTERVAL = 5000; // 5 секунд тутам автоматаар солигдоно

// Нүүр хуудасны том зурагтай слайд.
// Сум, доорх цэгүүд, гар утсан дээр хуруугаар гүйлгэх (swipe) боломжтой.
export default function HeroSlider({ restaurants }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const count = restaurants.length;

  // % (modulo) ашиглан сүүлийнхээс эхнийх рүү, эхнийхээс сүүлийнх рүү эргэлдэнэ
  const go = useCallback((i) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (count === 0) return null;

  function onTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }
  function onTouchEnd(e) {
    if (touchStartX.current == null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 50) go(index + (diff < 0 ? 1 : -1));
    touchStartX.current = null;
  }

  return (
    <section
      className="relative h-[340px] overflow-hidden rounded-2xl bg-brand-700 sm:h-[420px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-roledescription="carousel"
    >
      {/* Слайдууд нэг мөрөнд байрлаж, translateX-ээр гүйнэ */}
      <div
        className="flex h-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {restaurants.map((r, i) => {
          const categories = r.restaurant_categories?.map((rc) => rc.categories?.name).filter(Boolean) ?? [];
          return (
            <div key={r.id} className="relative h-full w-full shrink-0" aria-hidden={i !== index}>
              {r.image_url ? (
                <img src={r.image_url} alt={r.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center bg-brand-600">
                  <Store size={120} strokeWidth={1} className="text-white/15" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/40 to-transparent" />

              <div className="absolute inset-y-0 left-0 flex max-w-xl flex-col justify-end gap-3 p-6 text-white sm:justify-center sm:py-12 sm:pl-20 sm:pr-12">
                <div className="flex flex-wrap items-center gap-2">
                  <OpenBadge restaurant={r} />
                  {categories.map((c) => (
                    <span key={c} className="rounded-md bg-white/15 px-2 py-0.5 text-xs font-medium backdrop-blur">
                      {c}
                    </span>
                  ))}
                </div>
                <h2 className="text-3xl font-bold leading-tight sm:text-5xl">{r.name}</h2>
                {r.description && <p className="line-clamp-2 text-white/85 sm:text-lg">{r.description}</p>}
                <div className="flex flex-wrap gap-4 text-sm text-white/85">
                  {r.open_time && (
                    <span className="flex items-center gap-1.5">
                      <Clock size={16} /> {formatTime(r.open_time)}–{formatTime(r.close_time)}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Bike size={16} /> Хүргэлт {formatPrice(r.delivery_fee)}
                  </span>
                </div>
                <Link
                  to={`/restaurants/${r.id}`}
                  tabIndex={i === index ? 0 : -1}
                  className="mt-1 inline-flex w-fit items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
                >
                  Цэс үзэх <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            onClick={() => go(index - 1)}
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-brand-700 shadow transition hover:bg-white sm:block"
            aria-label="Өмнөх"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            onClick={() => go(index + 1)}
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-brand-700 shadow transition hover:bg-white sm:block"
            aria-label="Дараах"
          >
            <ChevronRight size={22} />
          </button>

          <div className="absolute bottom-4 right-6 flex gap-2">
            {restaurants.map((r, i) => (
              <button
                key={r.id}
                onClick={() => go(i)}
                className={`h-2 rounded-full transition-all ${i === index ? "w-7 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
                aria-label={`${i + 1}-р слайд`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
