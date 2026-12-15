import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Bike, MapPinned, Search, SearchX, ShieldCheck, Store } from "lucide-react";
import RestaurantCard from "../components/RestaurantCard";
import HeroSlider from "../components/HeroSlider";
import Pagination from "../components/Pagination";
import { CardSkeleton, EmptyState, ErrorState } from "../components/States";

const PAGE_SIZE = 9;

const FEATURES = [
  { icon: Store, title: "Олон ресторан", text: "Бүгд нэг дор" },
  { icon: Bike, title: "Хүргэлт", text: "Гэрт тань хүргэнэ" },
  { icon: MapPinned, title: "Шууд хянах", text: "Газрын зураг дээр" },
  { icon: ShieldCheck, title: "Найдвартай", text: "Аюулгүй захиалга" },
];

const SORTS = {
  newest: { label: "Шинээр нэмэгдсэн", column: "created_at", ascending: false },
  name: { label: "Нэрээр (А–Я)", column: "name", ascending: true },
  fee_low: { label: "Хүргэлт хямд нь эхэндээ", column: "delivery_fee", ascending: true },
  price_low: { label: "Үнийн түвшин бага нь", column: "price_level", ascending: true },
  price_high: { label: "Үнийн түвшин их нь", column: "price_level", ascending: false },
};

export default function Home() {
  // Шүүлтүүрийг URL-д хадгална → линк хуваалцах, "буцах" товч ажиллана
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const priceLevel = params.get("price") ?? "";
  const sort = params.get("sort") ?? "newest";
  const page = Number(params.get("page") ?? 1);

  const [searchInput, setSearchInput] = useState(q);
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  function updateParam(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page"); // шүүлтүүр солигдвол 1-р хуудас руу
    setParams(next);
  }

  // Хайлтын талбарт бичих бүрт биш, 400ms зогссоны дараа хайна (debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== q) updateParam("q", searchInput.trim());
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => setCategories(data ?? []));

    // Слайдад зурагтай ресторануудыг эхэнд нь гаргана
    supabase
      .from("restaurants")
      .select("*, restaurant_categories(categories(name))")
      .order("image_url", { ascending: true, nullsFirst: false })
      .limit(5)
      .then(({ data }) => setFeatured(data ?? []));
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      // Ангиллаар шүүх үед !inner join ашиглана (N:M хүснэгтээр дамжина)
      const join = category ? "restaurant_categories!inner" : "restaurant_categories";
      let query = supabase
        .from("restaurants")
        .select(`*, ${join}(category_id, categories(name))`, { count: "exact" });

      if (q) query = query.ilike("name", `%${q}%`);
      if (category) query = query.eq("restaurant_categories.category_id", category);
      if (priceLevel) query = query.eq("price_level", priceLevel);

      const s = SORTS[sort] ?? SORTS.newest;
      const from = (page - 1) * PAGE_SIZE;
      query = query.order(s.column, { ascending: s.ascending }).range(from, from + PAGE_SIZE - 1);

      const { data, count, error } = await query;
      if (cancelled) return;
      if (error) setError(error.message);
      else {
        setRestaurants(data);
        setTotal(count ?? 0);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [q, category, priceLevel, sort, page, reloadKey]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const hasFilters = q || category || priceLevel;

  return (
    <div>
      {/* Гарчиг + хайлт */}
      <section className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-brand-600 sm:text-4xl">Монголын ресторанууд нэг дор</h1>
        <div className="relative w-full sm:max-w-sm">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Ресторан хайх..."
            className="input py-2.5 pl-10"
          />
        </div>
      </section>

      {/* Том зурагтай слайд */}
      <HeroSlider restaurants={featured} />

      {/* Гол боломжууд — icon-оор ойлгомжтой харуулна */}
      <section className="my-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="card flex items-center gap-3 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <f.icon size={22} />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">{f.title}</p>
              <p className="text-xs text-slate-500">{f.text}</p>
            </div>
          </div>
        ))}
      </section>

      <h2 className="mb-4 text-xl font-bold text-slate-900">Бүх ресторан</h2>

      {/* Ангиллууд */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
        {[{ id: "", name: "Бүгд" }, ...categories].map((c) => {
          const active = category === String(c.id);
          return (
            <button
              key={c.id || "all"}
              onClick={() => updateParam("category", String(c.id))}
              className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition ${
                active
                  ? "bg-brand-600 text-white"
                  : "border border-stone-300 bg-white text-slate-700 hover:border-brand-500 hover:text-brand-600"
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Шүүлтүүр, эрэмбэ */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-stone-600">
          {loading ? "Хайж байна..." : `${total} ресторан олдлоо`}
        </p>
        <div className="flex gap-2">
          <select className="input w-auto" value={priceLevel} onChange={(e) => updateParam("price", e.target.value)}>
            <option value="">Бүх үнэ</option>
            <option value="1">₮ Хямд</option>
            <option value="2">₮₮ Дунд</option>
            <option value="3">₮₮₮ Үнэтэй</option>
          </select>
          <select className="input w-auto" value={sort} onChange={(e) => updateParam("sort", e.target.value)}>
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Ресторан олдсонгүй"
          description={hasFilters ? "Өөр түлхүүр үгээр хайх эсвэл шүүлтүүрээ цэвэрлэнэ үү." : "Одоогоор ресторан бүртгэгдээгүй байна."}
          action={
            hasFilters && (
              <button
                className="btn-secondary"
                onClick={() => {
                  setSearchInput("");
                  setParams({});
                }}
              >
                Шүүлтүүр цэвэрлэх
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={(p) => updateParam("page", String(p))} />
        </>
      )}
    </div>
  );
}
