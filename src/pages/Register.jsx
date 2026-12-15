import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import AuthCard from "../components/AuthCard";

export default function Register() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", phone: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function validate() {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = "Нэрээ оруулна уу.";
    if (!/^\d{8}$/.test(form.phone)) e.phone = "Утасны дугаар 8 оронтой байх ёстой.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Имэйл хаяг буруу байна.";
    if (form.password.length < 6) e.password = "Нууц үг хамгийн багадаа 6 тэмдэгт байна.";
    if (form.password !== form.confirm) e.confirm = "Нууц үг таарахгүй байна.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    // full_name, phone-ийг metadata-д дамжуулна → handle_new_user trigger profiles-д бичнэ
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.fullName.trim(), phone: form.phone } },
    });
    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      toast.success("Бүртгэл амжилттай!");
      navigate("/");
    } else {
      // Supabase-д имэйл баталгаажуулалт асаалттай үед
      toast.success("Имэйлээ шалгаж бүртгэлээ баталгаажуулна уу.", { duration: 6000 });
      navigate("/login");
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const fields = [
    { key: "fullName", label: "Нэр", type: "text", autoComplete: "name" },
    { key: "phone", label: "Утас", type: "tel", autoComplete: "tel" },
    { key: "email", label: "Имэйл", type: "email", autoComplete: "email" },
    { key: "password", label: "Нууц үг", type: "password", autoComplete: "new-password" },
    { key: "confirm", label: "Нууц үг давтах", type: "password", autoComplete: "new-password" },
  ];

  return (
    <AuthCard
      title="Бүртгүүлэх"
      subtitle="Хүргэлтээр хоол захиалж, явцаа хянаарай."
      footer={<>Бүртгэлтэй юу? <Link to="/login" className="font-medium text-brand-700 hover:underline">Нэвтрэх</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {fields.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={f.key}>{f.label}</label>
            <input id={f.key} type={f.type} className="input" value={form[f.key]} onChange={set(f.key)} autoComplete={f.autoComplete} />
            {errors[f.key] && <p className="field-error">{errors[f.key]}</p>}
          </div>
        ))}
        <button className="btn-primary w-full py-2.5" disabled={loading}>
          {loading ? "Бүртгэж байна..." : "Бүртгүүлэх"}
        </button>
      </form>
    </AuthCard>
  );
}
