import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabase";
import { uploadImage } from "../../lib/storage";
import ImageUpload from "../../components/ImageUpload";
import { LocationPicker } from "../../components/Maps";
import { Loading } from "../../components/States";

const emptyForm = {
  name: "",
  description: "",
  address: "",
  phone: "",
  open_time: "10:00",
  close_time: "22:00",
  price_level: 2,
  delivery_fee: 3000,
  is_active: true,
  image_url: null,
  lat: null,
  lng: null,
};

// Нэг компонентоор шинэ ресторан нэмэх БА засах хоёуланг хийнэ (id байвал засна)
export default function RestaurantForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [allCategories, setAllCategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("categories").select("*").order("name").then(({ data }) => setAllCategories(data ?? []));

    if (!isEdit) return;
    supabase
      .from("restaurants")
      .select("*, restaurant_categories(category_id)")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error) {
          toast.error(error.message);
          navigate("/admin/restaurants");
          return;
        }
        const { restaurant_categories, ...rest } = data;
        setForm({
          ...rest,
          // Өгөгдлийн санд хоосон (null) утгыг "" болгоно — эс бөгөөс .trim() алдаа заана
          description: rest.description ?? "",
          address: rest.address ?? "",
          phone: rest.phone ?? "",
          open_time: rest.open_time?.slice(0, 5) ?? "",
          close_time: rest.close_time?.slice(0, 5) ?? "",
        });
        setSelectedCategories(restaurant_categories.map((rc) => rc.category_id));
        setLoading(false);
      });
  }, [id, isEdit, navigate]);

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Нэр хамгийн багадаа 2 тэмдэгт.";
    if (form.phone && !/^[\d-]{8,9}$/.test(form.phone)) e.phone = "Утас буруу байна (жишээ: 7700-0001).";
    if (Number(form.delivery_fee) < 0) e.delivery_fee = "Хүргэлтийн төлбөр сөрөг байж болохгүй.";
    if (selectedCategories.length === 0) e.categories = "Дор хаяж нэг ангилал сонгоно уу.";
    if (form.lat == null) e.location = "Газрын зураг дээр байршлыг сонгоно уу.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);

    try {
      // 1) Шинэ зураг сонгосон бол эхлээд Storage руу оруулна
      let image_url = form.image_url;
      if (imageFile) image_url = await uploadImage(imageFile, "restaurants");

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        address: form.address.trim() || null,
        phone: form.phone.trim() || null,
        open_time: form.open_time || null,
        close_time: form.close_time || null,
        price_level: Number(form.price_level),
        delivery_fee: Number(form.delivery_fee),
        is_active: form.is_active,
        image_url,
        lat: form.lat,
        lng: form.lng,
      };

      // 2) Ресторан хадгална (insert эсвэл update)
      let restaurantId = id;
      if (isEdit) {
        const { error } = await supabase.from("restaurants").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("restaurants").insert(payload).select("id").single();
        if (error) throw error;
        restaurantId = data.id;
      }

      // 3) N:M ангиллыг шинэчилнэ: хуучныг устгаад шинээр оруулна
      const del = await supabase.from("restaurant_categories").delete().eq("restaurant_id", restaurantId);
      if (del.error) throw del.error;
      const ins = await supabase
        .from("restaurant_categories")
        .insert(selectedCategories.map((category_id) => ({ restaurant_id: restaurantId, category_id })));
      if (ins.error) throw ins.error;

      toast.success(isEdit ? "Ресторан шинэчлэгдлээ" : "Ресторан нэмэгдлээ");
      navigate("/admin/restaurants");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  function toggleCategory(catId) {
    setSelectedCategories((list) => (list.includes(catId) ? list.filter((c) => c !== catId) : [...list, catId]));
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  if (loading) return <Loading />;

  return (
    <div>
      <Link to="/admin/restaurants" className="text-sm text-stone-500 hover:underline">← Буцах</Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold">{isEdit ? "Ресторан засах" : "Шинэ ресторан"}</h1>

      <form onSubmit={handleSubmit} className="card space-y-5 p-5 sm:p-6" noValidate>
        <ImageUpload currentUrl={form.image_url} file={imageFile} onFileChange={setImageFile} label="Рестораны зураг" />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">Нэр *</label>
            <input id="name" className="input" value={form.name} onChange={set("name")} />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
          <div>
            <label className="label" htmlFor="phone">Утас</label>
            <input id="phone" className="input" value={form.phone ?? ""} onChange={set("phone")} />
            {errors.phone && <p className="field-error">{errors.phone}</p>}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="description">Тайлбар</label>
          <textarea id="description" rows={3} className="input" value={form.description ?? ""} onChange={set("description")} />
        </div>

        <div>
          <span className="label">Ангилал *</span>
          <div className="flex flex-wrap gap-2">
            {allCategories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => toggleCategory(c.id)}
                className={`rounded-full px-3 py-1.5 text-sm ${
                  selectedCategories.includes(c.id) ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-700"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
          {errors.categories && <p className="field-error">{errors.categories}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="open_time">Нээх цаг</label>
            <input id="open_time" type="time" className="input" value={form.open_time} onChange={set("open_time")} />
          </div>
          <div>
            <label className="label" htmlFor="close_time">Хаах цаг</label>
            <input id="close_time" type="time" className="input" value={form.close_time} onChange={set("close_time")} />
          </div>
          <div>
            <label className="label" htmlFor="price_level">Үнийн түвшин</label>
            <select id="price_level" className="input" value={form.price_level} onChange={set("price_level")}>
              <option value={1}>₮ Хямд</option>
              <option value={2}>₮₮ Дунд</option>
              <option value={3}>₮₮₮ Үнэтэй</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="delivery_fee">Хүргэлт (₮)</label>
            <input id="delivery_fee" type="number" min="0" step="500" className="input" value={form.delivery_fee} onChange={set("delivery_fee")} />
            {errors.delivery_fee && <p className="field-error">{errors.delivery_fee}</p>}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="address">Хаяг</label>
          <input id="address" className="input" value={form.address ?? ""} onChange={set("address")} />
        </div>

        <div>
          <span className="label">Байршил * (газрын зураг дээр дарна уу)</span>
          <LocationPicker
            value={form.lat != null ? [form.lat, form.lng] : null}
            onChange={([lat, lng]) => setForm({ ...form, lat, lng })}
          />
          {errors.location && <p className="field-error">{errors.location}</p>}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_active} onChange={set("is_active")} className="h-4 w-4 accent-brand-600" />
          Идэвхтэй (сайтад харагдана)
        </label>

        <div className="flex justify-end gap-2">
          <Link to="/admin/restaurants" className="btn-secondary">Болих</Link>
          <button className="btn-primary" disabled={saving}>{saving ? "Хадгалж байна..." : "Хадгалах"}</button>
        </div>
      </form>
    </div>
  );
}
