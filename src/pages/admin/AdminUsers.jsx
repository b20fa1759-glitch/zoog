import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Search, Shield, ShieldOff, Users } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../lib/format";
import ConfirmDialog from "../../components/ConfirmDialog";
import { EmptyState, ErrorState, Loading } from "../../components/States";

// Хэрэглэгчдийн жагсаалт, эрх (user/admin) солих
export default function AdminUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null); // эрх солих гэж буй хэрэглэгч
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    // orders(count) — хэрэглэгч бүрийн захиалгын тоог нэг query-гээр авна
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, phone, role, created_at, orders(count)")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setUsers(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function changeRole() {
    const newRole = pending.role === "admin" ? "user" : "admin";
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", pending.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success(newRole === "admin" ? "Админ эрх олголоо" : "Админ эрхийг хаслаа");
      setUsers((list) => list.map((u) => (u.id === pending.id ? { ...u, role: newRole } : u)));
    }
    setPending(null);
  }

  const q = search.trim().toLowerCase();
  const filtered = users.filter(
    (u) =>
      (!roleFilter || u.role === roleFilter) &&
      (!q || (u.full_name ?? "").toLowerCase().includes(q) || (u.phone ?? "").includes(q))
  );

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Хэрэглэгчид</h1>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Нэр эсвэл утсаар хайх..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input sm:w-44" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">Бүх эрх</option>
          <option value="user">Хэрэглэгч</option>
          <option value="admin">Админ</option>
        </select>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="Хэрэглэгч олдсонгүй" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="border-b border-stone-200 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Нэр</th>
                <th className="px-4 py-3 font-medium">Утас</th>
                <th className="px-4 py-3 font-medium">Бүртгүүлсэн</th>
                <th className="px-4 py-3 text-right font-medium">Захиалга</th>
                <th className="px-4 py-3 font-medium">Эрх</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {u.full_name || "—"} {u.id === user.id && <span className="text-xs text-slate-400">(та)</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.phone || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3 text-right">{u.orders[0]?.count ?? 0}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${u.role === "admin" ? "bg-brand-50 text-brand-700" : "bg-stone-100 text-stone-700"}`}>
                      {u.role === "admin" ? "Админ" : "Хэрэглэгч"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {/* Өөрийнхөө эрхийг хасахаас сэргийлнэ (админгүй үлдэхгүй) */}
                    {u.id !== user.id && (
                      <button className="btn-secondary px-3 py-1.5" onClick={() => setPending(u)}>
                        {u.role === "admin" ? <><ShieldOff size={14} /> Эрх хасах</> : <><Shield size={14} /> Админ болгох</>}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!pending}
        title={pending?.role === "admin" ? "Админ эрхийг хасах уу?" : "Админ эрх олгох уу?"}
        message={`"${pending?.full_name || "Хэрэглэгч"}" ${pending?.role === "admin" ? "энгийн хэрэглэгч болно." : "бүх ресторан, захиалга, хэрэглэгчийг удирдах эрхтэй болно."}`}
        confirmText="Тийм"
        loading={saving}
        onConfirm={changeRole}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
