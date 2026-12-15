import { supabase } from "./supabase";

// Edge Function-ийн алдааны мессежийг уншина
async function invoke(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = error.message;
    try {
      const payload = await error.context?.json();
      if (payload?.error) message = payload.error;
    } catch {
      /* JSON биш бол анхны мессежийг үлдээнэ */
    }
    throw new Error(message);
  }
  return data;
}

// QPay нэхэмжлэх (QR) үүсгэнэ. Дүнг сервер өгөгдлийн сангаас тооцдог тул
// энд зөвхөн захиалгын id илгээнэ.
export function createInvoice(orderId) {
  return invoke("create-invoice", { order_id: orderId });
}

// Botxon-оос төлбөрийн төлвийг шалгана (webhook алдагдсан үеийн нөөц)
export function checkPayment(orderId) {
  return invoke("check-payment", { order_id: orderId });
}
