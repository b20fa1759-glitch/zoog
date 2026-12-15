import { useEffect, useState } from "react";
import { NotebookText, Soup } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";
import { uploadImage } from "../../lib/storage";
import { formatPrice } from "../../lib/format";
import ImageUpload from "../../components/ImageUpload";
import ConfirmDialog from "../../components/ConfirmDialog";
import { EmptyState, ErrorState, Loading } from "../../components/States";

const emptyItem = { name: "", description: "", price: "", is_available: true, image_url: null };

// Нэг рестораны цэсийг удирдах (CRUD) хуудас
export default function AdminMenu() {
  const { id: restaurantId } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(null); // null = форм хаалттай, {} = шинэ, {id..} = засах
  const [form, setForm] = useState(emptyItem);
  const [imageFile, setImageFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  async function load() {
    setLoading(true);
    const [r, m] = await Promise.all([
      supabase.from("restaurants").select("id, name").eq("id", restaurantId).single(),
      supabase.from("menu_items").select("*").eq("restaurant_id", restaurantId).order("name"),
    ]);
    if (r.error || m.error) setError((r.error || m.error).message);
    else {
      setRestaurant(r.data);
      setItems(m.data);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  function openForm(item) {
    setEditing(item ?? {});
    setForm(item ? { ...item, description: item.description ?? "" } : emptyItem);
    setImageFile(null);
    setErrors({});
  }

  async function handleSave(e) {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Хоолны нэрээ оруулна уу.";
    const price = Number(form.price);
    if (!Number.isInteger(price) || price <= 0) errs.price = "Үнэ эерэг бүхэл тоо байх ёстой.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      let image_url = form.image_url;
      if (imageFile) image_url = await uploadImage(imageFile, "menu");

      const payload = {
        restaurant_id: Number(restaurantId),
        name: form.name.trim(),
        description: form.description.trim() || null,
        price,
        is_available: form.is_available,
        image_url,
      };

      const query = editing.id
        ? supabase.from("menu_items").update(payload).eq("id", editing.id)
        : supabase.from("menu_items").insert(payload);
      const { error } = await query;
      if (error) throw error;

      toast.success(editing.id ? "Хоол шинэчлэгдлээ" : "Хоол нэмэгдлээ");
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const { error } = await supabase.from("menu_items").delete().eq("id", toDelete.id);
    if (error) {
      toast.error(
        error.code === "23503"
          ? "Энэ хоол захиалгад орсон тул устгах боломжгүй. «Дууссан» болгоно уу."
          : error.message
      );
    } else {
      toast.success("Хоол устгагдлаа");
      setItems((list) => list.filter((i) => i.id !== toDelete.id));
    }
    setToDelete(null);
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <Link to="/admin/restaurants" className="text-sm text-stone-500 hover:underline">← Ресторанууд</Link>
      <div className="mb-6 mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{restaurant.name} — цэс</h1>
        <button className="btn-primary" onClick={() => openForm(null)}>+ Хоол нэмэх</button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={NotebookText} title="Цэс хоосон" description="Эхний хоолоо нэмээрэй." />
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="card flex items-center gap-3 p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-stone-400"><Soup size={22} /></div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {item.name}
                  {!item.is_available && <span className="ml-2 rounded bg-stone-200 px-1.5 py-0.5 text-xs">Дууссан</span>}
                </p>
                <p className="text-sm text-stone-500">{formatPrice(item.price)}</p>
              </div>
              <button className="btn-secondary" onClick={() => openForm(item)}>Засах</button>
              <button className="btn-secondary text-red-600" onClick={() => setToDelete(item)}>Устгах</button>
            </div>
          ))}
        </div>
      )}

      {/* Нэмэх / засах цонх */}
      {editing && (
        <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-black/40 p-4" onClick={() => setEditing(null)}>
          <form onSubmit={handleSave} onClick={(e) => e.stopPropagation()} className="card w-full max-w-lg space-y-4 p-6" noValidate>
            <h2 className="text-lg font-semibold">{editing.id ? "Хоол засах" : "Шинэ хоол"}</h2>
            <ImageUpload currentUrl={form.image_url} file={imageFile} onFileChange={setImageFile} label="Хоолны зураг" />
            <div>
              <label className="label" htmlFor="item-name">Нэр *</label>
              <input id="item-name" className="input" value={form.name} onChange={set("name")} />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>
            <div>
              <label className="label" htmlFor="item-desc">Тайлбар</label>
              <textarea id="item-desc" rows={2} className="input" value={form.description} onChange={set("description")} />
            </div>
            <div>
              <label className="label" htmlFor="item-price">Үнэ (₮) *</label>
              <input id="item-price" type="number" min="1" className="input" value={form.price} onChange={set("price")} />
              {errors.price && <p className="field-error">{errors.price}</p>}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_available} onChange={set("is_available")} className="h-4 w-4 accent-brand-600" />
              Захиалах боломжтой
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Болих</button>
              <button className="btn-primary" disabled={saving}>{saving ? "Хадгалж байна..." : "Хадгалах"}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Хоол устгах уу?"
        message={`"${toDelete?.name}" цэснээс устгагдана.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
