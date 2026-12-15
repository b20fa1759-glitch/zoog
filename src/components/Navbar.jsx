import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShoppingBag,
  Store,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useAddress } from "../context/AddressContext";

const linkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-brand-50 text-brand-600" : "text-slate-600 hover:bg-stone-100 hover:text-slate-900"
  }`;

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white">
        <UtensilsCrossed size={18} strokeWidth={2.25} />
      </span>
      <span className="text-xl font-bold tracking-tight text-brand-600">Зоог</span>
    </Link>
  );
}

export default function Navbar() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const { address } = useAddress();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    toast.success("Амжилттай гарлаа");
    setOpen(false);
    navigate("/");
  }

  const close = () => setOpen(false);

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={close}>
        <Store size={18} /> Ресторанууд
      </NavLink>
      {user && (
        <NavLink to="/orders" className={linkClass} onClick={close}>
          <ClipboardList size={18} /> Миний захиалга
        </NavLink>
      )}
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={close}>
          <LayoutDashboard size={18} /> Админ
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">{links}</nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {/* Хүргэлтийн хаяг — бүх рестораныг газрын зураг дээр харуулна */}
          <Link
            to="/map"
            className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
          >
            <MapPin size={18} className={address ? "text-accent-600" : "text-brand-600"} />
            <span className="hidden sm:inline">{address ? "Миний хаяг" : "Хүргэлтийн хаяг"}</span>
          </Link>

          <Link to="/cart" className="relative rounded-lg p-2 text-slate-700 hover:bg-stone-100" aria-label="Сагс">
            <ShoppingBag size={22} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-600 px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <span className="flex max-w-40 items-center gap-1.5 truncate text-sm text-slate-600">
                  <User size={16} /> {profile?.full_name || user.email}
                </span>
                <button onClick={handleSignOut} className="btn-secondary" aria-label="Гарах">
                  <LogOut size={16} /> Гарах
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Нэвтрэх</Link>
                <Link to="/register" className="btn-primary">Бүртгүүлэх</Link>
              </>
            )}
          </div>

          <button
            className="rounded-lg p-2 text-slate-700 hover:bg-stone-100 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Цэс"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Гар утасны цэс */}
      {open && (
        <div className="border-t border-stone-200 bg-white px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {links}
            <NavLink to="/map" className={linkClass} onClick={close}>
              <MapPin size={18} /> Хүргэлтийн хаяг
            </NavLink>
          </nav>
          <div className="mt-3 flex gap-2 border-t border-stone-100 pt-3">
            {user ? (
              <button onClick={handleSignOut} className="btn-secondary w-full">
                <LogOut size={16} /> Гарах
              </button>
            ) : (
              <>
                <Link to="/login" className="btn-secondary flex-1" onClick={close}>Нэвтрэх</Link>
                <Link to="/register" className="btn-primary flex-1" onClick={close}>Бүртгүүлэх</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
