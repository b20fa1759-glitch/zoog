import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, ReceiptText, Store, Tags, CreditCard, Users } from "lucide-react";

const links = [
  { to: "/admin", label: "Самбар", icon: LayoutDashboard, end: true },
  { to: "/admin/restaurants", label: "Ресторанууд", icon: Store },
  { to: "/admin/categories", label: "Ангилал", icon: Tags },
  { to: "/admin/orders", label: "Захиалгууд", icon: ReceiptText },
  { to: "/admin/payments", label: "Төлбөрүүд", icon: CreditCard },
  { to: "/admin/users", label: "Хэрэглэгчид", icon: Users },
];

export default function AdminLayout() {
  return (
    <div className="grid gap-6 md:grid-cols-[200px_1fr]">
      <aside>
        <nav className="flex gap-1 overflow-x-auto md:sticky md:top-24 md:flex-col">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? "bg-brand-600 text-white" : "text-stone-700 hover:bg-stone-100"
                }`
              }
            >
              <l.icon size={18} /> {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="min-w-0">
        <Outlet />
      </section>
    </div>
  );
}
