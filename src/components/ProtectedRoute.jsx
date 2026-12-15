import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Loading } from "./States";

// Нэвтрээгүй хэрэглэгчийг /login руу, админ биш хүнийг нүүр хуудас руу шилжүүлнэ.
// Жич: энэ нь зөвхөн UI-ийн хамгаалалт. Жинхэнэ хамгаалалт нь өгөгдлийн сангийн RLS.
export default function ProtectedRoute({ adminOnly = false }) {
  const { user, profile, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading || (user && !profile)) return <Loading />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
