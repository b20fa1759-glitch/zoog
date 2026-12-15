import { Link, Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import { MapPin, Phone, UtensilsCrossed } from "lucide-react";

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Outlet />
      </main>
      <footer className="mt-12 bg-brand-700 text-brand-100">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-white">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10">
                <UtensilsCrossed size={18} />
              </span>
              <span className="text-xl font-bold">Зоог</span>
            </div>
            <p className="mt-3 text-sm text-brand-100/80">Монголын ресторанууд нэг дор.</p>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-semibold text-white">Холбоос</p>
            <ul className="space-y-2">
              <li><Link to="/" className="hover:text-white">Ресторанууд</Link></li>
              <li><Link to="/map" className="hover:text-white">Газрын зураг</Link></li>
              <li><Link to="/orders" className="hover:text-white">Миний захиалга</Link></li>
            </ul>
          </div>
          <div className="space-y-2 text-sm">
            <p className="mb-3 font-semibold text-white">Холбоо барих</p>
            <p className="flex items-center gap-2"><MapPin size={16} /> Улаанбаатар, Монгол</p>
            <p className="flex items-center gap-2"><Phone size={16} /> 7700-0000</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-brand-100/70">
          © {new Date().getFullYear()} Зоог
        </div>
      </footer>
    </div>
  );
}
