// =====================================================================
// botxon-webhook — QPay төлбөр амжилттай болоход Botxon энэ функц руу
// "invoice.paid" мэдэгдэл (webhook) илгээнэ. Функц нь:
//   1) Гарын үсгийг (X-Botxon-Signature, HMAC-SHA256) шалгана — хуурамч хүсэлтийг хаана
//   2) Дүн нь захиалгын дүнтэй таарч байгааг шалгана
//   3) payments.status = 'paid', orders.status: 'pending' → 'paid' (АВТОМАТААР)
// Realtime-ийн ачаар хэрэглэгчийн хуудас шууд шинэчлэгдэнэ.
//
// Botxon webhook-ийг ЗӨВХӨН НЭГ удаа илгээдэг (дахин оролддоггүй), 8 секундийн дотор
// 2xx хариу хүлээдэг. Тиймээс check-payment функц нөөц (fallback) болж ажиллана.
//
// Нууц түлхүүр: BOTXON_WEBHOOK_SECRET = whsec_...
// АНХААР: Энэ функцийн "Verify JWT" тохиргоог УНТРААНА (Botxon JWT илгээдэггүй).
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// HMAC-SHA256(raw body, secret) → hex
async function hmacHex(secret: string, body: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Тогтмол хугацаат харьцуулалт (timing attack-аас сэргийлнэ)
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  // 1) Гарын үсгийг ТҮҮХИЙ текстээр шалгаад ДАРАА нь JSON болгоно
  const raw = await req.text();
  const header = req.headers.get("X-Botxon-Signature") ?? "";
  const expected = "sha256=" + (await hmacHex(Deno.env.get("BOTXON_WEBHOOK_SECRET") ?? "", raw));
  if (!header || !safeEqual(header, expected)) {
    console.error("Signature таарсангүй");
    return new Response("Invalid signature", { status: 401 });
  }

  try {
    const event = JSON.parse(raw);
    if (event.event !== "invoice.paid") return new Response("ignored", { status: 200 });

    // Энэ нэхэмжлэх манайх мөн эсэх
    const { data: payment } = await admin
      .from("payments")
      .select("id, order_id, amount, status")
      .eq("provider_ref", event.invoiceId)
      .maybeSingle();

    if (!payment) {
      console.error("Үл мэдэгдэх нэхэмжлэх:", event.invoiceId);
      return new Response("unknown invoice", { status: 200 });
    }

    // 2) Төлсөн дүн таарах ёстой
    if (Number(event.amount) !== payment.amount || String(payment.order_id) !== String(event.orderRef)) {
      console.error("Дүн эсвэл захиалга таарсангүй", event);
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      return new Response("amount mismatch", { status: 200 });
    }

    // 3) Төлсөн гэж тэмдэглэнэ. .eq("status","pending") → давтагдсан ч аюулгүй (idempotent)
    await admin
      .from("payments")
      .update({ status: "paid", paid_at: event.paidAt ?? new Date().toISOString() })
      .eq("id", payment.id)
      .eq("status", "pending");

    await admin.from("orders").update({ status: "paid" }).eq("id", payment.order_id).eq("status", "pending");

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response("Server error", { status: 500 });
  }
});
