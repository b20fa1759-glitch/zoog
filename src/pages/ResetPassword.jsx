import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import AuthCard from "../components/AuthCard";
import { Loading } from "../components/States";

// Имэйлийн холбоосоор орж ирэхэд Supabase түр session үүсгэнэ,
// тэгээд хэрэглэгч шинэ нууц үгээ тохируулна.
export default function ResetPassword() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (authLoading) return <Loading />;

  if (!user) {
    return (
      <AuthCard title="Холбоос хүчингүй байна">
        <p className="text-sm text-stone-600">Холбоосны хугацаа дууссан байж магадгүй. Дахин хүсэлт илгээнэ үү.</p>
      </AuthCard>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (password.length < 6) return setError("Нууц үг хамгийн багадаа 6 тэмдэгт байна.");
    if (password !== confirm) return setError("Нууц үг таарахгүй байна.");
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Нууц үг шинэчлэгдлээ");
      navigate("/");
    }
  }

  return (
    <AuthCard title="Шинэ нууц үг">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="password">Шинэ нууц үг</label>
          <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Давтах</label>
          <input id="confirm" type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          {error && <p className="field-error">{error}</p>}
        </div>
        <button className="btn-primary w-full py-2.5" disabled={loading}>
          {loading ? "Хадгалж байна..." : "Хадгалах"}
        </button>
      </form>
    </AuthCard>
  );
}
