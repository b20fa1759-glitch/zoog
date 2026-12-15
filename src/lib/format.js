// Мөнгөн дүнг "18,900₮" хэлбэрээр харуулна
export function formatPrice(amount) {
  return `${Number(amount || 0).toLocaleString("en-US")}₮`;
}

// "2026.12.15 15:34" — хөтөч бүрт ижил харагдахаар гараар форматлана
// (зарим хөтөч "mn-MN" locale-ийг дэмждэггүй)
const pad = (n) => String(n).padStart(2, "0");

export function formatClock(value) {
  const d = new Date(value);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(value) {
  const d = new Date(value);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${formatClock(d)}`;
}

// "10:00:00" → "10:00"
export function formatTime(value) {
  return value ? value.slice(0, 5) : "";
}

// Захиалгын төлөвүүд — дараалал нь хүргэлтийн явцыг харуулахад хэрэглэгдэнэ
export const ORDER_STEPS = [
  { key: "pending", label: "Хүлээгдэж буй" },
  { key: "paid", label: "Төлөгдсөн" },
  { key: "preparing", label: "Бэлтгэж байна" },
  { key: "delivering", label: "Хүргэж байна" },
  { key: "delivered", label: "Хүргэгдсэн" },
];

export const STATUS_LABELS = {
  ...Object.fromEntries(ORDER_STEPS.map((s) => [s.key, s.label])),
  cancelled: "Цуцлагдсан",
};

export const STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-sky-100 text-sky-800",
  preparing: "bg-violet-100 text-violet-800",
  delivering: "bg-orange-100 text-orange-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-stone-200 text-stone-700",
};

export const PRICE_LEVELS = { 1: "₮", 2: "₮₮", 3: "₮₮₮" };

// Улаанбаатарын төв — газрын зургийн анхны байрлал
export const UB_CENTER = [47.9185, 106.9177];

// Ресторан одоо нээлттэй эсэхийг нээх/хаах цагаас тооцно.
// Шөнө дундаас хойш хаадаг (жишээ 10:00–02:00) тохиолдлыг мөн тооцсон.
export function isOpenNow(openTime, closeTime, now = new Date()) {
  if (!openTime || !closeTime) return null;
  const toMinutes = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const current = now.getHours() * 60 + now.getMinutes();
  const open = toMinutes(openTime);
  const close = toMinutes(closeTime);
  return open <= close ? current >= open && current < close : current >= open || current < close;
}
