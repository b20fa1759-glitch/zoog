import { useState } from "react";
import { MailCheck } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import AuthCard from "../components/AuthCard";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Имэйл хаяг буруу байна.");
      return;
    }
    setError("");
    setLoading(true);
    // Имэйл дэх холбоос /reset-password хуудас руу авчирна
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) toast.error(error.message);
    else setSent(true);
  }

  return (
    <AuthCard
      title="Нууц үг сэргээх"
      subtitle="Бүртгэлтэй имэйлээ оруулбал сэргээх холбоос илгээнэ."
      footer={<Link to="/login" className="text-brand-700 hover:underline">← Нэвтрэх хуудас руу</Link>}
    >
      {sent ? (
        <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
          <MailCheck size={18} className="mb-1 inline" /> <b>{email}</b> хаяг руу холбоос илгээлээ. Имэйлээ шалгана уу.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="email">Имэйл</label>
            <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            {error && <p className="field-error">{error}</p>}
          </div>
          <button className="btn-primary w-full py-2.5" disabled={loading}>
            {loading ? "Илгээж байна..." : "Холбоос илгээх"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
