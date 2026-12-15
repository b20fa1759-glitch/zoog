import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ReceiptText, Store, Users, Wallet } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatDate, formatPrice, STATUS_COLORS, STATUS_LABELS } from "../../lib/format";
import { ErrorState, Loading } from "../../components/States";

const BLUE = "#1e3a8a";
const GRID = "#e7e5e4";
const AXIS = { fontSize: 12, fill: "#64748b" };
const PAID_STATUSES = ["paid", "preparing", "delivering", "delivered"];
const RANGES = [7, 14, 30];

// Сүүлийн N өдрийн огноонуудыг ["2026-12-01", ...] хэлбэрээр
function lastDays(n) {
  const days = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d.toLocaleDateString("en-CA")); // YYYY-MM-DD (локал цагаар)
  }
  return days;
}
const dayKey = (iso) => new Date(iso).toLocaleDateString("en-CA");
const shortDay = (key) => key.slice(5).replace("-", "/"); // "12/15"

// Графикийн hover tooltip — текст нь текстийн өнгөтэй, тоо нь тодорхой
function ChartTooltip({ active, payload, label, format = (v) => v, labelFormat = (l) => l }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm shadow-md">
      <p className="text-xs text-slate-500">{labelFormat(label)}</p>
      <p className="font-semibold text-slate-900">{format(payload[0].value)}</p>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      <div className="mt-4 h-64">{children}</div>
    </section>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [range, setRange] = useState(14);

  useEffect(() => {
    async function load() {
      const [restaurants, profiles, orders] = await Promise.all([
        supabase.from("restaurants").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id, created_at"),
        supabase
          .from("orders")
          .select("id, status, total, created_at, restaurants(name), profiles(full_name)")
          .order("created_at", { ascending: false }),
      ]);
      const err = restaurants.error || profiles.error || orders.error;
      if (err) return setError(err.message);
      setData({ restaurantCount: restaurants.count, profiles: profiles.data, orders: orders.data });
    }
    load();
  }, []);

  // Графикийн өгөгдлийг нэг удаа бэлтгэнэ (range солигдоход л дахин тооцно)
  const stats = useMemo(() => {
    if (!data) return null;
    const days = lastDays(range);
    const revenueByDay = Object.fromEntries(days.map((d) => [d, 0]));
    const ordersByDay = Object.fromEntries(days.map((d) => [d, 0]));
    const usersByDay = Object.fromEntries(days.map((d) => [d, 0]));
    const byRestaurant = {};
    const byStatus = {};
    let revenue = 0;

    for (const o of data.orders) {
      byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
      const paid = PAID_STATUSES.includes(o.status);
      if (paid) revenue += o.total;
      const k = dayKey(o.created_at);
      if (k in ordersByDay) {
        ordersByDay[k] += 1;
        if (paid) revenueByDay[k] += o.total;
      }
      const name = o.restaurants?.name ?? "—";
      byRestaurant[name] = (byRestaurant[name] ?? 0) + 1;
    }
    for (const p of data.profiles) {
      const k = dayKey(p.created_at);
      if (k in usersByDay) usersByDay[k] += 1;
    }

    return {
      revenue,
      byStatus,
      daily: days.map((d) => ({ day: d, revenue: revenueByDay[d], orders: ordersByDay[d], users: usersByDay[d] })),
      topRestaurants: Object.entries(byRestaurant)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    };
  }, [data, range]);

  if (error) return <ErrorState message={error} />;
  if (!stats) return <Loading />;

  const cards = [
    { label: "Ресторан", value: data.restaurantCount, icon: Store },
    { label: "Хэрэглэгч", value: data.profiles.length, icon: Users },
    { label: "Захиалга", value: data.orders.length, icon: ReceiptText },
    { label: "Орлого (төлөгдсөн)", value: formatPrice(stats.revenue), icon: Wallet },
  ];
  const maxStatus = Math.max(1, ...Object.values(stats.byStatus));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Админ самбар</h1>
        {/* Хугацааны шүүлтүүр — бүх графикт нэг дор үйлчилнэ */}
        <div className="flex rounded-lg border border-stone-200 bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                range === r ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-stone-100"
              }`}
            >
              {r} хоног
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <c.icon size={16} className="text-brand-600" /> {c.label}
            </p>
            <p className="mt-1 text-2xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Өдрийн орлого" subtitle={`Сүүлийн ${range} хоног · төлөгдсөн захиалгаар`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.daily} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={56}
                tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}к` : v)} />
              <Tooltip cursor={{ fill: "#eef3fb" }} content={<ChartTooltip format={formatPrice} labelFormat={shortDay} />} />
              <Bar dataKey="revenue" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Өдрийн захиалга" subtitle={`Сүүлийн ${range} хоног · бүх төлөв`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats.daily} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={32} />
              <Tooltip cursor={{ stroke: "#94a3b8", strokeDasharray: "4 4" }}
                content={<ChartTooltip format={(v) => `${v} захиалга`} labelFormat={shortDay} />} />
              <Line type="monotone" dataKey="orders" stroke={BLUE} strokeWidth={2} dot={false}
                activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Ресторан бүрийн захиалга" subtitle="Хамгийн их захиалгатай 8 ресторан">
          {stats.topRestaurants.length === 0 ? (
            <p className="grid h-full place-items-center text-sm text-slate-500">Захиалга алга</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.topRestaurants} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={AXIS} axisLine={false} tickLine={false} width={120} />
                <Tooltip cursor={{ fill: "#eef3fb" }} content={<ChartTooltip format={(v) => `${v} захиалга`} />} />
                <Bar dataKey="count" fill={BLUE} radius={[0, 4, 4, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Шинэ хэрэглэгч" subtitle={`Сүүлийн ${range} хоног`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.daily} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={32} />
              <Tooltip cursor={{ fill: "#eef3fb" }} content={<ChartTooltip format={(v) => `${v} хэрэглэгч`} labelFormat={shortDay} />} />
              <Bar dataKey="users" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Захиалга төлөвөөр</h2>
          <div className="space-y-2">
            {Object.entries(STATUS_LABELS).map(([key, label]) => {
              const n = stats.byStatus[key] ?? 0;
              return (
                <div key={key} className="flex items-center gap-3 text-sm">
                  <span className="w-32 shrink-0 text-slate-600">{label}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${(n / maxStatus) * 100}%` }} />
                  </div>
                  <span className="w-8 text-right font-medium">{n}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Сүүлийн захиалгууд</h2>
            <Link to="/admin/orders" className="text-sm font-medium text-brand-600 hover:underline">Бүгдийг харах</Link>
          </div>
          {data.orders.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Захиалга алга</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {data.orders.slice(0, 6).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <Link to={`/orders/${o.id}`} className="font-medium hover:underline">#{o.id} · {o.restaurants?.name}</Link>
                    <p className="truncate text-xs text-slate-500">{o.profiles?.full_name ?? "Хэрэглэгч"} · {formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[o.status]}`}>{STATUS_LABELS[o.status]}</span>
                    <span className="w-20 text-right font-medium">{formatPrice(o.total)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
