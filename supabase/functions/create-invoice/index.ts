// =====================================================================
// create-invoice — Botxon-оор QPay нэхэмжлэх (QR) үүсгэнэ.
//
// Урсгал:
//   1) Нэвтэрсэн хэрэглэгчийг шалгана (JWT)
//   2) Захиалга нь ӨӨРИЙНХ, "pending" эсэхийг шалгана
//   3) Дүнг өгөгдлийн сангаас авна (frontend-ийн дүнд итгэхгүй)
//   4) Botxon API-аар нэхэмжлэх үүсгэж, payments хүснэгтэд бичнэ
//   5) QR зураг, банкны апп-ын линкүүдийг буцаана
//
// Нууц түлхүүр (Supabase → Edge Functions → Secrets):
//   BOTXON_API_KEY = gw_live_...
// SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY автоматаар байдаг.
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const BOTXON_URL = "https://botxon.chat/api/gateway/v1/invoices";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST хүсэлт шаардлагатай" }, 405);

  try {
    // 1) Хэрэглэгчийг JWT-ээр нь тодорхойлно
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
    );
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "Нэвтэрсэн байх шаардлагатай" }, 401);

    const { order_id } = await req.json();
    if (!Number.isInteger(order_id)) return json({ error: "order_id буруу байна" }, 400);

    // service_role — зөвхөн сервер талд
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // 2) + 3) Захиалгыг шалгаж, дүнг өгөгдлийн сангаас авна
    const { data: order, error } = await admin
      .from("orders")
      .select("id, user_id, status, total, restaurants(name), profiles(full_name)")
      .eq("id", order_id)
      .single();

    if (error || !order) return json({ error: "Захиалга олдсонгүй" }, 404);
    if (order.user_id !== user.id) return json({ error: "Энэ захиалга таных биш" }, 403);
    if (order.status !== "pending") return json({ error: "Захиалга аль хэдийн төлөгдсөн эсвэл цуцлагдсан" }, 409);

    // deno-lint-ignore no-explicit-any
    const o = order as any;

    // 4) Botxon нэхэмжлэх үүсгэнэ. API түлхүүр зөвхөн энд (сервер дээр) байна.
    const res = await fetch(BOTXON_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("BOTXON_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: order.total, // бүхэл тоо, төгрөгөөр
        description: `Зоог захиалга #${order.id} — ${o.restaurants?.name ?? "Ресторан"}`,
        orderRef: String(order.id), // webhook-оор буцаж ирнэ
        customerName: (o.profiles?.full_name ?? "Хэрэглэгч").slice(0, 100),
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Botxon алдаа:", res.status, text);
      const message = res.status === 429
        ? "Хэт олон хүсэлт. Түр хүлээгээд дахин оролдоно уу."
        : "QPay нэхэмжлэх үүсгэж чадсангүй. Дахин оролдоно уу.";
      return json({ error: message }, 502);
    }

    const invoice = await res.json();

    const { error: insertError } = await admin.from("payments").insert({
      order_id: order.id,
      user_id: user.id,
      provider: "qpay",
      provider_ref: invoice.id,
      amount: order.total,
      currency: "MNT",
      status: "pending",
    });
    if (insertError) throw insertError;

    // 5) Frontend-д QR болон банкны линкүүд
    return json({
      invoiceId: invoice.id,
      amount: invoice.amount,
      qrImage: invoice.qrImage ?? null, // "data:image/png;base64,..." эсвэл null
      qrText: invoice.qrText,
      shortUrl: invoice.shortUrl ?? null,
      urls: invoice.urls ?? [], // [{ name, logo, link }] — банкны апп
    });
  } catch (err) {
    console.error(err);
    return json({ error: err instanceof Error ? err.message : "Алдаа гарлаа" }, 500);
  }
});
