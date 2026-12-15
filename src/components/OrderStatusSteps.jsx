import { ORDER_STEPS, formatClock } from "../lib/format";
import { Bike, ChefHat, CircleCheck, Clock, CreditCard, XCircle } from "lucide-react";

const STEP_ICONS = { pending: Clock, paid: CreditCard, preparing: ChefHat, delivering: Bike, delivered: CircleCheck };

// Захиалгын явцыг алхам алхмаар харуулна:
// Хүлээгдэж буй → Төлөгдсөн → Бэлтгэж байна → Хүргэж байна → Хүргэгдсэн
export default function OrderStatusSteps({ status, history = [] }) {
  if (status === "cancelled") {
    return (
      <div className="rounded-xl bg-stone-100 p-4 text-center font-medium text-stone-700">
        <span className="inline-flex items-center gap-2"><XCircle size={18} /> Энэ захиалга цуцлагдсан</span>
      </div>
    );
  }

  const currentIndex = ORDER_STEPS.findIndex((s) => s.key === status);
  const timeOf = (key) => history.find((h) => h.status === key)?.created_at;

  return (
    <ol className="grid grid-cols-5 gap-1">
      {ORDER_STEPS.map((step, index) => {
        const done = index <= currentIndex;
        const active = index === currentIndex;
        const time = timeOf(step.key);
        const Icon = STEP_ICONS[step.key];
        return (
          <li key={step.key} className="flex flex-col items-center text-center">
            <div className="relative flex w-full items-center justify-center">
              {index > 0 && (
                <div
                  className={`absolute right-1/2 top-1/2 h-1 w-full -translate-y-1/2 ${
                    done ? "bg-brand-500" : "bg-stone-200"
                  }`}
                />
              )}
              <div
                className={`relative z-10 grid h-10 w-10 place-items-center rounded-full text-lg sm:h-12 sm:w-12 ${
                  done ? "bg-brand-600 text-white" : "bg-stone-200 text-stone-400"
                } ${active ? "ring-4 ring-brand-100" : ""}`}
              >
                <Icon size={20} />
              </div>
            </div>
            <p className={`mt-2 text-[11px] font-medium sm:text-sm ${done ? "text-stone-900" : "text-stone-400"}`}>
              {step.label}
            </p>
            {time && <p className="hidden text-xs text-stone-400 sm:block">{formatClock(time)}</p>}
          </li>
        );
      })}
    </ol>
  );
}
