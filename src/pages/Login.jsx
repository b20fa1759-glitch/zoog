import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import AuthCard from "../components/AuthCard";

export default function Login() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={redirectTo} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = "Имэйл хаяг буруу байна.";
    if (!password) errs.password = "Нууц үгээ оруулна уу.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "Имэйл эсвэл нууц үг буруу байна" : error.message);
      return;
    }
    toast.success("Тавтай морил!");
    navigate(redirectTo, { replace: true });
  }

  return (
    <AuthCard
      title="Нэвтрэх"
      subtitle="Захиалга өгөх, хянахын тулд нэвтэрнэ үү."
      footer={<>Бүртгэлгүй юу? <Link to="/register" className="font-medium text-brand-700 hover:underline">Бүртгүүлэх</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="email">Имэйл</label>
          <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="password">Нууц үг</label>
            <Link to="/forgot-password" className="mb-1 text-xs text-brand-700 hover:underline">Нууц үгээ мартсан?</Link>
          </div>
          <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
        <button className="btn-primary w-full py-2.5" disabled={loading}>
          {loading ? "Нэвтэрч байна..." : "Нэвтрэх"}
        </button>
      </form>
    </AuthCard>
  );
}
