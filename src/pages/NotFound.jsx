import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { EmptyState } from "../components/States";

export default function NotFound() {
  return (
    <EmptyState
      icon={Compass}
      title="Хуудас олдсонгүй (404)"
      description="Таны хайсан хуудас байхгүй эсвэл зөөгдсөн байна."
      action={<Link to="/" className="btn-primary">Нүүр хуудас руу</Link>}
    />
  );
}
