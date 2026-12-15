// =====================================================================
// check-payment — Төлбөрийн төлвийг Botxon-оос шууд асууна (fallback).
//
// Botxon webhook-ийг нэг л удаа илгээдэг тул алдагдаж магадгүй. Хэрэглэгчийн
// QR цонх нээлттэй байх үед frontend энэ функцийг хэдэн секунд тутам дуудна.
// Botxon "paid" гэж хариулбал захиалгыг төлөгдсөн болгоно.
// GET /invoices/{id} нь албан ёсны (authoritative) төлөв.
//
// Нууц түлхүүр: BOTXON_API_KEY = gw_live_...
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

  try {
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
    );
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "Нэвтэрсэн байх шаардлагатай" }, 401);

    const { order_id } = await req.json();
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: order } = await admin.from("orders").select("id, user_id, status, total").eq("id", order_id).single();
    if (!order || order.user_id !== user.id) return json({ error: "Захиалга олдсонгүй" }, 404);
    if (order.status !== "pending") return json({ status: "paid" }); // аль хэдийн төлөгдсөн

    // Энэ захиалгын хүлээгдэж буй сүүлийн нэхэмжлэхүүд
    const { data: payments } = await admin
      .from("payments")
      .select("id, provider_ref, amount")
      .eq("order_id", order.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(3);

    for (const p of payments ?? []) {
      const res = await fetch(`${BOTXON_URL}/${p.provider_ref}`, {
        headers: { Authorization: `Bearer ${Deno.env.get("BOTXON_API_KEY")}` },
      });
      if (!res.ok) continue;
      const invoice = await res.json();

      if (invoice.status === "paid" && Number(invoice.amount) === p.amount && p.amount === order.total) {
        await admin
          .from("payments")
          .update({ status: "paid", paid_at: invoice.paidAt ?? new Date().toISOString() })
          .eq("id", p.id)
          .eq("status", "pending");
        await admin.from("orders").update({ status: "paid" }).eq("id", order.id).eq("status", "pending");
        return json({ status: "paid" });
      }
      if (invoice.status === "failed") {
        await admin.from("payments").update({ status: "failed" }).eq("id", p.id);
      }
    }

    return json({ status: "pending" });
  } catch (err) {
    console.error(err);
    return json({ error: err instanceof Error ? err.message : "Алдаа гарлаа" }, 500);
  }
});
