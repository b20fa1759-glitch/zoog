import { useEffect, useState } from "react";
import { Tags } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";
import ConfirmDialog from "../../components/ConfirmDialog";
import { EmptyState, Loading } from "../../components/States";

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [toDelete, setToDelete] = useState(null);

  async function load() {
    const { data, error } = await supabase.from("categories").select("*, restaurant_categories(count)").order("name");
    if (error) toast.error(error.message);
    else setCategories(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error("Ангиллын нэр хамгийн багадаа 2 тэмдэгт.");
    const { error } = await supabase.from("categories").insert({ name: name.trim() });
    if (error) return toast.error(error.code === "23505" ? "Ийм ангилал аль хэдийн байна." : error.message);
    toast.success("Ангилал нэмэгдлээ");
    setName("");
    load();
  }

  async function handleRename(id) {
    if (editName.trim().length < 2) return toast.error("Нэр хэт богино байна.");
    const { error } = await supabase.from("categories").update({ name: editName.trim() }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Шинэчлэгдлээ");
    setEditingId(null);
    load();
  }

  async function handleDelete() {
    const { error } = await supabase.from("categories").delete().eq("id", toDelete.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Ангилал устгагдлаа");
      load();
    }
    setToDelete(null);
  }

  if (loading) return <Loading />;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Ангилал</h1>
      <form onSubmit={handleAdd} className="mb-6 flex gap-2">
        <input className="input" placeholder="Шинэ ангиллын нэр" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary shrink-0">Нэмэх</button>
      </form>

      {categories.length === 0 ? (
        <EmptyState icon={Tags} title="Ангилал алга" />
      ) : (
        <ul className="card divide-y divide-stone-100">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-2 p-3">
              {editingId === c.id ? (
                <>
                  <input className="input" value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
                  <button className="btn-primary" onClick={() => handleRename(c.id)}>Хадгалах</button>
                  <button className="btn-secondary" onClick={() => setEditingId(null)}>Болих</button>
                </>
              ) : (
                <>
                  <span className="flex-1">
                    {c.name}{" "}
                    <span className="text-sm text-stone-400">({c.restaurant_categories[0]?.count ?? 0} ресторан)</span>
                  </span>
                  <button className="btn-secondary" onClick={() => { setEditingId(c.id); setEditName(c.name); }}>Засах</button>
                  <button className="btn-secondary text-red-600" onClick={() => setToDelete(c)}>Устгах</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Ангилал устгах уу?"
        message={`"${toDelete?.name}" ангилал устгагдана. Ресторанууд өөрсдөө устахгүй.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
